// 1.42.2 preliminary survey: an inventory of the handling of missing values (briefs/na-1422.ja.md).
//
//   fnm exec --using=v24.19.0 -- node experiments/na1422-inventory.mjs
//
// writes experiments/na1422-inventory.json and prints the counts per kind and area. For every function of a factor
// spec (briefs/check-1.35.1/factors/*.json) it collects, cheaply and without running the library:
//   - its parameters and the keys of its options objects with their types (the TypeScript 7 compiler API, as
//     scripts/option-keys.mjs), and from them the inputs that can hold a missing value (roles below);
//   - the words about missing values in its doc comment (missing, NaN, NA, na.omit, naRm, naAction, null);
//   - R's outcome on the cases of the 1.35.1 covering arrays with the axis `na` (one NA in one data vector) in
//     test/fixtures/fuzz1351/*.json(.gz): error, a value with NA/NaN in it, or a value without;
//   - the known differences of the fuzz1351 tests whose condition mentions a missing value (KNOWN entries).
// Since the 1.35.1 tests pass, rStats.js's outcome on those cases is R's outcome unless a KNOWN entry says otherwise.
// The kind is assigned by the rules in kindOf below. Written for rStats.js; no R source read.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { API, SignatureKind, SymbolFlags, TypeFlags } from "typescript/unstable/sync";

const root = fileURLToPath(new URL("..", import.meta.url));
const rel = (p) => {
  const path = (p ?? "").replace(/\\/g, "/");
  return path.toLowerCase().startsWith(root.toLowerCase()) ? path.slice(root.length) : path;
};

// ---- 1. the functions of the factor specs ----
const FACT = `${root}briefs/check-1.35.1/factors`;
const fns = new Map();
for (const f of readdirSync(FACT).filter((x) => x.endsWith(".json")).sort()) {
  const area = f.replace(/\.json$/, "");
  for (const [name, e] of Object.entries(JSON.parse(readFileSync(`${FACT}/${f}`, "utf8")).functions)) {
    fns.set(name, { name, area, naAxis: (e.axes ?? []).includes("na"), factorKeys: Object.keys(e.factors ?? {}) });
  }
}

// ---- 2. the signatures ----
const api = new API({ cwd: root });
const project = api.updateSnapshot({ openProjects: [`${root}tsconfig.json`] }).getProjects()[0];
const checker = project.checker;
const members = (t) => (t.isUnionType() ? t.getTypes() : [t]).filter((m) => !(m.flags & (TypeFlags.Undefined | TypeFlags.Null | TypeFlags.Void)));
const short = (s) => (s.length > 140 ? `${s.slice(0, 137)}...` : s);
const isPlainObject = (m) =>
  m.flags & TypeFlags.Object && !checker.isArrayType(m) && !checker.isTupleType(m) && checker.getSignaturesOfType(m, SignatureKind.Call).length === 0;
const sigInfo = new Map();
for (const entryFile of readdirSync(`${root}src/entries`).filter((f) => f.endsWith(".ts"))) {
  const sf = project.program.getSourceFile(`${root}src/entries/${entryFile}`);
  for (const exp of checker.getExportsOfModule(checker.getSymbolAtLocation(sf))) {
    if (!fns.has(exp.name) || sigInfo.has(exp.name)) continue;
    const target = exp.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp;
    const type = checker.getTypeOfSymbol(target);
    const sigs = type ? checker.getSignaturesOfType(type, SignatureKind.Call) : [];
    const params = [];
    for (const sig of sigs) {
      for (const p of sig.getParameters()) {
        const pt = checker.getTypeOfSymbol(p);
        const text = checker.typeToString(pt);
        const keys = {};
        for (const m of members(pt)) {
          if (!isPlainObject(m) || /Result|Fit|Summary|Grid|Model|Table$/.test(checker.typeToString(m))) continue;
          if (checker.getIndexInfosOfType(m).length > 0) continue;
          for (const prop of checker.getPropertiesOfType(m)) keys[prop.name] = short(checker.typeToString(checker.getTypeOfSymbol(prop)));
        }
        params.push({ name: p.name, type: short(text), keys });
      }
    }
    sigInfo.set(exp.name, { file: rel(target.valueDeclaration?.path ?? target.declarations?.[0]?.path), params });
  }
}

// ---- 3. the doc comments ----
const fileText = new Map();
const NA_WORDS = /\b(missing|NaN|NA|na\.omit|na\.rm|naRm|naAction|na\.action|incomplete|complete cases)\b/g;
function docOf(name, file) {
  if (!file) return "";
  if (!fileText.has(file)) fileText.set(file, readFileSync(`${root}${file}`, "utf8"));
  const text = fileText.get(file);
  const m = new RegExp(`\\n(/\\*\\*(?:(?!\\*/)[\\s\\S])*\\*/)\\s*\\n\\s*export (?:async )?(?:function|const) ${name}\\b`).exec(text);
  return m ? m[1] : "";
}

// ---- 4. R's name -> the export ----
const fnMap = JSON.parse(readFileSync(`${root}briefs/check-1.35.1/fn-map.json`, "utf8")).functions;
const rIndex = new Map();
for (const line of readFileSync(`${root}docs/r-functions.md`, "utf8").split("\n")) {
  const m = /^\| `(?:[\w.]+::)?([\w.]+)\(\)` \| `(\w+)` \|/.exec(line);
  if (m) rIndex.set(m[1], [...(rIndex.get(m[1]) ?? []), m[2]]);
}
const toExport = (fn) => fnMap[fn]?.export ?? (rIndex.get(fn)?.length === 1 ? rIndex.get(fn)[0] : fns.has(fn) ? fn : undefined);

// ---- 5. R's outcomes on the `na` cases of the fuzz1351 fixtures ----
const hasNA = (v) => JSON.stringify(v ?? null).match(/"(NA|NaN)"/) !== null;
const rOut = new Map();
const unmapped = new Set();
const FIX = `${root}test/fixtures/fuzz1351`;
for (const f of readdirSync(FIX).filter((x) => /\.json(\.gz)?$/.test(x))) {
  const buf = readFileSync(`${FIX}/${f}`);
  const data = JSON.parse((f.endsWith(".gz") ? gunzipSync(buf) : buf).toString("utf8"));
  for (const exp of Object.values(data.experiments)) {
    for (const c of exp.cases) {
      const na = c.factors?.["@na"] === "yes" || (c.axes ?? []).includes("na");
      if (!na) continue;
      const name = toExport(c.fn);
      if (!name) {
        unmapped.add(c.fn);
        continue;
      }
      const o = rOut.get(name) ?? { cases: 0, error: 0, naValue: 0, value: 0, errors: {} };
      o.cases++;
      if (c.r.error !== undefined) {
        o.error++;
        const msg = String(c.r.error).slice(0, 70);
        o.errors[msg] = (o.errors[msg] ?? 0) + 1;
      } else if (hasNA(c.r.value)) o.naValue++;
      else o.value++;
      rOut.set(name, o);
    }
  }
}

// ---- 6. KNOWN entries of the fuzz1351 tests about missing values ----
const known = new Map();
for (const f of readdirSync(`${root}test`).filter((x) => /^fuzz1351-.*\.ts$/.test(x))) {
  const text = readFileSync(`${root}test/${f}`, "utf8");
  const blocks = text.split(/(?=\{\s*fn:\s*")/);
  for (const b of blocks.slice(1)) {
    const m = /^\{\s*fn:\s*"([^"]+)"/.exec(b);
    const body = b.slice(0, 700);
    if (!/anyNaN|isNaN|@na|NaN\b|"NA"|missing|na\.omit|na\.action/i.test(body)) continue;
    const name = toExport(m[1]) ?? m[1];
    const ds = [...new Set(body.match(/D\d{4}/g) ?? [])];
    const k = known.get(name) ?? { entries: 0, d: [] };
    k.entries++;
    for (const d of ds) if (!k.d.includes(d)) k.d.push(d);
    known.set(name, k);
  }
}

// ---- 7. roles and kinds ----
const ROLE_KEYS = {
  weights: /^(weights|w|wt|wts|priorWeights|caseWeights|sampleWeights)$/,
  offset: /^offset$/,
  subset: /^subset$/,
  groups: /^(g|group|groups|cluster|clusters|id|strata|stratum|block|blocks|subject|subjects|byGroup|by|lot|batch|site|studies|study|slab)$/,
  newdata: /^(newdata|newData|newx|newX|at)$/,
  naRm: /^naRm$/,
  naAction: /^(naAction|naOmit|useNA|na|naString|naStrings|naValues|missing|use)$/,
};
function roles(info) {
  const r = new Set();
  for (const p of info?.params ?? []) {
    const t = p.type;
    if (p.name === "formula" || /\bformula\b/i.test(p.name)) r.add("formula");
    if (/DataFrame|Record<string, readonly \(|Record<string, number\[\]|Record<string, readonly number\[\]/.test(t)) r.add("dataFrame");
    if (/number\[\]\[\]|\(readonly number\[\]\)\[\]|Matrix\b|MatrixInput|Operand|TableInput|Float64Array\[\]|number\[\]\)\[\]/.test(t)) r.add("matrix");
    else if (/number( \| null)?\)?\[\]|Float64Array|ArrayLike<number>|\bSample\b|Iterable<number>/.test(t)) r.add("vector");
    if (/string\[\]|\(string \| number\)\[\]|boolean\[\]/.test(t) && !/^\(?"/.test(t)) r.add("factorVector");
    if (/Result|Fit\b|Model\b|Grid|Curve/.test(t) && !/DataFrame|number\[\]/.test(t)) r.add("fit");
    for (const [k, kt] of Object.entries(p.keys)) {
      for (const [role, re] of Object.entries(ROLE_KEYS)) if (re.test(k)) r.add(role === "naAction" ? `naOption:${k}` : role);
      if (/^data$/.test(k) && /Record|DataFrame/.test(kt)) r.add("dataFrame");
      else if (!ROLE_KEYS.weights.test(k) && !ROLE_KEYS.offset.test(k) && /number( \| null)?\)?\[\]|MatrixInput/.test(kt)) r.add("dataInOptions");
    }
  }
  return [...r].sort();
}
function kindOf(fn, rl, doc, ro) {
  if (fn.area === "distributions" || fn.area === "special") return "elementwise (distributions, special functions)";
  if (fn.area === "io") return "reader (produces missing values)";
  if (rl.some((x) => x.startsWith("naOption:naAction"))) return "naAction option";
  if (rl.includes("naRm")) return "naRm option";
  if (rl.includes("formula") && rl.includes("vector") && fn.area === "tests") return "test with vector and formula forms";
  if (rl.includes("formula") || (rl.includes("dataFrame") && !rl.includes("fit"))) return "model on a data frame (formula), drops rows";
  if (rl.includes("fit") && rl.includes("dataFrame")) return "post-fit with newdata";
  if (rl.includes("fit") && !rl.includes("vector") && !rl.includes("matrix") && !rl.includes("dataFrame")) return rl.includes("newdata") ? "post-fit with newdata" : "post-fit (a fitted object only)";
  if (!rl.includes("vector") && !rl.includes("matrix") && !rl.includes("factorVector") && !rl.includes("dataInOptions")) return "no data input (parameters only)";
  const base = rl.includes("matrix") && !rl.includes("vector") ? "matrix" : "vector";
  if (!ro || ro.cases === 0) return `${base}, no na case`;
  const share = (k) => ro[k] / ro.cases;
  if (share("error") >= 0.5) return `${base}, R errors`;
  if (share("naValue") >= 0.5) return `${base}, propagates NA`;
  return `${base}, drops NA`;
}

const out = [];
for (const fn of fns.values()) {
  const info = sigInfo.get(fn.name);
  const doc = docOf(fn.name, info?.file);
  const words = [...new Set(doc.match(NA_WORDS) ?? [])];
  const rl = roles(info);
  const ro = rOut.get(fn.name);
  out.push({
    name: fn.name,
    area: fn.area,
    file: info?.file,
    naAxis: fn.naAxis,
    roles: rl,
    docWords: words,
    r: ro ? { cases: ro.cases, error: ro.error, naValue: ro.naValue, value: ro.value, topError: Object.entries(ro.errors).sort((a, b) => b[1] - a[1])[0]?.[0] } : undefined,
    known: known.get(fn.name),
    kind: kindOf(fn, rl, doc, ro),
    params: info?.params.map((p) => `${p.name}: ${p.type}`),
  });
}

// ---- 8. counts ----
const byKind = {};
for (const o of out) {
  const k = (byKind[o.kind] ??= { total: 0, areas: {}, naAxis: 0, rCases: 0, knownNa: 0, examples: [] });
  k.total++;
  k.areas[o.area] = (k.areas[o.area] ?? 0) + 1;
  if (o.naAxis) k.naAxis++;
  if (o.r) k.rCases += o.r.cases;
  if (o.known) k.knownNa++;
  if (k.examples.length < 8) k.examples.push(o.name);
}
const roleCounts = {};
for (const o of out) for (const r of o.roles) roleCounts[r] = (roleCounts[r] ?? 0) + 1;
const summary = {
  functions: out.length,
  withNaAxis: out.filter((o) => o.naAxis).length,
  withNaCasesInFixtures: out.filter((o) => o.r).length,
  withKnownNa: out.filter((o) => o.known).length,
  withDocWords: out.filter((o) => o.docWords.length > 0).length,
  noSignature: out.filter((o) => !o.params).map((o) => o.name),
  unmappedRNames: [...unmapped].sort(),
  roleCounts,
  byKind,
};
writeFileSync(`${root}experiments/na1422-inventory.json`, `${JSON.stringify({ generatedBy: "experiments/na1422-inventory.mjs", summary, functions: out }, null, 1)}\n`);
console.log(`functions ${summary.functions}, na axis ${summary.withNaAxis}, na cases ${summary.withNaCasesInFixtures}, KNOWN on NA ${summary.withKnownNa}, doc words ${summary.withDocWords}`);
console.log(`no signature: ${summary.noSignature.length} ${summary.noSignature.slice(0, 10).join(" ")}; unmapped R names: ${summary.unmappedRNames.length} ${summary.unmappedRNames.slice(0, 10).join(" ")}`);
console.log("roles:", JSON.stringify(roleCounts));
for (const [k, v] of Object.entries(byKind).sort((a, b) => b[1].total - a[1].total)) {
  console.log(`${String(v.total).padStart(4)}  ${k}  [na axis ${v.naAxis}, KNOWN ${v.knownNa}]  ${Object.entries(v.areas).map(([a, n]) => `${a} ${n}`).join(", ")}  e.g. ${v.examples.slice(0, 5).join(" ")}`);
}
api.close?.();
