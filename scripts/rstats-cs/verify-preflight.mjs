#!/usr/bin/env node
/**
 * Verify preflight expressions against stored trigger examples and baseline calls.
 * Payloads are treated as data; no rStats.js function is imported or executed.
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { evaluatePreflightExpression } from "./lib/preflight-expr.mjs";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));
const catalog = await readJson(resolve(root, "spec/rstats-cs/catalog.json"));
const base = await readJson(resolve(root, "experiments/levels146/11-cd/base-calls.json"));
const commonTypes = await readJson(resolve(root, "spec/rstats-cs/common-types.json"));
const typeDefinitions = new Map(commonTypes.types.map((type) => [type.id, type]));
const inputDir = resolve(root, "experiments/levels146/11-cd/conditions");
const overlayDir = resolve(root, "spec/rstats-cs/overlays/preflight");
let files = [];
try { files = (await readdir(overlayDir)).filter((name) => name.endsWith(".json")).sort(); }
catch (error) { if (error.code !== "ENOENT") throw error; }
const failures = [];
const summary = { conditions: 0, expressions: 0, unsupported: 0, triggerTrue: 0, baselineFalse: 0, noBaselineCalls: 0, baselineUnknown: 0, verified: 0 };
function decode(value) {
  if (Array.isArray(value)) return value.map(decode);
  if (!value || typeof value !== "object") return value;
  if (value.$num === "NaN") return NaN;
  if (value.$num === "Infinity") return Infinity;
  if (value.$num === "-Infinity") return -Infinity;
  if (value.$undefined === true) return undefined;
  if (value.$typed && Array.isArray(value.values)) return value.values.map(decode);
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, decode(item)]));
}
function namedValues(overload, args) {
  const values = {};
  (overload.arguments ?? []).forEach((arg, index) => {
    if (index < args.length) values[arg.id] = decode(args[index]);
    else if (arg.default !== undefined) values[arg.id] = decode(arg.default);
  });
  const optionsArg = (overload.arguments ?? []).find((arg) => arg.id === "options");
  if (optionsArg) {
    const options = values.options && typeof values.options === "object" ? { ...values.options } : {};
    for (const option of optionsArg.options ?? []) {
      if (!Object.hasOwn(options, option.id) && option.default !== undefined) options[option.id] = decode(option.default);
    }
    if (args.length <= optionsArg.position - 1 || values.options !== undefined) values.options = options;
  }
  return values;
}
function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) && !ArrayBuffer.isView(value);
}
function matchesType(typeId, value, seen = new Set()) {
  if (value === undefined) return true;
  if (value === null) return false;
  const definition = typeDefinitions.get(typeId);
  if (!definition || seen.has(typeId)) return true;
  seen.add(typeId);
  switch (definition.kind) {
    case "scalar":
      if (typeId === "number") return typeof value === "number";
      if (typeId === "string") return typeof value === "string";
      if (typeId === "boolean" || typeId === "logical-scalar") return typeof value === "boolean";
      return true;
    case "formula":
      return typeof value === "string";
    case "vector":
      return Array.isArray(value) || ArrayBuffer.isView(value);
    case "matrix":
      return Array.isArray(value) || ArrayBuffer.isView(value) || isRecord(value);
    case "table":
    case "record":
    case "map":
      return isRecord(value);
    case "semantic":
      if (Array.isArray(definition.variants) && definition.variants.length) {
        return definition.variants.some((variant) => matchesType(variant, value, new Set(seen)));
      }
      if (Array.isArray(definition.acceptedValues)) return definition.acceptedValues.includes(value);
      return true;
    case "opaque":
    default:
      return true;
  }
}
function matchesOverload(overload, args) {
  const parameters = overload.arguments ?? [];
  const required = parameters.filter((argument) => argument.required).length;
  const hasRest = parameters.some((argument) => argument.rest);
  if (args.length < required || (!hasRest && args.length > parameters.length)) return false;
  for (let index = 0; index < args.length; index++) {
    const parameter = parameters[index] ?? (hasRest ? parameters.at(-1) : undefined);
    if (!parameter) return false;
    if (args[index] !== undefined && !matchesType(parameter.type, decode(args[index]))) return false;
  }
  return true;
}
for (const name of files) {
  const overlay = await readJson(resolve(overlayDir, name));
  const conditionInput = await readJson(resolve(inputDir, name));
  for (const entry of overlay.functions ?? [overlay]) {
    const sourceEntry = conditionInput.find((item) => item.file === entry.file);
    const catalogEntry = catalog.catalog.find((item) => item.spec === entry.file);
    if (!sourceEntry || !catalogEntry) {
      failures.push({ file: name, function: entry.function, reason: "source function or catalog entry missing" });
      continue;
    }
    const contract = await readJson(resolve(root, "spec/rstats-cs", entry.file));
    const baseEntry = base.functions.find((item) => item.contractId === catalogEntry.id);
    for (const item of entry.conditions ?? []) {
      summary.conditions++;
      if (!item.preflight) { if (item.preflightUnsupported) summary.unsupported++; continue; }
      summary.expressions++;
      const source = sourceEntry.conditions.find((condition) => condition.index === item.index && condition.when === item.when);
      const trigger = source?.trigger ? decode(JSON.parse(source.trigger)) : null;
      const triggerArgs = trigger?.arguments;
      let triggerPass = false;
      const testedBaseline = [];
      for (const overloadId of item.preflight.overloads) {
        const overload = contract.contract.overloads.find((candidate) => candidate.id === overloadId);
        if (!overload) continue;
        const candidates = sourceEntry.overloads.includes(overloadId) && Array.isArray(triggerArgs) && matchesOverload(overload, triggerArgs)
          ? [triggerArgs] : [];
        for (const args of candidates) {
          const value = evaluatePreflightExpression(item.preflight.expression, namedValues(overload, args), { requires: item.preflight.requires });
          if (value === true) triggerPass = true;
        }
        for (const call of baseEntry?.calls ?? []) {
          const args = call.args ?? [];
          const matchingOverloads = contract.contract.overloads.filter((candidate) => matchesOverload(candidate, args));
          // Ambiguous calls are not assigned to an overload; verification must be conservative.
          if (matchingOverloads.length !== 1 || matchingOverloads[0].id !== overloadId) continue;
          testedBaseline.push(evaluatePreflightExpression(item.preflight.expression, namedValues(overload, args), { requires: item.preflight.requires }));
        }
      }
      if (triggerPass) summary.triggerTrue++;
      const baselinePass = testedBaseline.length > 0 && testedBaseline.every((value) => value === false);
      if (testedBaseline.length === 0) summary.noBaselineCalls++;
      else if (testedBaseline.some((value) => value === undefined)) summary.baselineUnknown++;
      if (baselinePass) summary.baselineFalse++;
      if (triggerPass && baselinePass) {
        summary.verified++;
        if (process.argv.includes("--write")) item.preflight.status = "verified";
      } else failures.push({ file: name, function: entry.function, index: item.index, triggerTrue: triggerPass, baselineResults: testedBaseline, reason: testedBaseline.length === 0 ? "no-baseline-call-for-overload" : testedBaseline.some((value) => value === undefined) ? "baseline-undetermined" : "trigger-or-baseline-mismatch" });
    }
  }
  if (process.argv.includes("--write")) await writeFile(resolve(overlayDir, name), JSON.stringify(overlay, null, 2) + "\n");
}
await writeFile(resolve(root, "experiments/levels146/11-cd/preflight-verification-summary.md"),
  "# Preflight verification summary\n\n" + Object.entries(summary).map(([key, value]) => "- " + key + ": " + value).join("\n") + "\n");
await writeFile(resolve(root, "experiments/levels146/11-cd/preflight-verification-failures.json"), JSON.stringify(failures, null, 2) + "\n");
console.log(JSON.stringify(summary, null, 2));
