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

const exportedFunctions = new Map();
for (const [subpath, sourcePath] of entryPoints) {
  const sourceFile = program.getSourceFile(sourcePath);
  const moduleSymbol = sourceFile && checker.getSymbolAtLocation(sourceFile);
  if (!moduleSymbol) continue;
  for (const exported of checker.getExportsOfModule(moduleSymbol)) {
    let resolved = exported;
    if ((exported.flags & ts.SymbolFlags.Alias) !== 0) {
      resolved = checker.getAliasedSymbol(exported);
    }
    if ((resolved.flags & ts.SymbolFlags.Value) !== 0 && !exportedFunctions.has(exported.getName())) {
      exportedFunctions.set(exported.getName(), { symbol: resolved, subpath });
    }
  }
}

function getCallSignatures(symbol) {
  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
  if (!declaration) return [];
  return checker.getTypeOfSymbolAtLocation(symbol, declaration).getCallSignatures();
}

function isOptionalParameter(parameter) {
  const declaration = parameter.valueDeclaration ?? parameter.declarations?.[0];
  return Boolean(
    (parameter.flags & ts.SymbolFlags.Optional) !== 0 ||
    (declaration && ts.isParameter(declaration) && (declaration.questionToken || declaration.initializer)),
  );
}

let failures = 0;
for (const entry of catalog.catalog ?? []) {
  const specPath = resolve(root, "spec/rstats-cs", entry.spec);
  const spec = JSON.parse(await readFile(specPath, "utf8"));
  const found = exportedFunctions.get(entry.name);
  if (!found) {
    failures += 1;
    console.error(`FAIL ${entry.id}: runtime export "${entry.name}" not found in package entry points`);
    continue;
  }

  const signatures = getCallSignatures(found.symbol);
  const overloads = spec.contract?.overloads ?? [];
  let functionFailures = 0;
  if (signatures.length !== overloads.length) {
    functionFailures += 1;
    console.error(
      `FAIL ${entry.id}: contract has ${overloads.length} overload(s), TypeScript exposes ${signatures.length}`,
    );
  }

  for (let index = 0; index < Math.min(signatures.length, overloads.length); index += 1) {
    const parameters = signatures[index].getParameters();
    const argumentsInSpec = overloads[index].arguments ?? [];
    if (parameters.length !== argumentsInSpec.length) {
      functionFailures += 1;
      console.error(
        `FAIL ${entry.id}/${overloads[index].id}: contract has ${argumentsInSpec.length} argument(s), TypeScript exposes ${parameters.length}`,
      );
      continue;
    }

    for (let position = 0; position < parameters.length; position += 1) {
      const parameter = parameters[position];
      const argument = argumentsInSpec[position];
      const actualName = parameter.getName();
      const actualPosition = position + 1;
      const actualRequired = !isOptionalParameter(parameter);
      if (
        argument.id !== actualName ||
        argument.position !== actualPosition ||
        argument.required !== actualRequired
      ) {
        functionFailures += 1;
        console.error(
          `FAIL ${entry.id}/${overloads[index].id}: argument ${actualPosition} differs (spec: ${argument.id}, required=${argument.required}; TypeScript: ${actualName}, required=${actualRequired})`,
        );
      }
    }
  }

  if (functionFailures > 0) {
    failures += functionFailures;
  } else {
    console.log(
      `PASS ${entry.id}: ${entry.name} from ${found.subpath}; ${signatures.length} overload(s), argument names/order/optionality match`,
    );
  }
}

if (failures > 0) {
  console.error(`rStats-CS TypeScript API check failed (${failures} mismatch(es)).`);
  process.exitCode = 1;
} else {
  console.log(
    `rStats-CS TypeScript API check passed (${catalog.catalog.length} functions; ${entryPoints.size} public entry points).`,
  );
}
