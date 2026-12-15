#!/usr/bin/env node
/**
 * Report rStats-CS coverage against package.json's public runtime function exports.
 * Also reports common types that are not directly referenced by a function contract.
 * This is a static inventory; it does not validate statistical semantics.
 */
import ts from "@typescript/typescript6";
import { readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const readJson = async (path) => JSON.parse(await readFile(resolve(root, path), "utf8"));
const [packageJson, catalog, sharedTypes] = await Promise.all([
  readJson("package.json"),
  readJson("spec/rstats-cs/catalog.json"),
  readJson("spec/rstats-cs/common-types.json"),
]);

function sourcePathForExport(target) {
  if (typeof target !== "string" || !target.startsWith("./dist/")) return null;
  const declarationPath = target.replace(/^\.\/dist\//, "");
  if (!declarationPath.endsWith(".d.ts")) return null;
  return resolve(root, "src", declarationPath.replace(/\.d\.ts$/, ".ts"));
}

const entryPoints = new Map();
for (const [subpath, target] of Object.entries(packageJson.exports ?? {})) {
  if (subpath === "./package.json") continue;
  const declarationTarget = typeof target === "string" ? target : target?.types;
  const sourcePath = sourcePathForExport(declarationTarget);
  if (!sourcePath) throw new Error(`Cannot map public export ${subpath} to a TypeScript source entry point`);
  entryPoints.set(subpath, sourcePath);
}

const configPath = ts.findConfigFile(root, ts.sys.fileExists, "tsconfig.build.json");
if (!configPath) throw new Error("tsconfig.build.json was not found");
const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
if (configFile.error) throw new Error(ts.flattenDiagnosticMessageText(configFile.error.messageText, "\n"));
const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, dirname(configPath));
const program = ts.createProgram({ rootNames: [...new Set([...parsed.fileNames, ...entryPoints.values()])], options: parsed.options });
const checker = program.getTypeChecker();

const runtimeFunctions = new Set();
for (const [subpath, sourcePath] of entryPoints) {
  const sourceFile = program.getSourceFile(sourcePath);
  if (!sourceFile) throw new Error(`Public entry point source not found: ${sourcePath}`);
  const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
  if (!moduleSymbol) throw new Error(`Public entry point is not a module: ${sourcePath}`);
  for (const exported of checker.getExportsOfModule(moduleSymbol)) {
    let resolved = exported;
    if ((exported.flags & ts.SymbolFlags.Alias) !== 0) resolved = checker.getAliasedSymbol(exported);
    if ((resolved.flags & ts.SymbolFlags.Value) === 0) continue;
    const declaration = resolved.valueDeclaration ?? resolved.declarations?.[0];
    if (!declaration) continue;
    const type = checker.getTypeOfSymbolAtLocation(resolved, declaration);
    if (type.getCallSignatures().length > 0) runtimeFunctions.add(exported.getName());
  }
}

const catalogNames = new Set(catalog.catalog.map((entry) => entry.name));
const covered = [...catalogNames].filter((name) => runtimeFunctions.has(name)).sort();
const missingExports = [...runtimeFunctions].filter((name) => !catalogNames.has(name)).sort();
const unknownCatalog = [...catalogNames].filter((name) => !runtimeFunctions.has(name)).sort();

const typeIds = new Set(sharedTypes.types.map((type) => type.id));
const directlyReferenced = new Set();
const registryReferenced = new Set();
function collectKnownTypeIds(value, destination) {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) collectKnownTypeIds(item, destination);
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    if (typeof child === "string" && ["type", "resultType", "elementType", "itemType", "valueType"].includes(key) && typeIds.has(child)) {
      destination.add(child);
    }
    if (key === "variants" && Array.isArray(child)) for (const id of child) if (typeIds.has(id)) destination.add(id);
    collectKnownTypeIds(child, destination);
  }
}

for (const entry of catalog.catalog) {
  const spec = await readJson(`spec/rstats-cs/${entry.spec}`);
  collectKnownTypeIds(spec, directlyReferenced);
}
collectKnownTypeIds(sharedTypes, registryReferenced);
const registryUnreferencedTypes = sharedTypes.types
  .filter((type) => !registryReferenced.has(type.id))
  .map((type) => type.id)
  .sort();
const nowhereReferencedTypes = sharedTypes.types
  .filter((type) => !directlyReferenced.has(type.id) && !registryReferenced.has(type.id))
  .map((type) => type.id)
  .sort();
const contractUnreferencedTypes = sharedTypes.types
  .filter((type) => !directlyReferenced.has(type.id))
  .map((type) => type.id)
  .sort();

const report = {
  publicEntryPoints: entryPoints.size,
  publicRuntimeFunctions: runtimeFunctions.size,
  catalogFunctions: catalog.catalog.length,
  catalogFunctionsFoundInPublicApi: covered.length,
  catalogFunctionsMissingFromPublicApi: unknownCatalog,
  publicFunctionsWithoutContracts: missingExports,
  sharedTypes: sharedTypes.types.length,
  sharedTypesDirectlyReferencedByContracts: directlyReferenced.size,
  sharedTypesNotDirectlyReferencedByContracts: contractUnreferencedTypes,
  sharedTypesReferencedByOtherSharedTypes: sharedTypes.types.length - registryUnreferencedTypes.length,
  sharedTypesNotReferencedByContractsOrRegistry: nowhereReferencedTypes,
};
console.log(JSON.stringify(report, null, 2));
if (unknownCatalog.length > 0) process.exitCode = 1;
