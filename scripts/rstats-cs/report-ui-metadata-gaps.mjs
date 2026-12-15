#!/usr/bin/env node
/**
 * Report where generated UI metadata still needs application or human attention.
 * This is a diagnostic report, not a validation gate: adapter-required controls
 * and generic labels can be intentional for developer-facing APIs.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const inputPath = resolve(root, "spec/rstats-cs/generated/ui-api-metadata.json");
const outputDir = resolve(root, "spec/rstats-cs/generated");
const outputPath = resolve(outputDir, "ui-metadata-gaps.json");
const manifest = JSON.parse(await readFile(inputPath, "utf8"));

const controlGaps = [];
const functionGaps = [];
const noInputFunctions = [];
const excludedControls = [];
const gapCounts = new Map();
const gapCountsByRole = new Map();
// how much of the contracts reached the manifest: overload matching, conditions (visibleWhen) and value ranges
const contractCoverage = { contractMatch: {}, visibleWhen: 0, ranges: 0 };
const controlsWithGapsByRole = new Map();

function addGap(fn, overload, control, code) {
  gapCounts.set(code, (gapCounts.get(code) ?? 0) + 1);
  const roleCounts = gapCountsByRole.get(fn.uiRole) ?? new Map();
  roleCounts.set(code, (roleCounts.get(code) ?? 0) + 1);
  gapCountsByRole.set(fn.uiRole, roleCounts);
  const roleControls = controlsWithGapsByRole.get(fn.uiRole) ?? new Set();
  roleControls.add(fn.id + "::" + overload.id + "::" + control.path);
  controlsWithGapsByRole.set(fn.uiRole, roleControls);
  controlGaps.push({
    functionId: fn.id,
    functionName: fn.name,
    uiRole: fn.uiRole,
    overloadId: overload.id,
    path: control.path,
    widget: control.widget,
    code,
    ...(control.requiresAdapter ? { requiresAdapter: true } : {}),
    ...(control.source ? { source: control.source } : {}),
  });
}

for (const fn of manifest.functions) {
  const controls = fn.overloads.flatMap((overload) => overload.controls);
  if (controls.length === 0) {
    const hasParameters = fn.overloads.some((overload) => overload.parameters.length > 0);
    const entry = { functionId: fn.id, functionName: fn.name, uiRole: fn.uiRole };
    if (hasParameters) functionGaps.push({ ...entry, code: "missing-controls" });
    else noInputFunctions.push({ ...entry, code: "no-input-function" });
  }
  if (fn.uiRole === "unclassified") functionGaps.push({ functionId: fn.id, functionName: fn.name, code: "unclassified-role" });

  for (const overload of fn.overloads) {
    for (const path of overload.controlExclusions ?? []) {
      excludedControls.push({
        functionId: fn.id,
        functionName: fn.name,
        uiRole: fn.uiRole,
        overloadId: overload.id,
        path,
        code: "overload-excluded",
      });
    }
    for (const control of overload.controls) {
      if (control.widget === "unknown") addGap(fn, overload, control, "unknown-widget");
      if (control.requiresAdapter === true) addGap(fn, overload, control, "adapter-required");
      if (control.labelSource === "generated") addGap(fn, overload, control, "fallback-label");
      if (!control.help?.trim()) addGap(fn, overload, control, "missing-help");
      if (control.source === "typescript") addGap(fn, overload, control, "type-only-metadata");
      if (control.defaultConflict === true) addGap(fn, overload, control, "default-conflict");
      if (!control.localized?.ja?.label) addGap(fn, overload, control, "missing-ja-label");
      if (control.help?.trim() && !control.localized?.ja?.help) addGap(fn, overload, control, "missing-ja-help");
      contractCoverage.visibleWhen += control.visibleWhen ? 1 : 0;
      contractCoverage.ranges += control.constraintSource ? 1 : 0;
    }
    contractCoverage.contractMatch[overload.contractMatch ?? "none"] = (contractCoverage.contractMatch[overload.contractMatch ?? "none"] ?? 0) + 1;
    for (const diagnostic of overload.diagnostics ?? []) {
      const control = overload.controls.find((item) => item.path === diagnostic.path) ?? { path: diagnostic.path, widget: "?" };
      addGap(fn, overload, control, diagnostic.code);
    }
  }
}

const adapterRequiredControls = controlGaps.filter((item) => item.code === "adapter-required");
const priorityForAdapter = (item) => {
  if (item.widget === "unknown-widget" || item.widget === "unknown") return 0;
  if (item.uiRole === "analysis" &&
      ["data-frame-picker", "matrix-picker", "vector-or-matrix-picker", "model-result-picker", "record-input"].includes(item.widget)) return 1;
  if (item.uiRole === "analysis") return 2;
  if (item.uiRole === "support") return 3;
  return 4;
};
const priorityLabels = {
  0: "P0 — unknown widget requiring investigation",
  1: "P1 — high-value analysis input adapter",
  2: "P2 — other analysis adapter",
  3: "P3 — support API adapter",
  4: "P4 — developer or unclassified API adapter",
};
const adapterGroups = new Map();
for (const item of adapterRequiredControls) {
  const priority = priorityForAdapter(item);
  const key = [priority, item.uiRole, item.widget].join("|");
  const group = adapterGroups.get(key) ?? {
    priority,
    priorityLabel: priorityLabels[priority],
    uiRole: item.uiRole,
    widget: item.widget,
    controls: 0,
    functions: new Map(),
  };
  group.controls++;
  const fn = group.functions.get(item.functionId) ?? {
    functionId: item.functionId,
    functionName: item.functionName,
    overloads: new Map(),
  };
  const paths = fn.overloads.get(item.overloadId) ?? new Set();
  paths.add(item.path);
  fn.overloads.set(item.overloadId, paths);
  group.functions.set(item.functionId, fn);
  adapterGroups.set(key, group);
}
const adapterPriorities = [...adapterGroups.values()]
  .sort((a, b) => a.priority - b.priority || b.controls - a.controls ||
    a.uiRole.localeCompare(b.uiRole) || a.widget.localeCompare(b.widget))
  .map((group) => ({
    priority: group.priority,
    priorityLabel: group.priorityLabel,
    uiRole: group.uiRole,
    widget: group.widget,
    controls: group.controls,
    functionCount: group.functions.size,
    functions: [...group.functions.values()].sort((a, b) => a.functionName.localeCompare(b.functionName))
      .map((fn) => ({
        functionId: fn.functionId,
        functionName: fn.functionName,
        overloads: [...fn.overloads.entries()].sort(([a], [b]) => a.localeCompare(b))
          .map(([overloadId, paths]) => ({ overloadId, paths: [...paths].sort() })),
      })),
  }));
const adapterRequiredByPriority = Object.fromEntries([0, 1, 2, 3, 4].map((priority) => [
  priority,
  adapterRequiredControls.filter((item) => priorityForAdapter(item) === priority).length,
]));
const adapterRequiredByRole = Object.fromEntries(["analysis", "support", "developer", "unclassified"].map((role) => [
  role,
  adapterRequiredControls.filter((item) => item.uiRole === role).length,
]));
const adapterRequiredByWidget = Object.fromEntries([...new Set(adapterRequiredControls.map((item) => item.widget))]
  .sort().map((widget) => [widget, adapterRequiredControls.filter((item) => item.widget === widget).length]));

const report = {
  formatVersion: "1.1.0",
  package: manifest.package ?? null,
  manifestFormatVersion: manifest.formatVersion,
  generatedFrom: "spec/rstats-cs/generated/ui-api-metadata.json",
  summary: {
    functions: manifest.functions.length,
    functionsWithoutControls: functionGaps.filter((item) => item.code === "missing-controls").length + noInputFunctions.length,
    functionsMissingControls: functionGaps.filter((item) => item.code === "missing-controls").length,
    noInputFunctions: noInputFunctions.length,
    unclassifiedFunctions: functionGaps.filter((item) => item.code === "unclassified-role").length,
    overloadExcludedControls: excludedControls.length,
    contractCoverage,
    adapterRequiredControls: adapterRequiredControls.length,
    adapterRequiredByPriority,
    adapterRequiredByRole,
    adapterRequiredByWidget,
    controlsWithAnyGap: new Set(controlGaps.map((item) => item.functionId + "::" + item.overloadId + "::" + item.path)).size,
    controlGapEntries: controlGaps.length,
    byCode: Object.fromEntries([...gapCounts.entries()].sort(([a], [b]) => a.localeCompare(b))),
    byRole: Object.fromEntries(["analysis", "support", "developer", "unclassified"].map((role) => {
      const roleFunctions = manifest.functions.filter((fn) => fn.uiRole === role);
      const roleCounts = gapCountsByRole.get(role) ?? new Map();
      return [role, {
        functions: roleFunctions.length,
        controlsWithAnyGap: (controlsWithGapsByRole.get(role) ?? new Set()).size,
        controlGapEntries: [...roleCounts.values()].reduce((sum, count) => sum + count, 0),
        byCode: Object.fromEntries([...roleCounts.entries()].sort(([a], [b]) => a.localeCompare(b))),
      }];
    })),
  },
  functionGaps,
  noInputFunctions,
  controlGaps,
  excludedControls,
  adapterPriorities,
};

await mkdir(outputDir, { recursive: true });
await writeFile(outputPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({
  ...report.summary,
  output: relative(root, outputPath),
}, null, 2));
