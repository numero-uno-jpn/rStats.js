#!/usr/bin/env node
/**
 * Compare the complete export-path inventory with rStats-CS contracts.
 * A function is covered only when its implementation source/symbol maps exactly
 * and the overload count agrees. Non-function exports remain explicit gaps until
 * they have a suitable type/value contract or a documented exclusion.
 */
import { readFile, writeFile } from "node:fs/promises";
import { resolve, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const readJson = async (path) => JSON.parse(await readFile(resolve(root, path), "utf8"));
const [inventory, catalog] = await Promise.all([
  readJson("spec/rstats-cs/generated/public-api-inventory.json"),
  readJson("spec/rstats-cs/catalog.json"),
]);
const contracts = await Promise.all(catalog.catalog.map(async (entry) => {
  const spec = await readJson(`spec/rstats-cs/${entry.spec}`);
  const implementation = spec.implementations?.typescript;
  return {
    id: entry.id,
    name: entry.name,
    status: entry.status,
    source: implementation?.source ?? null,
    symbol: implementation?.symbol ?? null,
    overloadCount: spec.contract?.overloads?.length ?? 0,
    spec: entry.spec,
  };
}));
const contractByImplementation = new Map();
for (const contract of contracts) {
  if (!contract.source || !contract.symbol) continue;
  const key = `${contract.source}#${contract.symbol}`;
  const matches = contractByImplementation.get(key) ?? [];
  matches.push(contract);
  contractByImplementation.set(key, matches);
}

const functionExports = inventory.exports.filter((item) => item.kind === "function");
const nonFunctionExports = inventory.exports.filter((item) => item.kind !== "function");
const functionRows = functionExports.map((item) => {
  const symbolMatches = item.symbolKey ? contractByImplementation.get(item.symbolKey) ?? [] : [];
  const matches = symbolMatches.filter((candidate) => candidate.name === item.exportName);
  const contract = matches.length === 1 ? matches[0] : null;
  let status = "uncovered";
  let reason = matches.length > 1 ? "multiple contracts map to this implementation" : "no exact implementation source/symbol mapping";
  if (contract) {
    if (contract.overloadCount === item.overloads.length) {
      status = "covered-shape";
      reason = "implementation mapping and overload count agree; semantic coverage is not implied";
    } else {
      status = "partial";
      reason = `overload count differs (contract ${contract.overloadCount}; declaration ${item.overloads.length})`;
    }
  }
  return {
    apiId: item.apiId,
    subpath: item.subpath,
    exportName: item.exportName,
    symbolKey: item.symbolKey,
    declaredOverloads: item.overloads.length,
    contractId: contract?.id ?? null,
    contractOverloads: contract?.overloadCount ?? null,
    status,
    reason,
  };
});
const mappedContractIds = new Set(functionRows.map((row) => row.contractId).filter(Boolean));
const orphanContracts = contracts.filter((contract) => !mappedContractIds.has(contract.id)).map((contract) => ({
  id: contract.id, name: contract.name, source: contract.source, symbol: contract.symbol, spec: contract.spec,
}));
const symbolPaths = new Map();
for (const item of inventory.exports) {
  if (!item.symbolKey) continue;
  const paths = symbolPaths.get(item.symbolKey) ?? [];
  paths.push(item.apiId);
  symbolPaths.set(item.symbolKey, paths);
}
const multiplyPublishedSymbols = [...symbolPaths.entries()]
  .filter(([, paths]) => paths.length > 1)
  .map(([symbolKey, paths]) => ({ symbolKey, paths }));

const report = {
  formatVersion: "1.0.0",
  package: inventory.package,
  inventory: {
    entryPoints: inventory.entryPoints.length,
    exportPathEntries: inventory.exportCount,
    functionExportPathEntries: functionExports.length,
    nonFunctionExportPathEntries: nonFunctionExports.length,
    distinctResolvedSymbols: symbolPaths.size,
  },
  functionCoverage: {
    coveredShape: functionRows.filter((row) => row.status === "covered-shape").length,
    partial: functionRows.filter((row) => row.status === "partial").length,
    uncovered: functionRows.filter((row) => row.status === "uncovered").length,
    rows: functionRows,
  },
  nonFunctionCoverage: {
    status: "not-yet-contracted",
    count: nonFunctionExports.length,
    rows: nonFunctionExports.map((item) => ({
      apiId: item.apiId,
      kind: item.kind,
      valueExport: item.valueExport,
      typeExport: item.typeExport,
      symbolKey: item.symbolKey,
      reason: "No non-function contract mapping is implemented yet.",
    })),
  },
  orphanContracts,
  multiplyPublishedSymbols,
  limitations: [
    "covered-shape means only that implementation source/symbol and overload count match; it does not establish argument, return, default, error, warning, or statistical-semantic completeness.",
    "Non-function exports are inventoried but are not considered covered by function contracts.",
    "Runtime export parity is not executed by this static declaration inventory.",
  ],
};
const outDir = resolve(root, "spec/rstats-cs/generated");
const outPath = resolve(outDir, "public-api-coverage.json");
await writeFile(outPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({
  package: report.package,
  ...report.inventory,
  functionCoverage: {
    coveredShape: report.functionCoverage.coveredShape,
    partial: report.functionCoverage.partial,
    uncovered: report.functionCoverage.uncovered,
  },
  nonFunctionNotYetContracted: report.nonFunctionCoverage.count,
  orphanContracts: report.orphanContracts.length,
  multiplyPublishedSymbols: report.multiplyPublishedSymbols.length,
  output: relative(root, outPath).split(sep).join("/"),
}, null, 2));
if (report.functionCoverage.uncovered > 0 || report.functionCoverage.partial > 0 || report.nonFunctionCoverage.count > 0 || report.orphanContracts.length > 0) {
  process.exitCode = 1;
}
