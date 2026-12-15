#!/usr/bin/env node
/**
 * Parse declarative rStats-CS constraint and interface-condition expressions without evaluating them.
 * This is a deliberately small grammar, not JavaScript.
 */
import { readFile } from "node:fs/promises";
import { resolve, dirname, relative, isAbsolute, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../spec/rstats-cs");
import { parseExpression, validateConstraintExpression, validateInterfaceCondition, validateApplicability, ALWAYS } from "./lib/expressions.mjs";

const invalidExamples = [
  "value.constructor",
  "value = 3",
  "unknown(value)",
  "isFinite(value, other)",
  "allFinite(value); alert(1)",
  "value >",
  "",
];
for (const expression of invalidExamples) {
  let accepted = false;
  try { parseExpression(expression); accepted = true; } catch {}
  if (accepted) throw new Error(`constraint parser accepted invalid expression: ${expression}`);
}
for (const expression of [
  "unknown > 0",
  "allFinite(unknown)",
]) {
  let accepted = false;
  try { validateConstraintExpression(expression); accepted = true; } catch {}
  if (accepted) throw new Error(`constraint parser accepted unknown identifier: ${expression}`);
}
for (const expression of [
  "value >= 0",
  "value > -1.25e-3",
  "isFinite(value) and value > 0",
  "not (value < 0 or value == 0)",
  "allNonNegativeFinite(value)",
  "isInteger(value) and value >= 1",
  'family == "binomial" or family == "poisson"',
]) validateConstraintExpression(expression);

// Applicability conditions (an option's `conditional` written by llm or verified): "always" or an expression over
// overload, fitClass and the function's argument and option IDs.
for (const expression of [ALWAYS, 'fitClass == "clm" or fitClass == "clmm"', 'type == "response" and not paired', "overload == formula"]) {
  validateApplicability(expression, ["type", "paired"], ["formula"]);
}
for (const expression of ["unknown == 1", "fitClass.name", "always or type"]) {
  let accepted = false;
  try { validateApplicability(expression, ["type"], ["formula"]); accepted = true; } catch {}
  if (accepted) throw new Error(`applicability parser accepted invalid expression: ${expression}`);
}

for (const expression of ["overload == formula", "overload == matrix"]) {
  validateInterfaceCondition(expression, ["formula", "matrix"]);
}
for (const expression of ["overload == unknown", "window.alert(1)"]) {
  let accepted = false;
  try { validateInterfaceCondition(expression, ["formula", "matrix"]); accepted = true; } catch {}
  if (accepted) throw new Error(`interface-condition parser accepted invalid expression: ${expression}`);
}

async function readJson(path) {
  const fullPath = resolve(root, path);
  const fromRoot = relative(root, fullPath);
  if (fromRoot === ".." || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot)) {
    throw new Error(`Path escapes spec root: ${path}`);
  }
  return JSON.parse(await readFile(fullPath, "utf8"));
}
function collectConstraints(value, found = []) {
  if (!value || typeof value !== "object") return found;
  if (Array.isArray(value)) {
    for (const item of value) collectConstraints(item, found);
    return found;
  }
  if (Array.isArray(value.constraints)) {
    for (const constraint of value.constraints) found.push(constraint);
  }
  for (const child of Object.values(value)) collectConstraints(child, found);
  return found;
}

const catalog = await readJson("catalog.json");
let checked = 0;
let failures = 0;
for (const entry of catalog.catalog ?? []) {
  const spec = await readJson(entry.spec);
  const overloadIds = (spec.contract?.overloads ?? []).map((overload) => overload.id);
  for (const [index, control] of (spec.interface?.controls ?? []).entries()) {
    for (const key of ["visibleWhen", "enabledWhen"]) {
      const condition = control[key];
      if (condition === undefined) continue;
      checked += 1;
      try {
        if (typeof condition !== "string") throw new Error(`${key} must be a string`);
        validateInterfaceCondition(condition, overloadIds);
      } catch (error) {
        failures += 1;
        console.error(
          `FAIL ${entry.spec} interface control ${index + 1} ${key}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }
  // Applicability conditions written by llm or verified (hand-written ones predate the grammar and stay prose-like)
  const names = new Set();
  const conditionals = [];
  const walk = (items) => {
    for (const item of items ?? []) {
      names.add(item.id);
      if (typeof item.conditional === "string" && ["llm", "verified"].includes(item.provenance?.conditional)) conditionals.push(item);
      walk(item.options);
    }
  };
  for (const overload of spec.contract?.overloads ?? []) walk(overload.arguments);
  for (const item of conditionals) {
    checked += 1;
    try {
      validateApplicability(item.conditional, [...names], overloadIds);
    } catch (error) {
      failures += 1;
      console.error(`FAIL ${entry.spec} conditional of ${item.id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  for (const [index, constraint] of collectConstraints(spec).entries()) {
    checked += 1;
    try {
      if (typeof constraint.expression !== "string") throw new Error("expression must be a string");
      validateConstraintExpression(constraint.expression);
    } catch (error) {
      failures += 1;
      console.error(
        `FAIL ${entry.spec} constraint ${index + 1}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
if (failures > 0) {
  console.error(`rStats-CS constraint-expression validation failed (${failures} error(s), ${checked} checked).`);
  process.exitCode = 1;
} else {
  console.log(`rStats-CS constraint-expression validation passed (${checked} expression(s); parse only, no evaluation).`);
}
