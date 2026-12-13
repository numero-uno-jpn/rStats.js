#!/usr/bin/env node
/**
 * Parse declarative rStats-CS constraint and interface-condition expressions without evaluating them.
 * This is a deliberately small grammar, not JavaScript.
 */
import { readFile } from "node:fs/promises";
import { resolve, dirname, relative, isAbsolute, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../spec/rstats-cs");
const allowedPredicates = new Set(["isFinite", "allFinite", "allNonNegativeFinite"]);

function tokenize(source) {
  const tokens = [];
  let offset = 0;
  while (offset < source.length) {
    if (/\s/.test(source[offset])) { offset += 1; continue; }
    const rest = source.slice(offset);
    const match =
      /^(?:>=|<=|==|!=|>|<)/.exec(rest) ??
      /^(?:and|or|not)\b/.exec(rest) ??
      /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest) ??
      /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest) ??
      /^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/.exec(rest) ??
      /^[(),+-]/.exec(rest);
    if (!match) throw new Error(\`unexpected token at offset \${offset}\`);
    tokens.push(match[0]);
    offset += match[0].length;
  }
  return tokens;
}

function parseExpression(source) {
  const tokens = tokenize(source);
  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];
  const expect = (value) => {
    if (take() !== value) throw new Error(\`expected "\${value}"\`);
  };
  const identifier = () => {
    const token = take();
    if (!token || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(token)) throw new Error("expected identifier");
    return token;
  };
  function primary() {
    if (peek() === "(") {
      take();
      disjunction();
      expect(")");
      return;
    }
    if (peek() === "+" || peek() === "-") {
      take();
      if (!peek() || !/^(?:\d|\.)/.test(peek())) throw new Error("unary sign must precede a numeric literal");
      take();
      return;
    }
    if (peek() === "true" || peek() === "false" || peek() === "null") { take(); return; }
    if (peek() && (/^(?:\d|\.)/.test(peek()) || /^["']/.test(peek()))) { take(); return; }
    const name = identifier();
    if (peek() === "(") {
      if (!allowedPredicates.has(name)) throw new Error(\`function "\${name}" is not allowed\`);
      take();
      identifier();
      expect(")");
    }
  }
  function comparison() {
    primary();
    if ([">", ">=", "<", "<=", "==", "!="].includes(peek())) {
      take();
      primary();
    }
  }
  function negation() {
    if (peek() === "not") { take(); negation(); return; }
    comparison();
  }
  function conjunction() {
    negation();
    while (peek() === "and") { take(); negation(); }
  }
  function disjunction() {
    conjunction();
    while (peek() === "or") { take(); conjunction(); }
  }
  if (tokens.length === 0) throw new Error("expression is empty");
  disjunction();
  if (index !== tokens.length) throw new Error(\`unexpected token "\${peek()}"\`);
}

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
  if (accepted) throw new Error(\`constraint parser accepted invalid expression: \${expression}\`);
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
  'family == "binomial" or family == "poisson"',
]) validateConstraintExpression(expression);

function validateConstraintExpression(source) {
  parseExpression(source);
  const allowed = new Set(["value", "family", "link", "true", "false", "null", "and", "or", "not", ...allowedPredicates]);
  const identifiers = tokenize(source).filter((token) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(token));
  for (const identifier of identifiers) {
    if (!allowed.has(identifier)) throw new Error(`identifier "${identifier}" is not allowed in a constraint`);
  }
}

function validateInterfaceCondition(source, overloadIds) {
  parseExpression(source);
  const allowed = new Set(["overload", "true", "false", "null", "and", "or", "not", ...overloadIds]);
  const identifiers = tokenize(source).filter((token) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(token));
  for (const identifier of identifiers) {
    if (!allowed.has(identifier)) throw new Error(`identifier "${identifier}" is not allowed in an interface condition`);
  }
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
  for (const [index, constraint] of collectConstraints(spec).entries()) {
    checked += 1;
    try {
      if (typeof constraint.expression !== "string") throw new Error("expression must be a string");
      validateConstraintExpression(constraint.expression);
    } catch (error) {
      failures += 1;
      console.error(
        \`FAIL \${entry.spec} constraint \${index + 1}: \${error instanceof Error ? error.message : String(error)}\`,
      );
    }
  }
}
if (failures > 0) {
  console.error(\`rStats-CS constraint-expression validation failed (\${failures} error(s), \${checked} checked).\`);
  process.exitCode = 1;
} else {
  console.log(\`rStats-CS constraint-expression validation passed (\${checked} expression(s); parse only, no evaluation).\`);
}
