// Lists the keys of the options objects that the public functions take, from their types, for the check of unknown
// keys (src/internal/checkOptions.ts):
//
//   node scripts/option-keys.mjs [--table table.json] [--excluded excluded.json] [--write | --dry-run]
//
// Without --table (and without --write) the table is printed on stdout. Reads the exports of src/entries/* with the
// compiler API of the typescript package in node_modules (TypeScript 7, typescript/unstable/sync); no build.
//
// --write puts the checks into the sources (see writeChecks at the end): a generated block of key lists after the
// imports of each file and a checkOptions line at the start of each function, both marked, and the marked code of an
// earlier run taken out first. Run it after adding an exported function or changing an options type; --dry-run only
// counts what would change. Functions with a check of their own (OWN_CHECK), a hand-written first statement that stays
// before the checks (BEFORE_GENERATED), positions where the options and a data frame can both come (CONDITIONS), names
// of positions in the message (POSITION_PATHS) and distSummary's keys per distribution (from the d functions) are set
// below.
//
// The table has one entry per exported function that takes an options object somewhere: for each signature (each
// overload), the parameters whose type is an object with fixed keys, with the keys (the members of a union, an
// intersection and the extended interfaces together) and the nested objects with fixed keys under their path
// ("control", "control.inner"), and flags for what a person should look at (a union with a primitive, an array or a
// function at the same position, several object types in one union). `kinds` gives the kind of every parameter of a
// signature (options, primitive, excluded:reason), to see where overloads put an options object and data at the same
// position. `byPosition` merges the overloads, with `values`: the string and number literals a key's type allows
// (`alternative: "two.sided" | "less" | "greater"`; nested keys under their path, "control.method"), and `kinds`: what
// the members of a key's type are (literal, boolean, number, string, array, function, object), for the count of the
// values and the combinations that the comparisons with R reach (scripts/fuzz-coverage.mjs). `implementation` is the signature of the
// body of an overloaded function, flagged where it takes an options object at a position no overload has.
//
// A parameter or nested property is not an options object, and goes to the excluded list with its reason, when its
// type is (each member of a union on its own):
//   indexSignature  an object with an index signature: Record<string, ...>, DataFrame, contrasts; the keys are the
//                   user's data (but Record<string, never> is an options object that takes no key)
//   array           an array, a tuple or ArrayLike (Sample, Counts, number[][])
//   typedArray      Float64Array and the other typed arrays, ArrayBuffer, DataView
//   function        anything callable (callbacks, SplineFunction)
//   builtin         another object type of the standard library (Map, Set, Date, RegExp, Promise)
//   result          a result of the library given back to it (a fitted model, a test result): an interface or alias
//                   whose name ends in Result, Fit, Summary, Table or Grid (EmmGrid) or is QR (qr's decomposition) or
//                   NamedMatrix (cov2cor's named matrix, 1.48.0), or a parameter
//                   named fit, object or model
//   anyOrUnknown    any, unknown or object: no keys to check (but an interface of the library without members, such as
//                   GlmerSummaryOptions, is an options object that takes no key)
//   typeParameter   a type parameter whose constraint has no object with fixed keys
// Parameters whose types are only primitives (number, string, boolean, literals) are counted but not listed. Of the
// nested properties, only those of the kinds indexSignature, result, builtin and anyOrUnknown are listed (arrays,
// functions and primitives inside an options object are the ordinary case).

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { API, SignatureKind, SymbolFlags, TypeFlags } from "typescript/unstable/sync";

const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\\/g, "/");

const args = process.argv.slice(2);
const argValue = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const tablePath = argValue("--table");
const excludedPath = argValue("--excluded");
const write = args.includes("--write") || args.includes("--dry-run");
const dryRun = args.includes("--dry-run");

const TYPED_ARRAY = /^(Float(16|32|64)|Int(8|16|32)|Uint(8|16|32)|Uint8Clamped|BigInt64|BigUint64)Array$|^(ArrayBuffer|SharedArrayBuffer|DataView)$/;
// (NamedMatrix: cov, cor and covWt of a data frame given to cov2cor, 1.48.0)
const RESULT_NAME = /(Result|Fit|Summary|Table|Grid)$|^QR$|^NamedMatrix$/;
const RESULT_PARAM = new Set(["fit", "object", "model"]);
const MAX_DEPTH = 6;

const api = new API({ cwd: root });
const snapshot = api.updateSnapshot({ openProjects: [`${root}tsconfig.json`] });
const project = snapshot.getProjects()[0];
const checker = project.checker;

const relPath = (p) => {
  const path = (p ?? "").replace(/\\/g, "/");
  return path.toLowerCase().startsWith(root.toLowerCase()) ? path.slice(root.length) : path;
};
const isLibPath = (p) => /node_modules|\/lib\.[\w.]*d\.ts$|bundled:/.test(p ?? "");
const typeText = (t) => checker.typeToString(t);

/** The name of a type for the messages and the result rule: its alias, else its symbol. */
function typeName(t) {
  const alias = t.getAliasSymbol();
  if (alias) return alias.name;
  const sym = t.getSymbol();
  return sym && !sym.name.startsWith("__") ? sym.name : undefined;
}

/** The members of a type without undefined, null and void. */
function members(t) {
  const list = t.isUnionType() ? t.getTypes() : [t];
  return list.filter((m) => !(m.flags & (TypeFlags.Undefined | TypeFlags.Null | TypeFlags.Void)));
}

/** The ids of the object members of a type, to stop at a recursive type. */
const objectIds = (t) =>
  members(t)
    .filter((m) => m.flags & TypeFlags.Object || (m.isIntersectionType() && !m.getTypes().some((x) => x.flags & TypeFlags.Primitive)))
    .filter((m) => !checker.isArrayType(m) && !checker.isTupleType(m))
    .map((m) => m.id);

/** The string and number literals among the members of the types of a key (booleans left out), each once. */
function literalValues(types) {
  const out = [];
  for (const t of types) {
    for (const m of members(t)) {
      if ((m.isStringLiteralType() || m.isNumberLiteralType()) && !out.includes(m.value)) out.push(m.value);
    }
  }
  return out;
}

/** What the members of the types of a key are (undefined and null left out), each once, in a fixed order. */
function memberKinds(types) {
  const found = new Set();
  for (const t of types) {
    for (const m of members(t)) {
      if (m.isStringLiteralType() || m.isNumberLiteralType()) found.add("literal");
      else if (m.flags & (TypeFlags.BooleanLiteral | TypeFlags.Boolean)) found.add("boolean");
      else if (m.flags & TypeFlags.Number) found.add("number");
      else if (m.flags & (TypeFlags.String | TypeFlags.TemplateLiteral) || (m.isIntersectionType() && m.getTypes().some((x) => x.flags & TypeFlags.String))) found.add("string");
      else if (checker.isArrayType(m) || checker.isTupleType(m) || m.getSymbol()?.name === "ArrayLike" || TYPED_ARRAY.test(m.getSymbol()?.name ?? "")) found.add("array");
      else if (m.flags & TypeFlags.Object && checker.getSignaturesOfType(m, SignatureKind.Call).length > 0) found.add("function");
      else found.add("object");
    }
  }
  return ["literal", "boolean", "number", "string", "array", "function", "object"].filter((k) => found.has(k));
}

/**
 * The kind of one member of a union: { kind: "primitive" }, { kind: "object", type } (fixed keys) or
 * { kind: "excluded", reason, name }. `aliasName` is the alias of the enclosing union (Sample), for the messages.
 */
function classifyMember(m, paramName, aliasName) {
  const name = typeName(m) ?? aliasName;
  if (m.flags & (TypeFlags.Any | TypeFlags.Unknown)) return { kind: "excluded", reason: "anyOrUnknown", name };
  if (m.flags & TypeFlags.Never) return { kind: "primitive" };
  if (m.flags & TypeFlags.Primitive || m.flags & TypeFlags.TemplateLiteral) return { kind: "primitive" };
  // A branded primitive such as string & {} (a string with completions for the known values)
  if (m.isIntersectionType() && m.getTypes().some((x) => x.flags & TypeFlags.Primitive)) return { kind: "primitive" };
  if (m.isTypeParameter()) {
    const c = checker.getBaseConstraintOfType(m);
    if (!c || c.id === m.id) return { kind: "excluded", reason: "typeParameter", name };
    const inner = members(c).map((x) => classifyMember(x, paramName, typeName(c)));
    const objects = inner.filter((x) => x.kind === "object");
    if (objects.length === 1) return objects[0];
    if (inner.every((x) => x.kind === "primitive")) return { kind: "primitive" };
    return { kind: "excluded", reason: "typeParameter", name, inner };
  }
  if (!(m.flags & (TypeFlags.Object | TypeFlags.Intersection))) return { kind: "excluded", reason: "anyOrUnknown", name };
  if (checker.isArrayType(m) || checker.isTupleType(m)) return { kind: "excluded", reason: "array", name };
  const sym = m.getSymbol();
  if (sym?.name === "ArrayLike") return { kind: "excluded", reason: "array", name: sym.name };
  if (sym && TYPED_ARRAY.test(sym.name)) return { kind: "excluded", reason: "typedArray", name: sym.name };
  if (checker.getSignaturesOfType(m, SignatureKind.Call).length > 0) return { kind: "excluded", reason: "function", name };
  const indexInfos = checker.getIndexInfosOfType(m);
  if (indexInfos.length > 0) {
    const fixed = checker.getPropertiesOfType(m).map((p) => p.name).filter((k) => !k.startsWith("__@"));
    // Record<string, never>: an options object that takes no key (every key is unknown)
    if (fixed.length === 0 && indexInfos.every((i) => i.valueType.flags & TypeFlags.Never)) return { kind: "object", type: m, name };
    return { kind: "excluded", reason: "indexSignature", name, ...(fixed.length ? { fixedKeys: fixed } : {}) };
  }
  if (sym && !sym.name.startsWith("__") && sym.declarations?.length && sym.declarations.every((d) => isLibPath(d.path))) {
    return { kind: "excluded", reason: "builtin", name: sym.name };
  }
  if ((name && RESULT_NAME.test(name)) || RESULT_PARAM.has(paramName)) return { kind: "excluded", reason: "result", name };
  const props = checker.getPropertiesOfType(m).filter((p) => !p.name.startsWith("__@"));
  // An options interface of the library without keys (interface GlmerSummaryOptions {}): no key is known
  if (props.length === 0 && sym && !sym.name.startsWith("__") && sym.declarations?.length && sym.declarations.every((d) => !isLibPath(d.path))) {
    return { kind: "object", type: m, name };
  }
  if (props.length === 0) return { kind: "excluded", reason: "anyOrUnknown", name: name ?? typeText(m) };
  return { kind: "object", type: m, name };
}

/**
 * The analysis of a type at a parameter or a property: the keys (merged over the object members), the nested objects
 * and the flags; or, when no member is an object with fixed keys, the reasons of the excluded members.
 */
function analyse(t, paramName, depth, seen) {
  const alias = t.getAliasSymbol()?.name;
  const parts = members(t).map((m) => classifyMember(m, paramName, alias));
  const objects = parts.filter((p) => p.kind === "object");
  const excluded = parts.filter((p) => p.kind === "excluded");
  const primitives = parts.filter((p) => p.kind === "primitive");
  if (objects.length === 0) {
    if (excluded.length === 0) return { kind: "primitive" };
    return { kind: "excluded", reasons: excluded.map(({ reason, name, fixedKeys }) => ({ reason, ...(name ? { name } : {}), ...(fixedKeys ? { fixedKeys } : {}) })) };
  }
  const keys = [];
  const nested = [];
  const nestedExcluded = [];
  const flags = [];
  if (objects.length > 1) flags.push(`union of ${objects.length} object types (${objects.map((o) => o.name ?? "anonymous").join(", ")})`);
  if (primitives.length) flags.push(`union with a primitive (${typeText(t)})`);
  for (const e of excluded) flags.push(`union with ${e.reason}${e.name ? ` (${e.name})` : ""}`);
  const propTypes = new Map();
  for (const o of objects) {
    for (const p of checker.getPropertiesOfType(o.type)) {
      if (p.name.startsWith("__@")) continue;
      if (!keys.includes(p.name)) keys.push(p.name);
      const pt = checker.getTypeOfSymbol(p);
      if (pt) (propTypes.get(p.name) ?? propTypes.set(p.name, []).get(p.name)).push(pt);
    }
  }
  const values = {};
  const kinds = {};
  // 1.44.3: the keys whose type allows null (null has a meaning of its own there); a null for any other key is R's NA
  // and an error (src/internal/nullableOptions.ts, checked by checkOptions)
  const nullable = [...propTypes].filter(([, types]) => types.some((t) => (t.isUnionType() ? t.getTypes() : [t]).some((m) => m.flags & TypeFlags.Null))).map(([k]) => k);
  for (const [key, types] of propTypes) {
    const v = literalValues(types);
    if (v.length) values[key] = v;
    kinds[key] = memberKinds(types);
  }
  if (depth < MAX_DEPTH) {
    for (const [key, types] of propTypes) {
      for (const pt of types) {
        const ids = objectIds(pt);
        if (ids.some((id) => seen.has(id))) {
          flags.push(`recursive type at ${key}`);
          continue;
        }
        const inner = analyse(pt, key, depth + 1, new Set([...seen, ...ids]));
        if (inner.kind === "options") {
          const prev = nested.find((n) => n.path === key);
          if (prev) {
            for (const k of inner.keys) if (!prev.keys.includes(k)) prev.keys.push(k);
            for (const k of inner.nullable) if (!prev.nullable.includes(k)) prev.nullable.push(k);
          } else {
            nested.push({ path: key, keys: inner.keys, nullable: [...inner.nullable], ...(inner.flags.length ? { flags: inner.flags } : {}), type: typeText(pt) });
          }
          for (const n of inner.nested) nested.push({ ...n, path: `${key}.${n.path}` });
          for (const n of inner.nestedExcluded) nestedExcluded.push({ ...n, path: `${key}.${n.path}` });
          for (const [k, v] of Object.entries(inner.values)) {
            const list = (values[`${key}.${k}`] ??= []);
            for (const x of v) if (!list.includes(x)) list.push(x);
          }
          for (const [k, v] of Object.entries(inner.kinds)) kinds[`${key}.${k}`] = v;
        } else if (inner.kind === "excluded") {
          const listed = inner.reasons.filter((r) => ["indexSignature", "result", "builtin", "anyOrUnknown"].includes(r.reason));
          if (listed.length) nestedExcluded.push({ path: key, reasons: listed, type: typeText(pt) });
        }
      }
    }
  }
  return { kind: "options", keys, nested, nestedExcluded, flags, values, kinds, nullable };
}

/** The primitive types (number, string, boolean) that a parameter's type accepts; all three for any and unknown */
function primitiveKinds(t, found = new Set()) {
  for (const m of members(t)) {
    if (m.flags & (TypeFlags.Any | TypeFlags.Unknown)) for (const k of ["number", "string", "boolean"]) found.add(k);
    else if (m.isNumberLiteralType() || m.flags & TypeFlags.Number) found.add("number");
    else if (m.isStringLiteralType() || m.flags & (TypeFlags.String | TypeFlags.TemplateLiteral)) found.add("string");
    else if (m.flags & (TypeFlags.BooleanLiteral | TypeFlags.Boolean)) found.add("boolean");
    else if (m.isIntersectionType() && m.getTypes().some((x) => x.flags & TypeFlags.String)) found.add("string");
    else if (m.isTypeParameter()) {
      const c = checker.getBaseConstraintOfType(m);
      if (c && c.id !== m.id) primitiveKinds(c, found);
      else for (const k of ["number", "string", "boolean"]) found.add(k);
    }
  }
  return [...found];
}

/** The kind of a parameter for the table: options, primitive, or excluded with the reasons. */
const kindOf = (a) => (a.kind === "excluded" ? `excluded:${[...new Set(a.reasons.map((r) => r.reason))].join("|")}` : a.kind);

function optionEntry(p, pt, index, rest, a) {
  const o = { index, param: p.name, ...(rest ? { rest: true } : {}), type: typeText(pt), keys: a.keys };
  if (a.nested.length) o.nested = a.nested;
  if (a.flags.length) o.flags = a.flags;
  return o;
}

/** The signature of the declaration with a body (the implementation of the overloads), if any. */
function implementationSignature(target) {
  for (const d of target.declarations ?? []) {
    const node = d.resolve(project);
    if (node?.body) return checker.getSignatureFromDeclaration(node);
  }
  return undefined;
}

/**
 * The first statement of a body that stays before the generated checks: lmer's and lmerTest's check of R's arguments
 * that are not supported (an Error naming the argument, before the RangeError of an unknown key)
 */
const BEFORE_GENERATED = /^checkLmerOptions\(/;

/**
 * The declaration with a body (the implementation): its file, its parameters and the offset just after its `{` (or
 * just after the `;` of a first statement matching BEFORE_GENERATED, written on one line)
 */
function bodyDeclaration(target) {
  for (const d of target.declarations ?? []) {
    const node = d.resolve(project);
    if (!node?.body) continue;
    const file = relPath(d.path);
    const text = readFileSync(`${root}${file}`, "utf8");
    let open = text.indexOf("{", node.body.pos);
    const first = node.body.statements?.[0];
    if (first && BEFORE_GENERATED.test(text.slice(first.pos, first.end).trim())) open = first.end - 1;
    const params = [...node.parameters].map((p) => ({ name: typeof p.name.text === "string" ? p.name.text : undefined, rest: !!p.dotDotDotToken }));
    return { file, open, params };
  }
  return undefined;
}

const table = [];
const excludedList = [];
const bodies = new Map();
let distNames;
const counts = { functions: 0, signatures: 0, parameters: 0, primitiveParameters: 0, optionParameters: 0, excludedParameters: 0 };
const skippedExports = [];
const byTarget = new Map();

const entries = readdirSync(`${root}src/entries`).filter((f) => f.endsWith(".ts")).sort();
for (const entryFile of entries) {
  const entry = entryFile.replace(/\.ts$/, "");
  const sf = project.program.getSourceFile(`${root}src/entries/${entryFile}`);
  const moduleSymbol = checker.getSymbolAtLocation(sf);
  for (const exp of checker.getExportsOfModule(moduleSymbol)) {
    const target = exp.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp;
    const type = checker.getTypeOfSymbol(target);
    const sigs = type ? checker.getSignaturesOfType(type, SignatureKind.Call) : [];
    if (sigs.length === 0) {
      if (target.valueDeclaration) skippedExports.push({ name: exp.name, entry, reason: "not callable" });
      continue;
    }
    const prev = byTarget.get(target.id);
    if (prev) {
      if (!prev.entries.includes(entry)) prev.entries.push(entry);
      continue;
    }
    const fn = { name: exp.name, entries: [entry], file: relPath(target.valueDeclaration?.path ?? target.declarations?.[0]?.path), overloads: sigs.length, signatures: [], byPosition: {} };
    byTarget.set(target.id, fn);
    counts.functions++;
    sigs.forEach((sig, overload) => {
      counts.signatures++;
      const params = sig.getParameters();
      const sigOut = { overload, params: params.map((p) => p.name), kinds: [], prims: [], options: [] };
      params.forEach((p, index) => {
        counts.parameters++;
        const pt = checker.getTypeOfSymbol(p);
        const rest = sig.hasRestParameter && index === params.length - 1;
        const a = analyse(pt, p.name, 0, new Set(objectIds(pt)));
        sigOut.kinds.push(kindOf(a));
        sigOut.prims.push(primitiveKinds(pt));
        if (a.kind === "primitive") {
          counts.primitiveParameters++;
        } else if (a.kind === "excluded") {
          counts.excludedParameters++;
          excludedList.push({ function: exp.name, entries: fn.entries, overload, index, param: p.name, ...(rest ? { rest: true } : {}), type: typeText(pt), reasons: a.reasons });
        } else {
          counts.optionParameters++;
          sigOut.options.push(optionEntry(p, pt, index, rest, a));
          const pos = (fn.byPosition[index] ??= { keys: [], nested: {} });
          for (const k of a.keys) if (!pos.keys.includes(k)) pos.keys.push(k);
          for (const k of a.nullable) if (!(pos.nullable ??= []).includes(k)) pos.nullable.push(k);
          for (const n of a.nested) for (const k of n.nullable ?? []) if (!((pos.nestedNullable ??= {})[n.path] ??= []).includes(k)) pos.nestedNullable[n.path].push(k);
          for (const [k, v] of Object.entries(a.values)) {
            const list = ((pos.values ??= {})[k] ??= []);
            for (const x of v) if (!list.includes(x)) list.push(x);
          }
          for (const [k, v] of Object.entries(a.kinds)) {
            const list = ((pos.kinds ??= {})[k] ??= []);
            for (const x of v) if (!list.includes(x)) list.push(x);
          }
          for (const n of a.nested) {
            const nk = (pos.nested[n.path] ??= []);
            for (const k of n.keys) if (!nk.includes(k)) nk.push(k);
          }
          for (const n of a.nestedExcluded) {
            excludedList.push({ function: exp.name, entries: fn.entries, overload, index, param: p.name, path: n.path, type: n.type, reasons: n.reasons });
          }
        }
      });
      fn.signatures.push(sigOut);
    });
    // The implementation of an overloaded function: the positions where it takes an options object that no overload
    // has there (an options object in place of an optional argument, read by the body before the check)
    const impl = sigs.length > 1 ? implementationSignature(target) : undefined;
    if (impl) {
      const params = impl.getParameters();
      const implOut = { params: params.map((p) => p.name), kinds: [], options: [] };
      params.forEach((p, index) => {
        const pt = checker.getTypeOfSymbol(p);
        const a = analyse(pt, p.name, 0, new Set(objectIds(pt)));
        implOut.kinds.push(kindOf(a));
        if (a.kind === "options") {
          const o = optionEntry(p, pt, index, impl.hasRestParameter && index === params.length - 1, a);
          if (!fn.byPosition[index]) o.flags = [...(o.flags ?? []), "options at a position no overload has"];
          implOut.options.push(o);
        }
      });
      fn.implementation = implOut;
    }
    if (write) {
      const body = bodyDeclaration(target);
      if (body) bodies.set(fn, body);
      if (exp.name === "distSummary") distNames = members(checker.getTypeOfSymbol(sigs[0].getParameters()[0])).map((m) => typeText(m).replace(/"/g, ""));
    }
    table.push(fn);
  }
}

api.close();

// ---------------------------------------------------------------------------------------------------------------------
// --write: the checks of unknown keys in the sources
//
// Each file with an exported function that takes options gets, after its imports, a generated block with the import
// of checkOptions and one constant per key list (PNORM_KEYS, OPTIM_CONTROL_KEYS), and each such function gets one
// line per options position (and per nested object) at the start of its body. The generated code is marked, and a
// new run takes out that of the last run first, so that the checks follow the types after every change.

const GENERATED_BEGIN = "// Generated by `node scripts/option-keys.mjs --write` from the option types; do not edit (begin)";
const GENERATED_END = "// Generated by `node scripts/option-keys.mjs --write` (end)";
const LINE_MARK = " // generated: option-keys.mjs";

/**
 * Functions with a check of their own: lmerAnova and glmerAnova, whose keys depend on the overload (a fit or an array
 * of fits), which the merged keys of its options position cannot tell (src/models/lmerAnova.ts,
 * src/models/glmerAnova.ts)
 */
// powerRocTest checks its own options too: their position depends on whether the first arguments are curves or
// binormal parameters (src/htest/rocVar.ts)
const OWN_CHECK = new Set(["lmerAnova", "glmerAnova", "powerRocTest"]);

/**
 * Positions where an options object and the user's data with keys of its own (a data frame) can both come: the
 * condition, from the names of the parameters of the implementation, under which the value is the options.
 */
const formulaOrOptions = (p) => `typeof ${p[0]} !== "string" && isOptionsObject(${p[1]})`;
const CONDITIONS = {
  tTest: { 1: formulaOrOptions },
  pageTest: { 1: formulaOrOptions },
  wilcoxTest: { 1: formulaOrOptions },
  onewayTest: { 1: formulaOrOptions },
  roc: { 1: formulaOrOptions },
  // survfit(fit, options) and survfitCoxph(fit, options) on a Cox fit from a formula; survfit(formula, data, options)
  survfit: { 1: (p) => `typeof ${p[0]} === "object" && !Array.isArray(${p[0]}) && isOptionsObject(${p[1]})` },
  survfitCoxph: { 1: (p) => `typeof ${p[0]} === "object" && !Array.isArray(${p[0]}) && isOptionsObject(${p[1]})` },
  // geeAnova(fit, reduced) compares two fits; geeAnova(fit, options) is the sequential table
  geeAnova: { 1: (p) => `!isGeeResult(${p[1]})` },
  // cov(d1, d2) and cor(d1, d2) of two data frames (1.48.0); cov(x, options) (src/descriptive/cov.ts)
  cov: { 1: (p) => `isOptionsObject(${p[1]}) && !isFrameArg(${p[1]})` },
  cor: { 1: (p) => `isOptionsObject(${p[1]}) && !isFrameArg(${p[1]})` },
};

/**
 * Options positions shown in the message under a name, as R's argument it stands for: optimHess(par, fn, gr, control)
 * gives "unknown option 'control.maxitt' for optimHess", as optim's control does
 */
const POSITION_PATHS = {
  optimHess: { 3: "control" },
};

/** Reasons of a parameter's kind that a plain object test cannot tell from the options */
const NEEDS_CONDITION = new Set(["indexSignature", "result", "builtin", "anyOrUnknown", "typeParameter"]);

/**
 * The keys distSummary takes for a distribution: those of its d function (the parameters after x, then the keys of
 * the options without log and ncp), as distSummary("gamma", { shape, rate }) for dgamma(x, shape, { rate }). The
 * summaries are those of the central distributions: ncp (chisq, beta, t, f) is not read, so it is an unknown key.
 */
function distSummaryKeys(fns) {
  const keys = {};
  const missing = [];
  for (const name of distNames ?? []) {
    const d = fns.find((f) => f.name === `d${name}`);
    if (!d) {
      missing.push(name);
      continue;
    }
    const list = [];
    for (const sig of d.signatures) {
      const at = sig.kinds.indexOf("options");
      for (const p of sig.params.slice(1, at < 0 ? undefined : at)) if (!list.includes(p)) list.push(p);
      for (const o of sig.options) for (const k of o.keys) if (k !== "log" && k !== "ncp" && !list.includes(k)) list.push(k);
    }
    keys[name] = list;
  }
  return { keys, missing };
}

/** Takes out the generated code; returns the text and the removed ranges [start, end) of the original */
function stripGenerated(text) {
  const removed = [];
  let i = 0;
  while (i < text.length) {
    const end = text.indexOf("\n", i);
    const lineEnd = end < 0 ? text.length : end + 1;
    const line = text.slice(i, end < 0 ? text.length : end).replace(/\r$/, "");
    if (line === GENERATED_BEGIN) {
      const close = text.indexOf(GENERATED_END, i);
      if (close < 0) throw new Error("generated block without its end");
      const after = text.indexOf("\n", close);
      const blockEnd = after < 0 ? text.length : after + 1;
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

const constName = (name) => name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase();

/** A key list as a constant: an array for a few keys, a Set (marked pure for tree shaking) for more */
function keyConstant(name, keys, maxWidth = 120) {
  const items = keys.map((k) => JSON.stringify(k));
  const [open, close] = keys.length <= 8 ? ["[", "] as const;"] : ["/* @__PURE__ */ new Set([", "]);"];
  const one = `const ${name} = ${open}${items.join(", ")}${close}`;
  if (one.length <= maxWidth) return [one];
  const lines = [`const ${name} = ${open}`];
  let line = "  ";
  for (const item of items) {
    if (line.length + item.length + 2 > maxWidth && line.trim()) {
      lines.push(line.trimEnd());
      line = "  ";
    }
    line += `${item}, `;
  }
  lines.push(line.trimEnd().replace(/,$/, ","));
  lines.push(close);
  return lines;
}

/** The reasons (array, indexSignature, ...) of the other types that can come at an options position */
function positionReasons(fn, p) {
  const reasons = new Set();
  for (const sig of [...fn.signatures, ...(fn.implementation ? [fn.implementation] : [])]) {
    const kind = sig.kinds[p];
    if (kind === undefined) continue;
    if (kind.startsWith("excluded:")) for (const r of kind.slice(9).split("|")) reasons.add(r);
    const o = sig.options.find((x) => x.index === p);
    for (const f of o?.flags ?? []) {
      const m = /^union with (\w+)/.exec(f);
      if (m && m[1] !== "a") reasons.add(m[1]);
    }
  }
  return reasons;
}

/**
 * Kinds that a function refuses itself at a position, with a message of its own (tTest(x, "pnorm"): "'y' must be a
 * numeric sample, not a string"), and resolveText's second argument, which is a locale and not options
 */
const REFUSED_BY_ITSELF = {
  tTest: { 1: ["string"] },
  wilcoxTest: { 1: ["string"] },
  binomTest: { 1: ["string"] },
  resolveText: { 1: ["number", "string", "boolean"] },
};

/**
 * The line that refuses a primitive at the options position `p`, of the types that no signature takes there; the next
 * argument goes with it, by which a callback of Array.prototype.map is known. The keys of the example in the message
 * are inside the branch, so that the check costs one comparison of the type.
 */
function primitiveCheck(fn, p, expr, params, restIndex) {
  const taken = new Set(fn.signatures.flatMap((s) => s.prims[p] ?? []));
  const refused = ["number", "string", "boolean"].filter((k) => !taken.has(k) && !REFUSED_BY_ITSELF[fn.name]?.[p]?.includes(k));
  if (!refused.length) return undefined;
  const primitive = refused.length === 3 ? `typeof ${expr} !== "object" && ${expr} !== undefined` : refused.map((k) => `typeof ${expr} === "${k}"`).join(" || ");
  // (at the second position all the arguments go: a callback of (value, index, array) or (value, key, object) is known
  // by its third argument holding its first)
  const next = p === 1 ? "arguments" : p + 1 < params.length && !(restIndex >= 0 && p + 1 >= restIndex) && params[p + 1] ? params[p + 1] : `arguments[${p + 1}]`;
  const pos = fn.byPosition[p] ?? { keys: [], kinds: {} };
  const keyOf = (...kinds) => pos.keys.find((k) => kinds.some((kind) => pos.kinds?.[k]?.includes(kind))) ?? (pos.keys[0] ? `${pos.keys[0]}: ...` : "");
  // For a string the option that R users give by position most often, and never the handling of missing values
  // (tTest(x, y, "less") is { alternative: "less" }) where the function has another option
  const strings = pos.keys.filter((k) => ["literal", "string"].some((kind) => pos.kinds?.[k]?.includes(kind)));
  const text = ["alternative", "method"].find((k) => strings.includes(k)) ?? strings.find((k) => k !== "naAction") ?? keyOf("literal", "string");
  const examples = [keyOf("number"), text, keyOf("boolean")];
  // A position that also takes data in some signature (tTest(x, y) and tTest(x, options)), or an object that is not
  // named as options (kernelValue's kernel): the message names the argument instead
  const names = [...new Set(fn.signatures.map((s) => s.params[p]).filter(Boolean))];
  const optionsOnly = fn.signatures.every((s) => s.kinds[p] === undefined || s.kinds[p] === "options") && names.every((n) => /options|opts|control/i.test(n));
  // (options given as null are none, as undefined: notOptions gives {})
  const all = [optionsOnly && refused.length === 3 ? `${expr} === null` : "", refused.length === 3 && (p === 1 || optionsOnly) ? `(${primitive})` : primitive];
  // (a Set's forEach passes the value twice, which may be an array: new Set([a, b]).forEach(median))
  if (p === 1) all.push("arguments[2] instanceof Set");
  const condition = all.filter((v) => v !== "").join(" || ");
  const what = optionsOnly ? "" : `, ${JSON.stringify(names.map((n) => n.replace(/OrOptions$/, "")).join(" or "))}`;
  // The options of a callback are set to {}: the index must not go on to a function that the body calls
  return `if (${condition}) ${optionsOnly || (p === 1 && /^[A-Za-z_]\w*$/.test(expr)) ? `${expr} = ` : ""}notOptions(${expr}, ${next}, ${JSON.stringify(fn.name)}, ${JSON.stringify(examples)}${what});`;
}

/**
 * The options of type "a" | "b" whose unknown strings the function itself did not refuse (1.49.2: another method was
 * then taken without a sign): checkOptionChoice is generated for them, with the values of the type. "partial": R's partial
 * matching works there and every prefix of a value is let through; "exact": only the values; a list: the values whose
 * prefixes are let through (the other prefixes were silently another method).
 */
const CHOICES = {
  add1: { test: ["Chisq", "LRT", "F", "none"].filter((v) => v !== "none") },
  arima: { hessian: "partial" },
  autoArima: { ic: "exact", seasonalTest: "partial" },
  balTab: { estimand: "exact", binary: "exact" },
  boxCoxLambda: { method: "exact" },
  ciThresholds: { bestMethod: "partial" },
  classIntervals: { scalest: "partial" },
  coxph: { ties: "partial" },
  cvGlmnet: { typeMeasure: ["auc", "class"], typeMultinomial: "partial" },
  drop1: { test: ["Chisq", "LRT", "F"] },
  emmConfint: { type: "exact" },
  emmeans: { covReduce: "partial", wtNuis: "partial", lmerDf: "exact", type: "exact" },
  emmipData: { covReduce: "partial", wtNuis: "partial", lmerDf: "exact", type: "exact" },
  emmPlotData: { type: "exact" },
  emmSummary: { type: "exact" },
  emmTest: { type: "exact" },
  emtrends: { wtNuis: "partial", lmerDf: "exact", type: "exact" },
  ets: { optCrit: "exact" },
  flignerTest: { naAction: "exact" },
  format: { as: "exact" },
  frdAllPairsConoverTest: { pAdjustMethod: "partial" },
  frdManyOneNemenyiTest: { alternative: "partial" },
  free1wayConfint: { test: "exact" },
  friedmanTest: { naAction: "exact" },
  geePredict: { type: "exact" },
  geeVcov: { type: ["robust"] },
  glmnet: { typeMultinomial: "partial" },
  glmnetPredict: { type: ["link", "response", "class"] },
  holt: { initial: "exact" },
  hw: { initial: "exact" },
  jointTests: { covReduce: "partial", wtNuis: "partial", lmerDf: "exact", type: "exact", regrid: "partial", mode: "partial" },
  kappa: { norm: "partial", method: "exact" },
  kruskalTest: { naAction: "exact" },
  ksTest: { naAction: "exact" },
  loess: { traceHat: "partial", naAction: "exact" },
  meanAD: { center: "exact" },
  moodTest: { naAction: "exact" },
  mstl: { sWindow: "exact" },
  ndiffs: { type: "exact" },
  netleague: { bracket: "exact" },
  nsdiffs: { test: "partial" },
  ocsbTest: { lagMethod: "partial" },
  onewayTest: { naAction: "exact" },
  ansariTest: { naAction: "exact" },
  bartlettTest: { naAction: "exact" },
  corTest: { naAction: "exact" },
  varTest: { naAction: "exact" },
  wilcoxTest: { naAction: "exact" },
  pageTest: { alternative: "partial", naAction: "exact" },
  powerFree1wayTest: { alternative: "exact" },
  print: { as: "exact" },
  qccOverdispersionTest: { type: "exact" },
  qmvt: { tail: "exact" },
  qmvnorm: { tail: "exact" },
  metaSubgroup: { methodTau: "partial", methodRandomCi: "partial", methodTauCi: "partial" },
  qcc: { stdDev: "partial" },
  cusum: { stdDev: "partial" },
  mleConfint: { method: "exact" },
  netrank: { smallValues: "exact" },
  rmaMv: { struct: "exact", test: "exact", dfs: "exact" },
  loglmResiduals: { type: "exact" },
  mjca: { lambda: "exact" },
  bizdays: { finCenter: "exact" },
  quadeTest: { naAction: "exact" },
  rank: { naLast: "exact" },
  readDta: { dates: "exact" },
  readPor: { dates: "exact" },
  readSas: { dates: "exact" },
  readSav: { dates: "exact" },
  readXlsx: { dates: "exact", colTypes: "exact" },
  readXpt: { dates: "exact" },
  refGrid: { wtNuis: "partial", lmerDf: "exact", type: "exact" },
  rqPredictInterval: { type: "exact" },
  ses: { initial: "exact" },
  specPgram: { naAction: "exact" },
  spectrum: { naAction: "exact", arMethod: "partial" },
  stl: { sWindow: "exact" },
  stlm: { method: "exact", sWindow: "exact" },
  survfit: { confType: "partial", naAction: "exact" },
  survfitCoxph: { confType: "partial", ties: "partial" },
  survivalROC: { window: "partial" },
  terasvirtaTest: { type: "partial" },
  toBlocks: { as: "exact" },
  tTest: { naAction: "exact", alternative: "partial" },
  whiteTest: { type: "partial" },
  zTest: { alternative: "partial" },
};

/** The plan of the checks of one function: its constants and the lines at the start of its body, or the problems */
function planFunction(fn, body, taken) {
  const problems = [];
  const params = body.params.map((p) => p.name);
  const restIndex = body.params.findIndex((p) => p.rest);
  const positions = new Map();
  for (const [p, pos] of Object.entries(fn.byPosition)) positions.set(Number(p), { keys: [...pos.keys], nested: { ...(pos.nested ?? {}) } });
  for (const o of fn.implementation?.options ?? []) {
    const pos = positions.get(o.index) ?? positions.set(o.index, { keys: [], nested: {} }).get(o.index);
    for (const k of o.keys) if (!pos.keys.includes(k)) pos.keys.push(k);
    for (const n of o.nested ?? []) {
      const nk = (pos.nested[n.path] ??= []);
      for (const k of n.keys) if (!nk.includes(k)) nk.push(k);
    }
  }
  const constants = [];
  const lines = [];
  const imports = new Set(["checkOptions"]);
  const base = constName(fn.name);
  const distinct = new Set([...positions.values()].map((v) => v.keys.join(","))).size;
  const constantFor = (name, keys) => {
    const same = constants.find((c) => c.keys.join(",") === keys.join(","));
    if (same) return same.name;
    let unique = name;
    for (let n = 2; taken.has(unique); n++) unique = `${name}_${n}`;
    taken.add(unique);
    constants.push({ name: unique, keys });
    return unique;
  };
  for (const [p, pos] of [...positions].sort((a, b) => a[0] - b[0])) {
    let expr;
    if (restIndex >= 0 && p >= restIndex) {
      expr = `optionsIn(${params[restIndex]})`;
      imports.add("optionsIn");
    } else if (p < params.length) {
      expr = params[p];
      if (expr === undefined) problems.push(`${fn.name}: the parameter at ${p} is destructured; give it a name`);
    } else {
      problems.push(`${fn.name}: the implementation has no parameter at ${p}`);
    }
    if (expr === undefined) continue;
    const reasons = positionReasons(fn, p);
    let condition;
    const custom = CONDITIONS[fn.name]?.[p];
    if (custom) {
      condition = custom(params);
      imports.add("isOptionsObject");
    } else if ([...reasons].some((r) => NEEDS_CONDITION.has(r))) {
      problems.push(`${fn.name}: at ${p} the options can be ${[...reasons].join(", ")}; add a condition to CONDITIONS`);
      continue;
    } else if ((reasons.has("array") || reasons.has("typedArray")) && !expr.startsWith("optionsIn(")) {
      condition = `isOptionsObject(${expr})`;
      imports.add("isOptionsObject");
    }
    const name = constantFor(distinct > 1 ? `${base}_KEYS_${p}` : `${base}_KEYS`, pos.keys);
    const guard = condition ? `if (${condition}) ` : "";
    const named = POSITION_PATHS[fn.name]?.[p];
    // A number, string or boolean where the options object belongs (1.49.2): R's way of writing, pnorm(1, 5, 2), was
    // silently ignored. Not for the rest parameters (optionalArgs names them), and not for a first argument that is
    // also the data
    const prim = !(restIndex >= 0 && p >= restIndex) && !(p === 0 && (reasons.has("array") || reasons.has("typedArray"))) && primitiveCheck(fn, p, expr, params, restIndex);
    if (prim) {
      lines.push(prim);
      imports.add("notOptions");
    }
    lines.push(`${guard}checkOptions(${expr}, ${name}, ${JSON.stringify(fn.name)}${named ? `, ${JSON.stringify(named)}` : ""});`);
    for (const [path, keys] of Object.entries(pos.nested)) {
      const nestedName = constantFor(`${base}_${constName(path.replace(/\./g, "_"))}_KEYS`, keys);
      imports.add("nestedOptions");
      const shown = named ? `${named}.${path}` : path;
      lines.push(`${guard}checkOptions(nestedOptions(${expr}, ${JSON.stringify(path)}), ${nestedName}, ${JSON.stringify(fn.name)}, ${JSON.stringify(shown)});`);
    }
    for (const [key, mode] of Object.entries(CHOICES[fn.name] ?? {})) {
      const values = (fn.byPosition[p]?.values?.[key] ?? []).filter((v) => typeof v === "string");
      if (!values.length) continue;
      const list = constantFor(`${base}_${constName(key)}_VALUES`, values);
      const prefixes = mode === "partial" ? "" : mode === "exact" ? ", []" : `, ${JSON.stringify(mode)}`;
      imports.add("checkOptionChoice");
      lines.push(`${guard}checkOptionChoice(${expr}, ${JSON.stringify(key)}, ${list}, ${JSON.stringify(fn.name)}${prefixes});`);
    }
  }
  return { constants, lines, imports, problems };
}

function writeChecks(fns) {
  const byFile = new Map();
  const problems = [];
  const skipped = [];
  const takenByFile = new Map();
  const taken = (file) => takenByFile.get(file) ?? takenByFile.set(file, new Set()).get(file);
  for (const fn of fns) {
    if (OWN_CHECK.has(fn.name)) {
      skipped.push(`${fn.name} (a check of its own)`);
      continue;
    }
    const body = bodies.get(fn);
    if (!body) {
      problems.push(`${fn.name}: no declaration with a body`);
      continue;
    }
    const plan = planFunction(fn, body, taken(body.file));
    problems.push(...plan.problems);
    const entry = byFile.get(body.file) ?? byFile.set(body.file, { constants: [], imports: new Set(), bodies: [] }).get(body.file);
    entry.constants.push(...plan.constants);
    for (const i of plan.imports) entry.imports.add(i);
    entry.bodies.push({ open: body.open, lines: plan.lines, name: fn.name });
  }
  // distSummary(distribution, params): params is a Record in the type; the keys depend on the distribution
  const ds = table.find((f) => f.name === "distSummary");
  const dsBody = ds && bodies.get(ds);
  if (dsBody) {
    const { keys, missing } = distSummaryKeys(fns);
    if (missing.length) skipped.push(`distSummary for ${missing.join(", ")} (no d function of that name)`);
    const entry = byFile.get(dsBody.file) ?? byFile.set(dsBody.file, { constants: [], imports: new Set(), bodies: [] }).get(dsBody.file);
    entry.imports.add("checkOptions");
    entry.constants.push({ name: "DIST_SUMMARY_KEYS", record: keys });
    const [dist, params] = dsBody.params.map((p) => p.name);
    entry.bodies.push({
      open: dsBody.open,
      name: "distSummary",
      lines: [`if (Object.hasOwn(DIST_SUMMARY_KEYS, ${dist})) checkOptions(${params}, DIST_SUMMARY_KEYS[${dist}] ?? [], "distSummary");`],
    });
  } else {
    problems.push("distSummary: not found");
  }
  if (problems.length) {
    process.stderr.write(`Not written; fix these first:\n${problems.map((p) => `  ${p}\n`).join("")}`);
    process.exitCode = 1;
    return;
  }
  // Files with generated code of an earlier run that now have none
  for (const file of sourceFiles(`${root}src`)) {
    const rel = relPath(file);
    if (byFile.has(rel.toLowerCase()) || byFile.has(rel)) continue;
    const text = readFileSync(file, "utf8");
    if (text.includes(GENERATED_BEGIN)) byFile.set(rel, { constants: [], imports: new Set(), bodies: [] });
  }
  let changed = 0;
  let checks = 0;
  for (const [file, entry] of byFile) {
    const path = `${root}${file}`;
    const original = readFileSync(path, "utf8");
    const { text, map } = stripGenerated(original);
    let out = text;
    // The lines at the start of the bodies, from the last body on so that the offsets stay valid
    const inserts = entry.bodies.filter((b) => b.lines.length).map((b) => ({ ...b, at: map(b.open) + 1 }));
    inserts.sort((a, b) => b.at - a.at);
    for (const b of inserts) {
      const after = out[b.at - 1];
      if (after !== "{" && after !== ";") throw new Error(`${file}: no { or ; at the body of ${b.name}`);
      const lineStart = out.lastIndexOf("\n", b.at - 1) + 1;
      const indent = `${/^\s*/.exec(out.slice(lineStart))[0]}${after === "{" ? "  " : ""}`;
      out = out.slice(0, b.at) + b.lines.map((l) => `\n${indent}${l}${LINE_MARK}`).join("") + out.slice(b.at);
      checks += b.lines.length;
    }
    if (entry.constants.length) {
      const up = file.split("/").length - 2;
      const internal = `${up === 0 ? "./" : "../".repeat(up)}internal/`;
      const fromCheck = ["checkOptions", "nestedOptions", "notOptions", "checkOptionChoice"].filter((i) => entry.imports.has(i));
      const fromArgs = ["isOptionsObject", "optionsIn"].filter((i) => entry.imports.has(i));
      const block = [GENERATED_BEGIN, `import { ${fromCheck.join(", ")} } from "${internal}checkOptions.js";`];
      if (fromArgs.length) block.push(`import { ${fromArgs.join(", ")} } from "${internal}optionalArgs.js";`);
      for (const c of entry.constants) {
        if (c.record) {
          block.push(`const ${c.name}: Readonly<Record<string, readonly string[]>> = {`);
          for (const [k, v] of Object.entries(c.record)) block.push(`  ${k}: [${v.map((x) => JSON.stringify(x)).join(", ")}],`);
          block.push("};");
        } else {
          block.push(...keyConstant(c.name, c.keys));
        }
      }
      block.push(GENERATED_END);
      // After the imports, or (a file without imports) after the comment at the top of the file
      const imports = [...out.matchAll(/^import\b[\s\S]*?;[ \t]*$/gm)];
      const last = imports[imports.length - 1];
      const at = last ? last.index + last[0].length : /^(?:\/\/.*\n)*/.exec(out)[0].length - 1;
      if (at < 0) throw new Error(`${file}: neither imports nor a comment at the top to put the generated block after`);
      out = `${out.slice(0, at)}\n${block.join("\n")}${out.slice(at)}`;
    }
    if (out !== original) {
      changed++;
      if (!dryRun) writeFileSync(path, out);
    }
  }
  process.stderr.write(
    `${dryRun ? "Would write" : "Wrote"} ${checks} checks in ${changed} changed files` +
      (skipped.length ? `; not checked: ${skipped.join("; ")}` : "") +
      "\n",
  );
}

/** The .ts files under a directory */
function sourceFiles(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    // (src/rcode writes R code: its helpers are no functions with checks)
    if (e.isDirectory()) out.push(...(e.name === "rcode" ? [] : sourceFiles(p)));
    else if (e.name.endsWith(".ts") && !e.name.endsWith(".d.ts")) out.push(p);
  }
  return out;
}

const withOptions = table.filter((f) => Object.keys(f.byPosition).length > 0);
for (const f of withOptions) for (const pos of Object.values(f.byPosition)) if (Object.keys(pos.nested).length === 0) delete pos.nested;
const out = {
  generatedBy: "scripts/option-keys.mjs",
  counts: { ...counts, functionsWithOptions: withOptions.length },
  functions: withOptions,
  functionsWithoutOptions: table.filter((f) => Object.keys(f.byPosition).length === 0).map((f) => f.name),
  skippedExports,
};
const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
if (tablePath) writeFileSync(tablePath, json(out));
else if (!write) process.stdout.write(json(out));
if (write) writeChecks(withOptions);
const HANDLED_ELSEWHERE = {
  lmer: ["REML"], lmerPredict: ["allowNewLevels"], optim: ["control.fnscale", "control.maxit", "control.abstol"], coxph: ["control.timefix"],
  uniroot: ["extendInt", "fLower", "fUpper"], grad: ["method"], jacobian: ["method"], hessian: ["method"], cohensD: ["mu", "pooledSd", "paired", "adjust"],
  hedgesG: ["mu", "pooledSd", "paired", "adjust"], tabulate: ["nbins"], fisherTest: ["or", "confLevel"], binomTest: ["p", "confLevel"],
  kwAllPairsConoverTest: ["pAdjustMethod"], glmerAnova: ["refit"], sample: ["replace"], sampleInt: ["replace"], epiSssupb: ["sidedTest", "nfractional"], lmerAnova: ["refit"],
  epiSssupc: ["sidedTest", "nfractional"], timeROC: ["weighting", "cause", "iid", "roc"],
  // (the full tests after the exemptions were narrowed: handled in helpers, with tests of their own)
  wpRmanova: ["alpha"], coords: ["bestWeights", "bestMethod", "bestPolicy"], tost: ["confLevel"], ansariTest: ["confLevel"], corTest: ["confLevel"], icc: ["confLevel"], mantelhaenTest: ["confLevel"],
  propTest: ["confLevel"], wilcoxTest: ["confLevel", "tolRoot", "mu"], lmerContest: ["confint", "joint"], auc: ["focus", "correct"], approx: ["method", "rule"],
  free1way: ["mu", "B"], poissonTest: ["r", "T", "confLevel"], powerPaired2x2: ["sigLevel", "nullOddsRatio", "errbound"], powerTTest: ["tol"], powerPropTest: ["tol"],
  glmnet: ["upperLimits", "lowerLimits"], rocTest: ["alternative", "method", "confLevel", "bootN", "bootStratified"], ICC: ["confLevel"], diagnosticTests: ["confLevel"],
  shirleyWilliamsTest: ["nperm"], ciAuc: ["confLevel", "bootN", "bootStratified", "method"], ciCoords: ["confLevel", "bootN", "bootStratified"], smoothRoc: ["n", "bw", "adjust"],
};
// 1.44.3: the options whose type allows null, by function, under the names checkOptions gives them (a nested key as
// "path.key", with the position's name in front where POSITION_PATHS gives one)
if (write) {
  const reg = {};
  for (const f of withOptions) {
    for (const [p, pos] of Object.entries(f.byPosition)) {
      const named = POSITION_PATHS[f.name]?.[Number(p)];
      const pre = (path) => [named, path].filter(Boolean).join(".");
      const add = (k) => { if (!(reg[f.name] ??= []).includes(k)) reg[f.name].push(k); };
      for (const k of pos.nullable ?? []) add(pre("") ? `${pre("")}.${k}` : k);
      for (const [path, ks] of Object.entries(pos.nestedNullable ?? {})) for (const k of ks) add(`${pre(path)}.${k}`);
    }
  }
  // the numbers that naOptions turns from null into NaN at the start of a function (R's NA propagates there, as
  // dnorm(1, mean = NA) is NA: the user's decision of 2026-12-12, kept on 2026-12-13): not errors either
  for (const file of sourceFiles(`${root}src`)) {
    const text = readFileSync(file, "utf8");
    const starts = [...text.matchAll(/^export function (\w+)/gm)];
    starts.forEach((m, i) => {
      const part = text.slice(m.index, starts[i + 1]?.index ?? text.length);
      const add = (k) => { if (!(reg[m[1]] ??= []).includes(k)) reg[m[1]].push(k); };
      const listed = (text) => text.split(",").map((x) => x.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
      // (only the distributions' and random numbers' parameters, the scope of the decision of 2026-12-12: elsewhere the
      // NaN of naOptions was then taken as the default, which the contract audit's option-null found again)
      if (/\/src\/(distributions|random)\//.test(file)) for (const n of part.matchAll(/naOptions\(\w+, \[([^\]]*)\](?:, \[([^\]]*)\])?\)/g)) for (const k of listed(`${n[1]},${n[2] ?? ""}`)) add(k);
      // and the options whose null the function deals with itself, with R's message or a meaning of its own (1.44.3:
      // the reviews' fixes, lmer's logical null): rejectNullOptions, naNumber(options.x), options.x === null, matchChoice
      // and matchAlternative (which name the option for null)
      for (const n of part.matchAll(/rejectNullOptions\(\w+, \[([^\]]*)\](?:, \[([^\]]*)\])?\)/g)) for (const k of listed(`${n[1]},${n[2] ?? ""}`)) add(k);
      for (const n of part.matchAll(/\b(?:options|opts|o|control)\.(\w+)\s*===?\s*null\b/g)) add(n[1]);

    });
  }
  // the options whose null a helper of the function deals with (found by the full tests of 1.44.3: their own messages,
  // or a meaning of their own such as lmer's logical null for the default, test/lmerReport014.test.ts)
  for (const [fn, keys] of Object.entries({ ...HANDLED_ELSEWHERE, ...JSON.parse(readFileSync(`${root}briefs/debug/null-handled.json`, "utf8")).handled })) for (const k of keys) if (!(reg[fn] ??= []).includes(k)) reg[fn].push(k);
  const body = Object.keys(reg).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(reg[k].sort())},`).join("\n");
  // 1.44.5: the scalar numeric options whose NaN is not an error: the distributions' and random numbers' parameters
  // (naOptions' numbers there: R's NA propagates), the options a function tests for NaN itself (Number.isNaN(options.x):
  // its own message or meaning), and briefs/debug/nan-handled.json (a NaN default or "estimated")
  const nan = {};
  const addNan = (fn, k) => { if (!(nan[fn] ??= []).includes(k)) nan[fn].push(k); };
  for (const file of sourceFiles(`${root}src`)) {
    const text = readFileSync(file, "utf8");
    const starts = [...text.matchAll(/^export function (\w+)/gm)];
    starts.forEach((m, i) => {
      const part = text.slice(m.index, starts[i + 1]?.index ?? text.length);
      const listed = (t) => t.split(",").map((x) => x.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
      if (/\/src\/(distributions|random)\//.test(file)) for (const n of part.matchAll(/naOptions\(\w+, \[([^\]]*)\](?:, \[([^\]]*)\])?\)/g)) for (const k of listed(`${n[1]},${n[2] ?? ""}`)) addNan(m[1], k);
      for (const n of part.matchAll(/\b(?:Number\.)?isNaN\((?:options|opts|o|control)\.(\w+)\)/g)) addNan(m[1], n[1]);
    });
  }
  for (const [fn, keys] of Object.entries(JSON.parse(readFileSync(`${root}briefs/debug/nan-handled.json`, "utf8")).handled)) for (const k of keys) addNan(fn, k);
  const nanBody = Object.keys(nan).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(nan[k].sort())},`).join("\n");
  writeFileSync(`${root}src/internal/nullableOptions.ts`, `// Generated by \`node scripts/option-keys.mjs --write\` from the option types; do not edit.\n// The options whose type allows null (a meaning of its own, such as the quantity to solve for) and the numbers that\n// naOptions turns into NaN (R's NA propagates, as dnorm(1, mean = NA) is NA), by function: a null for any other option\n// is R's NA and an error in checkOptions (1.44.3, the user's decisions of 2026-12-12 and 2026-12-13).\nexport const NULLABLE_OPTIONS: Readonly<Record<string, readonly string[]>> = {\n${body}\n};\n\n// The scalar numeric options whose NaN is not an error (1.44.5): the distributions' and random numbers' parameters\n// (R's NA propagates), the options a function tests for NaN itself, and briefs/debug/nan-handled.json (a NaN default or\n// \"estimated\"). A NaN for any other numeric option is R's NA and an error in checkOptions, as a null one.\nexport const NAN_OPTIONS: Readonly<Record<string, readonly string[]>> = {\n${nanBody}\n};\n`);
}
if (excludedPath) writeFileSync(excludedPath, json(excludedList));
process.stderr.write(`${withOptions.length} functions with options of ${counts.functions}; ${counts.optionParameters} option parameters, ${counts.excludedParameters} excluded\n`);
