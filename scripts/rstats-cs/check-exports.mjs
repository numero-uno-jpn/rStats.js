#!/usr/bin/env node
/**
 * Check that every function in the rStats-CS catalogue is exposed as a runtime
 * value by at least one package entry point.
 *
 * This uses the TypeScript Compiler API and the source entry points declared
 * by package.json. It deliberately does not inspect implementation bodies or
 * infer statistical semantics from TypeScript types.
 */
import ts from "typescript";
import { readFile } from "node:fs/promises";
import { resolve, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const readJson = async (path) => JSON.parse(await readFile(resolve(root, path), "utf8"));
const packageJson = await readJson("package.json");
const catalog = await readJson("spec/rstats-cs/catalog.json");

function sourcePathForExport(target) {
  if (typeof target !== "string" || !target.startsWith("./dist/")) return null;
  const declarationPath = target.replace(/^\.\/dist\//, "");
  if (!declarationPath.endsWith(".d.ts")) return null;
  const sourcePath = declarationPath
    .replace(/\.d\.ts$/, ".ts")
    .replace(/^index\.ts$/, "index.ts");
  return resolve(root, "src", sourcePath);
}

const entryPoints = new Map();
for (const [subpath, target] of Object.entries(packageJson.exports ?? {})) {
  if (subpath === "./package.json") continue;
  const declarationTarget = typeof target === "string" ? target : target?.types;
  const sourcePath = sourcePathForExport(declarationTarget);
  if (sourcePath) entryPoints.set(subpath, sourcePath);
}

if (!entryPoints.has(".")) {
  throw new Error("package.json exports does not define a root TypeScript entry point");
}
if (entryPoints.size === 0) {
  throw new Error("No TypeScript package entry points could be derived from package.json exports");
}

const configPath = ts.findConfigFile(root, ts.sys.fileExists, "tsconfig.build.json");
if (!configPath) throw new Error("tsconfig.build.json was not found");
const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
if (configFile.error) throw new Error(ts.flattenDiagnosticMessageText(configFile.error.messageText, "\n"));
const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, dirname(configPath));
const program = ts.createProgram({
  rootNames: [...new Set([...parsed.fileNames, ...entryPoints.values()])],
  options: parsed.options,
});
const checker = program.getTypeChecker();

const runtimeExports = new Map();
for (const [subpath, sourcePath] of entryPoints) {
  const sourceFile = program.getSourceFile(sourcePath);
  if (!sourceFile) {
    throw new Error(`Entry point source not included in TypeScript program: ${relative(root, sourcePath).split(sep).join("/")}`);
  }
  const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
  if (!moduleSymbol) {
    throw new Error(`Could not resolve module symbol for entry point: ${relative(root, sourcePath)}`);
  }

  const names = new Set();
  for (const exported of checker.getExportsOfModule(moduleSymbol)) {
    let resolved = exported;
    if ((exported.flags & ts.SymbolFlags.Alias) !== 0) {
      resolved = checker.getAliasedSymbol(exported);
    }
    if ((resolved.flags & ts.SymbolFlags.Value) !== 0) names.add(exported.getName());
  }
  runtimeExports.set(subpath, names);
}

let failures = 0;
for (const entry of catalog.catalog ?? []) {
  const locations = [...runtimeExports]
    .filter(([, names]) => names.has(entry.name))
    .map(([subpath]) => subpath);
  if (locations.length === 0) {
    failures += 1;
    console.error(`FAIL ${entry.id}: runtime export "${entry.name}" not found in package entry points`);
  } else {
    console.log(`PASS ${entry.id}: ${entry.name} exported from ${locations.join(", ")}`);
  }
}

if (failures > 0) {
  console.error(`rStats-CS TypeScript export check failed (${failures} missing exports).`);
  process.exitCode = 1;
} else {
  console.log(`rStats-CS TypeScript export check passed (${catalog.catalog.length} catalogue functions; ${entryPoints.size} entry points).`);
}
