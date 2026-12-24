// Puts the turning of null into NaN at the start of the public functions: a missing value given as null (as the
// documentation and the data-file readers give it) would otherwise be read as 0 (JavaScript's Number(null) is 0).
//
//   node scripts/na-normalize.mjs [--write] [--check] [--list] [--verbose]
//
// Reads the exports of src/entries/* with the compiler API of the typescript package in node_modules (as
// scripts/option-keys.mjs does), and for each exported function with a body puts one line per numeric parameter at
// the start of the body, after the lines of option-keys.mjs:
//
//   x = naNumbers(x); // generated: na-normalize.mjs              (arrays, matrices as arrays of rows)
//   mu = naNumber(mu); // generated: na-normalize.mjs             (a number)
//   x = naVectorized(x); // generated: na-normalize.mjs             (a number or an array: the vectorised arguments)
//   options = naOptions(options, ["weights", "start"]); // generated: na-normalize.mjs  (numeric arrays in options)
//   options = naOptions(options, [], ["mean", "sd"]); // generated: na-normalize.mjs    (numbers in options)
//
// with the helpers of src/internal/missing.ts, and their import (a marked comment line and the import line under it,
// before the first import of the file or the generated block of option-keys.mjs). A line or import that is there stays
// at its place. In a function that hands its work to a scalar one (`return recycleDpq(scalar, ...)`) the lines are
// the scalar function's. A parameter gets a line when every
// member of its type (that of the implementation of an overloaded function, undefined left out) is a number (or a
// number literal), an array, tuple or ArrayLike of such (nested: matrices), or a typed array; a type parameter is
// looked at through its constraint. A parameter whose type also has members that are not arrays (a formula string, a
// boolean, a callback, an options object, a data frame: tTest(x: Sample | string, y?: Sample | TTestOptions |
// DataFrame)) gets naNumbers only, which leaves those values as they are. Not touched: parameters with an array of
// anything else (strings, objects) or another array-like type, any or unknown, whose type names null itself (the
// function reads null on its own, as "not given"), whose arrays may hold null or undefined in their type (a naNumbers line that is already there stays: the types of
// labels and responses came to name null after the line was put), parameters
// only of typed arrays (they cannot hold null), destructured and rest parameters (listed). A number whose body reads
// null itself (x ?? default, x === null: null as "not given") gets no naNumber (listed; an array there still gets
// naNumbers, which keeps a null array as it is). An options object (a member of the type named ...Options, or any
// object at a parameter named options) gets naOptions with its keys whose types would get naNumbers as parameters, and
// in the d/p/q/r functions of src/distributions and src/random its keys whose types hold numbers and nothing else of
// another kind, the parameters of the distribution (null there is NaN, as R's NA: dnorm(1, { mean: null }) is NaN, not
// the default; undefined stays the default; not the settings of the computation, NOT_PARAMETERS, nor sample's size).
// The number options of the other functions are left as they are (the user's decision 2026-12-12); not where the position can also be a data frame (an index signature) or a result of the library. Marked lines of an exported
// function that are no longer planned are taken out, so a new run gives the same text. Files are written only with --write; without it
// (--check or no argument) nothing is written and the exit code is 1 when a file would change. --list prints each line's
// function, --verbose every skipped parameter.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { API, SignatureKind, SymbolFlags, TypeFlags } from "typescript/unstable/sync";

const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\\/g, "/");
const args = process.argv.slice(2);
const unknown = args.filter((a) => !["--write", "--check", "--list", "--verbose"].includes(a));
if (unknown.length || (args.includes("--write") && args.includes("--check"))) {
  process.stderr.write(`na-normalize.mjs: ${unknown.length ? `unknown argument ${unknown.join(" ")}` : "--write and --check together"}\n`);
  process.exit(2);
}
const check = !args.includes("--write");
const list = args.includes("--list");
const verbose = args.includes("--verbose");

const LINE_MARK = " // generated: na-normalize.mjs";
const IMPORT_MARK = "// generated: na-normalize.mjs (import)";
/** The helpers' file, and a use of a helper (also by hand, outside the generated lines) */
const HELPER_FILE = "src/internal/missing.ts";
const HAND_USE = /\bna(Numbers?|Options|Vectorized|Labels|LabelOptions)\(/;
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
 * Whether the type of a parameter writes null among the elements of one of its arrays (or of their rows): the function
 * reads a null element itself (labels, a response or status of numbers or labels). The tool cannot tell whether it
 * should become NaN, so no line is added, and a line that is there (put when the type did not say so) stays.
 */
function writesNullElements(t, element = false, depth = 0) {
  if (depth > 6) return false;
  return (t.isUnionType() ? t.getTypes() : [t]).some((m) =>
    element && m.flags & TypeFlags.Null ? true : (checker.isArrayType(m) || checker.isTupleType(m)) && checker.getTypeArguments(m).some((e) => writesNullElements(e, true, depth + 1)),
  );
}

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

/** Arrays that name things or list levels, not data: "" there stays as it is given */
const NOT_LABELS = /(names|levels|labels|margin)$|^(parm|which|include|exclude|covKeep|rowVars|colVars)$/i;

/**
 * Whether a type is (or has among its members) an array of labels: of numbers and strings, of values of any kind, or
 * such arrays nested (factors, a matrix of ratings). There "" among numbers is a missing value too (naLabels)
 */
function holdsLabels(t, depth = 0) {
  if (depth > 6) return false;
  let number = false;
  let string = false;
  for (const m of t.isUnionType() ? t.getTypes() : [t]) {
    if (!(checker.isArrayType(m) || checker.isTupleType(m) || m.getSymbol()?.name === "ArrayLike")) continue;
    for (const e of checker.getTypeArguments(m)) {
      for (const v of e.isUnionType() ? e.getTypes() : [e]) {
        if (v.flags & (TypeFlags.Any | TypeFlags.Unknown)) return true;
        if (v.flags & (TypeFlags.Number | TypeFlags.NumberLiteral)) number = true;
        else if (v.flags & (TypeFlags.String | TypeFlags.StringLiteral)) string = true;
      }
      if (holdsLabels(e, depth + 1)) return true;
    }
  }
  return number && string;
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
    if (checker.getIndexInfosOfType(m).length > 0) return { keys: [], numbers: [], labels: [] };
    const name = m.getAliasSymbol()?.name ?? m.getSymbol()?.name;
    if (name && /(Result|Fit|Summary|Table|Grid)$|^QR$/.test(name)) return { keys: [], numbers: [], labels: [] };
    if ((name && /Options$/.test(name)) || paramName === "options") objects.push(m);
  }
  const keys = [];
  const numbers = [];
  const labels = [];
  for (const o of objects) {
    for (const prop of checker.getPropertiesOfType(o)) {
      if (prop.name.startsWith("__")) continue;
      const pt = checker.getTypeOfSymbol(prop);
      const kind = pt ? numericKind(pt, true) : { skip: "no type" };
      if (pt && (kind.skip || !kind.arrays) && !NOT_LABELS.test(prop.name) && holdsLabels(checker.getNonNullableType(pt)) && !labels.includes(prop.name)) labels.push(prop.name);
      if (kind.skip) continue;
      if (kind.arrays && !keys.includes(prop.name)) keys.push(prop.name);
      if (parameters && kind.number && !kind.other && !NOT_PARAMETERS.has(prop.name) && !numbers.includes(prop.name)) numbers.push(prop.name);
    }
  }
  return { keys, numbers, labels };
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

/**
 * The function a vectorised d/p/q function hands its work to, element by element (`return recycleDpq(scalar, ...)`):
 * the lines belong there, where each parameter is one number. Its declaration in the same file, or undefined.
 */
function scalarNode(node, path) {
  const statements = node.body.statements;
  const source = readFileSync(path, "utf8");
  const bodyText = source.slice(node.body.pos, node.body.end).split("\n").filter((l) => !l.trimEnd().endsWith(OPTION_KEYS_MARK)).join("\n");
  const name = /^\s*\{\s*return recycleDpq\((\w+),/.exec(bodyText)?.[1];
  if (name === undefined || statements.length === 0) return undefined;
  return project.program.getSourceFile(path).statements.find((st) => st.name?.text === name && st.body?.statements);
}

const plans = []; // { file, bodyPos, bodyEnd, name, lines }
const skippedParams = new Map(); // reason -> [fn.param]
const noBody = [];
const restParams = [];
const readsNullParams = [];
const mixedParams = [];
const optionParams = [];
const labelParams = [];
const optionLabels = [];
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
    const { path } = found;
    const node = scalarNode(found.node, path) ?? found.node;
    const sig = checker.getSignatureFromDeclaration(node);
    const symbols = sig.getParameters();
    const lines = [];
    const keep = []; // parameters whose naNumbers line, if there, stays as it is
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
      if (sym && writesNullElements(checker.getTypeOfSymbol(sym))) keep.push(name);
      const parameters = PARAMETER_FILES.test(relPath(path)) && !NOT_DISTRIBUTIONS.has(exp.name);
      const all = sym ? optionKeys(checker.getTypeOfSymbol(sym), name, parameters) : { keys: [], numbers: [], labels: [] };
      const labelKeys = all.labels ?? [];
      if (labelKeys.length) {
        optionLabels.push(`${exp.name}.${name} (${labelKeys.join(", ")})`);
        lines.push(`${name} = naLabelOptions(${name}, [${labelKeys.map((k) => JSON.stringify(k)).join(", ")}]);`);
      }
      // labels (numbers and strings): "" among numbers is missing. A numeric array gets naNumbers below, which does it
      if (sym && !NOT_LABELS.test(name) && (kind.skip || !kind.arrays) && holdsLabels(checker.getNonNullableType(checker.getTypeOfSymbol(sym)))) {
        labelParams.push(`${exp.name}.${name}`);
        lines.push(`${name} = naLabels(${name});`);
      }
      // (a key the body puts through naNumbers itself where it reads it needs no line: kappa's invZ)
      const keys = all.keys.filter((k) => !new RegExp(`\\bnaNumbers\\(${name}\\.${k}\\b`).test(bodyText));
      const numbers = all.numbers;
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
      if (number && kind.arrays) lines.push(`${name} = naVectorized(${name});`);
      else if (kind.arrays) lines.push(`${name} = naNumbers(${name});`);
      else if (number) lines.push(`${name} = naNumber(${name});`);
    });
    // (also without lines: lines left from an earlier run are taken out of its body)
    plans.push({ file: relPath(path), bodyPos: node.body.pos, bodyEnd: node.body.end, name: exp.name, lines, keep });
  }
}
api.close();

// The paths as the file system spells them (the compiler may give them in lower case on a case-insensitive disk)
const spelled = new Map(sourceFiles(`${root}src`).map((f) => [relPath(f).toLowerCase(), relPath(f)]));
const byFile = new Map();
for (const p of plans) {
  const file = spelled.get(p.file.toLowerCase()) ?? p.file;
  (byFile.get(file) ?? byFile.set(file, []).get(file)).push(p);
}
// Other files with a marked import or a use of a helper (only their import is looked at)
for (const rel of spelled.values()) {
  if (byFile.has(rel) || rel === HELPER_FILE) continue;
  const text = readFileSync(`${root}${rel}`, "utf8");
  if (text.includes(IMPORT_MARK) || HAND_USE.test(text)) byFile.set(rel, []);
}

/** A marked line's parameter and kind of helper: the same key is the same line */
const lineKey = (l) => `${/^\s*(\w+) = /.exec(l)?.[1]} ${/ = (naOptions|naLabelOptions|naLabels)\(/.exec(l)?.[1] ?? "numbers"}`;

/**
 * The text with the lines of each function's body as planned. A line that is there stays at its place (its text updated
 * when it differs), a line no longer planned is taken out, a new one goes after the function's last marked line, or at
 * the start of the body. Marked lines outside the bodies of the exported functions (ciAt's) are left as they are.
 */
function placeLines(file, text, fns) {
  const edits = []; // { from, to, text }
  for (const f of fns) {
    const open = text.indexOf("{", f.bodyPos);
    if (open < 0) {
      problems.push(`${f.name}: no { at its body`);
      continue;
    }
    const planned = new Map(f.lines.map((l) => [lineKey(l), l]));
    let after;
    let indent;
    for (let i = text.indexOf("\n", open) + 1; i > 0 && i < f.bodyEnd; ) {
      const next = text.indexOf("\n", i) + 1 || text.length;
      const line = text.slice(i, next).replace(/\r?\n$/, "");
      if (line.endsWith(LINE_MARK)) {
        const code = line.slice(0, -LINE_MARK.length);
        let want = planned.get(lineKey(code));
        // (the same keys in another order: the line stays as it is)
        const sorted = (l) => (l.match(/"\w+"/g) ?? []).sort().join() + l.replace(/\[.*\]/, "");
        if (want !== undefined && sorted(want) === sorted(code.trim())) want = planned.set(lineKey(code), code.trim()).get(lineKey(code));
        indent = /^\s*/.exec(code)[0];
        if (want === undefined && !f.keep.some((p) => lineKey(code) === `${p} numbers`)) edits.push({ from: i, to: next, text: "" });
        else if (want === undefined) after = next;
        else {
          if (want !== code.trim()) edits.push({ from: i, to: next, text: `${indent}${want}${LINE_MARK}\n` });
          planned.delete(lineKey(code));
          after = next;
        }
      }
      i = next;
    }
    if (planned.size === 0) continue;
    let at = after;
    if (at === undefined) {
      const eol = text.indexOf("\n", open);
      if (text.slice(open + 1, eol).trim() !== "") {
        problems.push(`${f.name} (${file}): the body starts on the line of its {; put it on its own line`);
        continue;
      }
      // after the statements that stay first and the lines of option-keys.mjs
      at = eol + 1;
      for (;;) {
        const next = text.indexOf("\n", at);
        if (next < 0) break;
        const line = text.slice(at, next);
        if (line.endsWith(OPTION_KEYS_MARK) || STAYS_FIRST.test(line.trim())) at = next + 1;
        else break;
      }
      const lineStart = text.lastIndexOf("\n", open) + 1;
      indent = `${/^\s*/.exec(text.slice(lineStart))[0]}  `;
    }
    edits.push({ from: at, to: at, text: [...planned.values()].map((l) => `${indent}${l}${LINE_MARK}\n`).join("") });
  }
  edits.sort((a, b) => b.from - a.from || b.to - a.to);
  let out = text;
  for (const e of edits) out = out.slice(0, e.from) + e.text + out.slice(e.to);
  return out;
}

const HELPERS = ["naNumber", "naNumbers", "naOptions", "naVectorized", "naLabels", "naLabelOptions"];
const MISSING_IMPORT = /^import \{([^}\n]*)\} from "[./]*internal\/missing\.js";\r?$/gm;

/**
 * The text with the import of the helpers it uses (in the generated lines and in lines written by hand, such as ecdf's
 * returned function). The import under the mark, wherever it has come to be below it, is updated at its place; the
 * names another import of the helpers' file brings (written by hand) are not imported again.
 */
function placeImport(file, text) {
  const mark = text.indexOf(`${IMPORT_MARK}\n`);
  const imports = [...text.matchAll(MISSING_IMPORT)].map((m) => ({ from: m.index, to: m.index + m[0].length + 1, names: m[1].split(",").map((n) => n.trim()).filter(Boolean) }));
  const generated = mark < 0 ? undefined : imports.find((m) => m.from > mark);
  const byHand = new Set(imports.filter((m) => m !== generated).flatMap((m) => m.names));
  const need = HELPERS.filter((h) => !byHand.has(h) && new RegExp(`\\b${h}\\(`).test(text));
  const up = file.split("/").length - 2;
  const from = `${up === 0 ? "./" : "../".repeat(up)}internal/missing.js`;
  const line = (names) => `import { ${names.join(", ")} } from "${from}";\n`;
  if (generated) {
    const have = generated.names.filter((n) => HELPERS.includes(n));
    if (need.length === have.length && need.every((h) => have.includes(h))) return text;
    const names = [...need, ...generated.names.filter((n) => !HELPERS.includes(n))];
    if (names.length) return text.slice(0, generated.from) + line(names) + text.slice(generated.to);
    const without = text.slice(0, generated.from) + text.slice(generated.to);
    return without.slice(0, mark) + without.slice(mark + IMPORT_MARK.length + 1);
  }
  const unmarked = mark < 0 ? text : text.slice(0, mark) + text.slice(mark + IMPORT_MARK.length + 1);
  if (!need.length) return unmarked;
  // before the first import, or before the generated block of option-keys.mjs when it comes first (a new run of
  // that script takes out its block with everything in it)
  const first = /^(import\b|\/\/ Generated by `node scripts\/option-keys\.mjs --write`)/m.exec(unmarked);
  const at = first ? first.index : /^(?:\/\/.*\n)*/.exec(unmarked)[0].length;
  return unmarked.slice(0, at) + `${IMPORT_MARK}\n${line(need)}` + unmarked.slice(at);
}

const problems = [];
let changed = 0;
let written = 0;
let files = 0;
for (const [file, fns] of byFile) {
  const path = `${root}${file}`;
  const original = readFileSync(path, "utf8");
  const out = placeImport(file, placeLines(file, original, fns));
  for (const f of fns) {
    written += f.lines.length;
    if (list) for (const l of f.lines) console.log(`${f.name}: ${l}`);
  }
  if (fns.some((f) => f.lines.length) || out.includes(IMPORT_MARK) || out !== original) files++;
  if (out !== original) {
    changed++;
    if (list || verbose) console.log(`${check ? "would change" : "changed"}: ${file}`);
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
  `${functions} exported functions; ${plans.filter((p) => p.lines.length).length} with lines, ${written} lines in ${files} files; ${changed} files ${check ? "would change" : "changed"}`,
];
if (noBody.length) report.push(`no body (${noBody.length}): ${noBody.join(", ")}`);
if (restParams.length) report.push(`numeric rest parameters, not touched (${restParams.length}): ${restParams.join(", ")}`);
if (optionParams.length) report.push(`options objects with numeric arrays or numbers, naOptions (${optionParams.length})${verbose ? `: ${optionParams.join("; ")}` : ""}`);
if (labelParams.length) report.push(`arrays of labels, naLabels (${labelParams.length})${verbose ? `: ${labelParams.join(", ")}` : ""}`);
if (optionLabels.length) report.push(`options with arrays of labels, naLabelOptions (${optionLabels.length})${verbose ? `: ${optionLabels.join("; ")}` : ""}`);
if (mixedParams.length) report.push(`numeric arrays in a union with other kinds, naNumbers only (${mixedParams.length})${verbose ? `: ${mixedParams.join(", ")}` : ""}`);
if (readsNullParams.length) report.push(`numbers the body reads as null itself (?? or == null), no naNumber (${readsNullParams.length}): ${readsNullParams.join(", ")}`);
if (destructured.length) report.push(`destructured numeric parameters, not touched: ${destructured.join(", ")}`);
for (const [reason, ps] of [...skippedParams].sort((a, b) => b[1].length - a[1].length)) {
  report.push(`skipped (${reason}): ${ps.length}${ps.length <= 30 || verbose ? `: ${ps.join(", ")}` : ""}`);
}
if (problems.length) report.push(`problems:\n${problems.map((p) => `  ${p}`).join("\n")}`);
process.stderr.write(`${report.join("\n")}\n`);
if (problems.length || (check && changed)) process.exitCode = 1;
