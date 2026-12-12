// Puts the turning of null into NaN at the start of the public functions: a missing value given as null (as the
// documentation and the data-file readers give it) would otherwise be read as 0 (JavaScript's Number(null) is 0).
//
//   node scripts/na-normalize.mjs [--check] [--list] [--verbose]
//
// Reads the exports of src/entries/* with the compiler API of the typescript package in node_modules (as
// scripts/option-keys.mjs does), and for each exported function with a body puts one line per numeric parameter at
// the start of the body, after the lines of option-keys.mjs:
//
//   x = naNumbers(x); // generated: na-normalize.mjs              (arrays, matrices as arrays of rows)
//   mu = naNumber(mu); // generated: na-normalize.mjs             (a number)
//   x = naNumbers(naNumber(x)); // generated: na-normalize.mjs    (a number or an array: the vectorised arguments)
//   options = naOptions(options, ["weights", "start"]); // generated: na-normalize.mjs  (numeric arrays in options)
//   options = naOptions(options, [], ["mean", "sd"]); // generated: na-normalize.mjs    (numbers in options)
//
// with the helpers of src/internal/missing.ts, and their import (a marked comment line and the import line under it,
// before the first import of the file or the generated block of option-keys.mjs). A parameter gets a line when every
// member of its type (that of the implementation of an overloaded function, undefined left out) is a number (or a
// number literal), an array, tuple or ArrayLike of such (nested: matrices), or a typed array; a type parameter is
// looked at through its constraint. A parameter whose type also has members that are not arrays (a formula string, a
// boolean, a callback, an options object, a data frame: tTest(x: Sample | string, y?: Sample | TTestOptions |
// DataFrame)) gets naNumbers only, which leaves those values as they are. Not touched: parameters with an array of
// anything else (strings, objects) or another array-like type, any or unknown, whose type names null itself (the
// function reads null on its own, as "not given"), whose arrays may hold null or undefined in their type, parameters
// only of typed arrays (they cannot hold null), destructured and rest parameters (listed). A number whose body reads
// null itself (x ?? default, x === null: null as "not given") gets no naNumber (listed; an array there still gets
// naNumbers, which keeps a null array as it is). An options object (a member of the type named ...Options, or any
// object at a parameter named options) gets naOptions with its keys whose types would get naNumbers as parameters, and
// in the d/p/q/r functions of src/distributions and src/random its keys whose types hold numbers and nothing else of
// another kind, the parameters of the distribution (null there is NaN, as R's NA: dnorm(1, { mean: null }) is NaN, not
// the default; undefined stays the default; not the settings of the computation, NOT_PARAMETERS, nor sample's size).
// The number options of the other functions are left as they are (the user's decision 2026-12-12); not where the position can also be a data frame (an index signature) or a result of the library. The marked lines of an
// earlier run are taken out first, so a new run gives the same text; --check writes nothing and exits with 1 when a file would change. --list prints each line's
// function, --verbose every skipped parameter.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { API, SignatureKind, SymbolFlags, TypeFlags } from "typescript/unstable/sync";

const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\\/g, "/");
const args = process.argv.slice(2);
const check = args.includes("--check");
const list = args.includes("--list");
const verbose = args.includes("--verbose");

const LINE_MARK = " // generated: na-normalize.mjs";
const IMPORT_MARK = "// generated: na-normalize.mjs (import)";
/** The helpers' file, and a use of a helper (also by hand, outside the generated lines) */
const HELPER_FILE = "src/internal/missing.ts";
const HAND_USE = /\bna(Numbers?|Options)\(/;
const OPTION_KEYS_MARK = " // generated: option-keys.mjs";
/** Statements that stay first in a body (see BEFORE_GENERATED in scripts/option-keys.mjs) */
const STAYS_FIRST = /^checkLmerOptions\(.*\);$/;
const TYPED_ARRAY = /^(Float(16|32|64)|Int(8|16|32)|Uint(8|16|32)|Uint8Clamped)Array$/;

const api = new API({ cwd: root });
const snapshot = api.updateSnapshot({ openProjects: [`${root}tsconfig.json`] });
const project = snapshot.getProjects()[0];
const checker = project.checker;

const relPath = (p) => {
  const path = (p ?? "").replace(/\\/g, "/");
  return path.toLowerCase().startsWith(root.toLowerCase()) ? path.slice(root.length) : path;
};
const typeText = (t) => checker.typeToString(t);

// Where a number option given as null becomes NaN: the parameters of the distributions (the user's decision
// 2026-12-12, experiments/debug144-log.md); the settings of the computation and the size of a sample stay as they are
const PARAMETER_FILES = /^src\/(distributions|random)\//;
const NOT_PARAMETERS = new Set(["abseps", "releps", "maxpts", "tol"]);
const NOT_DISTRIBUTIONS = new Set(["sample", "sampleInt"]);

/**
 * What a type holds: { number, arrays, typed, other } (flags for the members that are numbers, arrays of numbers and
 * typed arrays; `other` the kind of a first member of another kind, allowed only at the top) or { skip: reason }. `top`
 * is the type of the parameter itself (null there is a choice of the function).
 */
function numericKind(t, top, depth = 0) {
  if (depth > 6) return { skip: "deep type" };
  const parts = t.isUnionType() ? t.getTypes() : [t];
  const out = { number: false, arrays: false, typed: false };
  for (const m of parts) {
    if (m.flags & (TypeFlags.Undefined | TypeFlags.Void)) {
      if (!top) return { skip: "undefined elements in the type" };
      continue;
    }
    if (m.flags & TypeFlags.Null) return { skip: top ? "null in the type" : "null elements in the type" };
    if (m.flags & (TypeFlags.Number | TypeFlags.NumberLiteral)) {
      out.number = true;
      continue;
    }
    if (m.isTypeParameter()) {
      const c = checker.getBaseConstraintOfType(m);
      if (!c || c.id === m.id) return { skip: "type parameter" };
      const inner = numericKind(c, top, depth + 1);
      if (inner.skip) return inner;
      out.number ||= inner.number;
      out.arrays ||= inner.arrays;
      out.typed ||= inner.typed;
      out.other ??= inner.other;
      continue;
    }
    const sym = m.getSymbol();
    if (sym && TYPED_ARRAY.test(sym.name)) {
      out.typed = true;
      continue;
    }
    if (checker.isArrayType(m) || checker.isTupleType(m) || sym?.name === "ArrayLike") {
      const elems = checker.getTypeArguments(m);
      if (!elems.length) return { skip: `array of unknown elements (${typeText(m)})` };
      for (const e of elems) {
        const inner = numericKind(e, false, depth + 1);
        if (inner.skip) return inner;
        if (!inner.number && !inner.arrays && !inner.typed) return { skip: `array of ${typeText(e)}` };
      }
      out.arrays = true;
      continue;
    }
    if (m.flags & (TypeFlags.Any | TypeFlags.Unknown)) return { skip: "any or unknown" };
    if (checker.isArrayLikeType(m)) return { skip: `array-like ${typeText(m)}` };
    // Another member that is not an array (a formula string, a flag, a callback, an options object or a data frame):
    // naNumbers leaves it as it is, so the parameter still gets naNumbers for its numeric arrays (not naNumber)
    let other = "object or other";
    if (m.flags & (TypeFlags.String | TypeFlags.StringLiteral | TypeFlags.TemplateLiteral)) other = "string";
    else if (m.flags & (TypeFlags.Boolean | TypeFlags.BooleanLiteral)) other = "boolean";
    else if (m.flags & TypeFlags.Object && checker.getSignaturesOfType(m, SignatureKind.Call).length > 0) other = "function";
    if (!top) return { skip: other };
    out.other ??= other;
  }
  return out;
}

/**
 * The keys of an options object whose values are numeric arrays (weights, the columns of escalc): those of the
 * members of the type named ...Options (or of any object member at a parameter named options), each with a type that
 * would get naNumbers as a parameter. None where the position can also be a data frame or another object with keys of
 * its own (an index signature) or a result of the library (a fit given back), whose keys are not options. With
 * `parameters` (a distribution function) also `numbers`: the keys whose types hold numbers and nothing of another kind,
 * the settings of the computation (NOT_PARAMETERS) left out.
 */
function optionKeys(t, paramName, parameters) {
  const parts = (t.isUnionType() ? t.getTypes() : [t]).filter((m) => !(m.flags & (TypeFlags.Undefined | TypeFlags.Null | TypeFlags.Void)));
  const objects = [];
  for (const m of parts) {
    if (!(m.flags & (TypeFlags.Object | TypeFlags.Intersection))) continue;
    if (m.isIntersectionType() && m.getTypes().some((x) => x.flags & TypeFlags.Primitive)) continue;
    if (checker.isArrayType(m) || checker.isTupleType(m) || checker.isArrayLikeType(m)) continue;
    if (checker.getSignaturesOfType(m, SignatureKind.Call).length > 0) continue;
    if (checker.getIndexInfosOfType(m).length > 0) return { keys: [], numbers: [] };
    const name = m.getAliasSymbol()?.name ?? m.getSymbol()?.name;
    if (name && /(Result|Fit|Summary|Table|Grid)$|^QR$/.test(name)) return { keys: [], numbers: [] };
    if ((name && /Options$/.test(name)) || paramName === "options") objects.push(m);
  }
  const keys = [];
  const numbers = [];
  for (const o of objects) {
    for (const prop of checker.getPropertiesOfType(o)) {
      if (prop.name.startsWith("__")) continue;
      const pt = checker.getTypeOfSymbol(prop);
      const kind = pt ? numericKind(pt, true) : { skip: "no type" };
      if (kind.skip) continue;
      if (kind.arrays && !keys.includes(prop.name)) keys.push(prop.name);
      if (parameters && kind.number && !kind.other && !NOT_PARAMETERS.has(prop.name) && !numbers.includes(prop.name)) numbers.push(prop.name);
    }
  }
  return { keys, numbers };
}

/** The declaration with a body: an exported function, or a const set to a function expression or arrow with a block */
function bodyNode(target) {
  for (const d of target.declarations ?? []) {
    const node = d.resolve(project);
    if (node?.body?.statements) return { node, path: d.path };
    const init = node?.initializer;
    if (init?.body?.statements) return { node: init, path: d.path };
  }
  return undefined;
}

const plans = []; // { file, open, name, lines }
const skippedParams = new Map(); // reason -> [fn.param]
const noBody = [];
const restParams = [];
const readsNullParams = [];
const mixedParams = [];
const optionParams = [];
const destructured = [];
const seen = new Set();
let functions = 0;

for (const entryFile of readdirSync(`${root}src/entries`).filter((f) => f.endsWith(".ts")).sort()) {
  const sf = project.program.getSourceFile(`${root}src/entries/${entryFile}`);
  for (const exp of checker.getExportsOfModule(checker.getSymbolAtLocation(sf))) {
    const target = exp.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp;
    const type = checker.getTypeOfSymbol(target);
    if (!type || checker.getSignaturesOfType(type, SignatureKind.Call).length === 0) continue;
    if (seen.has(target.id)) continue;
    seen.add(target.id);
    functions++;
    const found = bodyNode(target);
    if (!found) {
      noBody.push(exp.name);
      continue;
    }
    const { node, path } = found;
    const sig = checker.getSignatureFromDeclaration(node);
    const symbols = sig.getParameters();
    const lines = [];
    const bodyText = readFileSync(path, "utf8").slice(node.body.pos, node.body.end);
    [...node.parameters].forEach((p, i) => {
      const name = typeof p.name.text === "string" ? p.name.text : undefined;
      const sym = symbols[i];
      const kind = sym ? numericKind(checker.getTypeOfSymbol(sym), true) : { skip: "no symbol" };
      const numeric = !kind.skip && (kind.number || kind.arrays);
      if (p.dotDotDotToken) {
        if (!kind.skip && (kind.number || kind.arrays || kind.typed)) restParams.push(`${exp.name}(...${name ?? "?"})`);
        return;
      }
      if (name === undefined) {
        if (numeric) destructured.push(exp.name);
        return;
      }
      if (name === "this") return;
      const parameters = PARAMETER_FILES.test(relPath(path)) && !NOT_DISTRIBUTIONS.has(exp.name);
      const { keys, numbers } = sym ? optionKeys(checker.getTypeOfSymbol(sym), name, parameters) : { keys: [], numbers: [] };
      if (keys.length || numbers.length) {
        const q = (ks) => `[${ks.map((k) => JSON.stringify(k)).join(", ")}]`;
        optionParams.push(`${exp.name}.${name} (${[...keys, ...numbers.map((k) => `${k}:number`)].join(", ")})`);
        lines.push(`${name} = naOptions(${name}, ${q(keys)}${numbers.length ? `, ${q(numbers)}` : ""});`);
      }
      const reason = kind.skip ?? (kind.other && !kind.arrays ? kind.other : undefined);
      if (reason) {
        (skippedParams.get(reason) ?? skippedParams.set(reason, []).get(reason)).push(`${exp.name}.${name}`);
        return;
      }
      if (kind.other) {
        mixedParams.push(`${exp.name}.${name}`);
        lines.push(`${name} = naNumbers(${name});`);
        return;
      }
      // A body that reads a null number itself (x ?? default, x == null) takes null as "not given": no naNumber
      const readsNull = new RegExp(`\\b${name}\\s*(\\?\\?|[!=]==?\\s*null\\b)|\\bnull\\s*[!=]==?\\s*${name}\\b`).test(bodyText);
      if (kind.number && readsNull) readsNullParams.push(`${exp.name}.${name}`);
      const number = kind.number && !readsNull;
      if (number && kind.arrays) lines.push(`${name} = naNumbers(naNumber(${name}));`);
      else if (kind.arrays) lines.push(`${name} = naNumbers(${name});`);
      else if (number) lines.push(`${name} = naNumber(${name});`);
    });
    if (lines.length) plans.push({ file: relPath(path), bodyPos: node.body.pos, name: exp.name, lines });
  }
}
api.close();

/** Takes out the marked lines (and the import line under the import mark); returns the text and an offset map */
function stripGenerated(text) {
  const removed = [];
  let i = 0;
  while (i < text.length) {
    const end = text.indexOf("\n", i);
    const lineEnd = end < 0 ? text.length : end + 1;
    const line = text.slice(i, end < 0 ? text.length : end).replace(/\r$/, "");
    if (line === IMPORT_MARK) {
      const next = text.indexOf("\n", lineEnd);
      const blockEnd = next < 0 ? text.length : next + 1;
      removed.push([i, blockEnd]);
      i = blockEnd;
      continue;
    }
    if (line.endsWith(LINE_MARK)) removed.push([i, lineEnd]);
    i = lineEnd;
  }
  let out = "";
  let at = 0;
  for (const [s, e] of removed) {
    out += text.slice(at, s);
    at = e;
  }
  out += text.slice(at);
  const map = (offset) => offset - removed.filter(([, e]) => e <= offset).reduce((n, [s, e]) => n + e - s, 0);
  return { text: out, map };
}

// The paths as the file system spells them (the compiler may give them in lower case on a case-insensitive disk)
const spelled = new Map(sourceFiles(`${root}src`).map((f) => [relPath(f).toLowerCase(), relPath(f)]));
const byFile = new Map();
for (const p of plans) {
  const file = spelled.get(p.file.toLowerCase()) ?? p.file;
  (byFile.get(file) ?? byFile.set(file, []).get(file)).push(p);
}
// Files with marked lines of an earlier run whose functions now have none
for (const rel of spelled.values()) {
  const file = `${root}${rel}`;
  if (byFile.has(rel)) continue;
  const text = readFileSync(file, "utf8");
  if (text.includes(LINE_MARK) || text.includes(IMPORT_MARK) || (rel !== HELPER_FILE && HAND_USE.test(text))) byFile.set(rel, []);
}

const problems = [];
let changed = 0;
let written = 0;
for (const [file, fns] of byFile) {
  const path = `${root}${file}`;
  const original = readFileSync(path, "utf8");
  const { text, map } = stripGenerated(original);
  let out = text;
  const inserts = [];
  for (const f of fns) {
    const open = out.indexOf("{", map(f.bodyPos));
    if (open < 0) {
      problems.push(`${f.name}: no { at its body`);
      continue;
    }
    const eol = out.indexOf("\n", open);
    if (out.slice(open + 1, eol).trim() !== "") {
      problems.push(`${f.name} (${file}): the body starts on the line of its {; put it on its own line`);
      continue;
    }
    // after the statements that stay first and the lines of option-keys.mjs
    let at = eol + 1;
    for (;;) {
      const next = out.indexOf("\n", at);
      if (next < 0) break;
      const line = out.slice(at, next);
      if (line.endsWith(OPTION_KEYS_MARK) || STAYS_FIRST.test(line.trim())) at = next + 1;
      else break;
    }
    const lineStart = out.lastIndexOf("\n", open) + 1;
    const indent = `${/^\s*/.exec(out.slice(lineStart))[0]}  `;
    inserts.push({ at, text: f.lines.map((l) => `${indent}${l}${LINE_MARK}\n`).join(""), f });
  }
  inserts.sort((a, b) => b.at - a.at);
  for (const ins of inserts) {
    out = out.slice(0, ins.at) + ins.text + out.slice(ins.at);
    written += ins.f.lines.length;
    if (list) for (const l of ins.f.lines) console.log(`${ins.f.name}: ${l}`);
  }
  // the helpers the file uses: in the generated lines and in lines written by hand (ecdf's returned function)
  const used = ["naNumber", "naNumbers", "naOptions"].filter((h) => new RegExp(`\\b${h}\\(`).test(out));
  if (used.length) {
    const up = file.split("/").length - 2;
    const internal = `${up === 0 ? "./" : "../".repeat(up)}internal/`;
    const importLines = `${IMPORT_MARK}\nimport { ${used.join(", ")} } from "${internal}missing.js";\n`;
    // before the first import, or before the generated block of option-keys.mjs when it comes first (a new run of
    // that script takes out its block with everything in it)
    const first = /^(import\b|\/\/ Generated by `node scripts\/option-keys\.mjs --write`)/m.exec(out);
    const at = first ? first.index : /^(?:\/\/.*\n)*/.exec(out)[0].length;
    out = out.slice(0, at) + importLines + out.slice(at);
  }
  if (out !== original) {
    changed++;
    if (!check) writeFileSync(path, out);
  }
}

/** The .ts files under a directory */
function sourceFiles(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...sourceFiles(p));
    else if (e.name.endsWith(".ts") && !e.name.endsWith(".d.ts")) out.push(p);
  }
  return out;
}

const report = [
  `${functions} exported functions; ${plans.length} with lines, ${written} lines in ${byFile.size} files; ${changed} files ${check ? "would change" : "changed"}`,
];
if (noBody.length) report.push(`no body (${noBody.length}): ${noBody.join(", ")}`);
if (restParams.length) report.push(`numeric rest parameters, not touched (${restParams.length}): ${restParams.join(", ")}`);
if (optionParams.length) report.push(`options objects with numeric arrays or numbers, naOptions (${optionParams.length})${verbose ? `: ${optionParams.join("; ")}` : ""}`);
if (mixedParams.length) report.push(`numeric arrays in a union with other kinds, naNumbers only (${mixedParams.length})${verbose ? `: ${mixedParams.join(", ")}` : ""}`);
if (readsNullParams.length) report.push(`numbers the body reads as null itself (?? or == null), no naNumber (${readsNullParams.length}): ${readsNullParams.join(", ")}`);
if (destructured.length) report.push(`destructured numeric parameters, not touched: ${destructured.join(", ")}`);
for (const [reason, ps] of [...skippedParams].sort((a, b) => b[1].length - a[1].length)) {
  report.push(`skipped (${reason}): ${ps.length}${ps.length <= 30 || verbose ? `: ${ps.join(", ")}` : ""}`);
}
if (problems.length) report.push(`problems:\n${problems.map((p) => `  ${p}`).join("\n")}`);
process.stderr.write(`${report.join("\n")}\n`);
if (problems.length || (check && changed)) process.exitCode = 1;
