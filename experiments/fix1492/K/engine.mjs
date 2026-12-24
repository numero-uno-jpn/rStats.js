// The comparisons of the four kinds. A case is { id, D, run, scale, shift, ties, weight, miss, perm, names }; see README.md.
export const FACTORS = [10, 1000, 1e6, 0.001, 1e-6], ORIGINS = [2000, 45000, 2.46e6];
const SKIP = /^(dataUsage|usedRows|rows|naAction|naResid|omitted|nMissing|iterations|iter|niter|evaluations|counts|convergenceDetail|call|gradient|maxGradient|condH|condHessian|score|seed|elapsed|messages|inputRowCount|qr|effects|index|formulaInfo|usedRow.*|modelRows|xRef|mvModel|coxZphData|residualInputs|varUnits|numericState|timeRocData|kept|formulaParts)$/;
const isArr = (v) => Array.isArray(v) || (ArrayBuffer.isView(v) && !(v instanceof DataView));
export const clone = (v) => isArr(v) ? (Array.isArray(v) ? v.map(clone) : v.slice()) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, clone(w)])) : v;
const clean = (s) => s.replace(/`/g, "");
const noNum = (s) => s.length > 90 && s.includes("\n") ? "(printed)" : s.replace(/-?\d+(\.\d+)?(e[-+]?\d+)?/gi, "#").replace(/[-+]?(NaN|Infinity)/g, "#").replace(/\s+/g, " ").replace(/([[(]) /g, "$1");

// results of the thunks as plain trees; an error is { error: message }
export function evaluate(m, c, D) {
  const out = {};
  let t;
  try { t = c.run(m, D); } catch (e) { return { "(fit)": { error: String(e?.message ?? e) } }; }
  for (const [k, f] of Object.entries(t)) {
    try { m.setSeed(1); out[k] = plain(typeof f === "function" ? f() : f, 0, new Set()); } catch (e) { out[k] = { error: String(e?.message ?? e) }; }
  }
  return out;
}
function plain(v, depth, seen) {
  if (typeof v === "function" || typeof v === "symbol") return undefined;
  if (v === null || typeof v !== "object") return typeof v === "string" ? clean(v) : typeof v === "bigint" ? Number(v) : v;
  if (depth > 7 || seen.has(v)) return undefined;
  if (v instanceof Map) return plain(Object.fromEntries(v), depth, seen);
  if (v instanceof Set) return plain([...v], depth, seen);
  if (isArr(v)) return v.length > 400 ? Array.from(v.slice ? v.slice(0, 400) : v, (e) => plain(e, depth + 1, seen)) : Array.from(v, (e) => plain(e, depth + 1, seen));
  const o = Object.create(null); seen.add(v);
  for (const k of Object.keys(v)) if (!SKIP.test(k)) { const w = plain(v[k], depth + 1, seen); if (w !== undefined) o[clean(k)] = w; }
  seen.delete(v);
  return o;
}
function leaves(v, path, out, sib) {
  if (out.size > 6000) return out;
  if (Array.isArray(v)) {
    let mx = 0; for (const e of v) if (typeof e === "number" && Number.isFinite(e)) mx = Math.max(mx, Math.abs(e));
    v.forEach((e, i) => leaves(e, `${path}[${i}]`, out, mx));
  } else if (v !== null && typeof v === "object") for (const k of Object.keys(v)) leaves(v[k], `${path}.${k}`, out, 0);
  else out.set(path, [v, sib]);
  return out;
}
const rel = (a, b, sib = 0) => {
  if (Object.is(a, b) || a === b) return 0;
  if (typeof a !== "number" || typeof b !== "number") return a == null && b == null || Number.isNaN(a) && b == null || a == null && Number.isNaN(b) ? 0 : Infinity;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return Number.isNaN(a) && Number.isNaN(b) ? 0 : Infinity;
  const d = Math.abs(a - b); if (d < 1e-10) return 0;
  return d / Math.max(Math.abs(a), Math.abs(b), 1e-3 * sib, 1e-6);
};
const TOL = 1e-5;
// for learning a law: relative, without a floor (a p-value of 1e-16 that becomes 1e-12 is no constant)
const strict = (a, b) => a === b || (typeof a === "number" && typeof b === "number" && (Number.isNaN(a) && Number.isNaN(b) || Math.abs(a - b) <= 1e-5 * Math.max(Math.abs(a), Math.abs(b))));

// ---- D: slots
// (a name "vi^2" goes with the square of the factor)
export function mapSlot(D, spec, f0) {
  const power = Object.fromEntries(spec.map((n) => { const [a, p] = n.split("^"); return [a, Number(p ?? 1)]; })), names = Object.keys(power); let pw = 1; const f = (v) => f0(v, pw); // D.d.<name>, D.nd.<name>, D.<name>: every number
  const g = (v) => isArr(v) ? Array.from(v, g) : typeof v === "number" ? f(v) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, g(w)])) : v;
  const out = {};
  for (const [k, v] of Object.entries(D)) pw = power[k] ?? 1, out[k] = names.includes(k) ? g(v) : v && typeof v === "object" && !isArr(v) ? Object.fromEntries(Object.entries(v).map(([q, w]) => { pw = power[q] ?? 1; return [q, names.includes(q) ? g(w) : w]; })) : v;
  return out;
}
const slots = (c, what) => { const v = c[what]; return v === undefined ? {} : Array.isArray(v) ? Object.fromEntries(v.map((n) => [n, [n]])) : Object.fromEntries(Object.entries(v).filter(([, w]) => w)); };
const errOf = (r) => r && typeof r === "object" && Object.keys(r).length === 1 && "error" in r ? r.error : undefined;

function lawScale(r, tries) { // tries: [f, leaves]; the law of each leaf: {k} or {b}
  const law = new Map();
  for (const [p, [v, sib]] of r) {
    const t = tries.map(([f, l]) => [f, l.get(p)?.[0]]);
    if (typeof v !== "number") { law.set(p, t.every(([, w]) => typeof v === "string" ? typeof w === "string" && noNum(w) === noNum(v) : w === v || v == null && w == null) ? { same: true } : null); continue; }
    if (!Number.isFinite(v)) { law.set(p, t.every(([, w]) => Object.is(w, v)) ? { k: 0 } : null); continue; }
    let got = null;
    if (t.every(([, w]) => strict(v, w))) got = { k: 0, e: Math.max(...t.map(([, w]) => rel(v, w, sib))) };
    else if (typeof t[0][1] === "number" && t[0][1] !== 0 && v !== 0) {
      const k = Math.round(2 * Math.log(Math.abs(t[0][1] / v)) / Math.log(t[0][0])) / 2;
      const e = Math.max(...t.map(([f, w]) => rel(v, w / f ** k, sib)));
      if (k !== 0 && Math.abs(k) <= 6 && e < 1e-4 && t.every(([f, w]) => strict(v, w / f ** k))) got = { k, e };
      else { const b = (t[0][1] - v) / Math.log(t[0][0]); const e2 = Math.max(...t.map(([f, w]) => rel(v, w - b * Math.log(f), sib))); if (e2 < 1e-5) got = { b, e: e2 }; }
    }
    law.set(p, got);
  }
  return law;
}
function checkScale(r, law, got, f, tol) {
  const bad = []; let n = 0;
  for (const [p, [v, sib]] of r) {
    const l = law.get(p); if (!l) continue; n++;
    const g = got.get(p)?.[0];
    if (l.same) { if (typeof v === "string" ? typeof g !== "string" || noNum(g) !== noNum(v) : g !== v && !(v == null && g == null)) bad.push({ path: p, expected: v, got: g, rel: Infinity }); continue; }
    if (typeof v !== "number" || typeof g !== "number") { if (rel(v, g) > 0) bad.push({ path: p, expected: v, got: g, rel: Infinity }); continue; }
    const back = l.b !== undefined ? g - l.b * Math.log(f) : g / f ** l.k, e = rel(v, back, sib);
    if (e > Math.max(tol, 100 * (l.e ?? 0))) bad.push({ path: p, expected: v, got: back, rel: e });
  }
  return { bad, n };
}
function lawShift(r, tries) { // [s, leaves] at 3 shifts: constant, linear, or its square quadratic
  const law = new Map();
  for (const [p, [v, sib]] of r) {
    const w = tries.map(([, l]) => l.get(p)?.[0]);
    if (typeof v !== "number") { law.set(p, w.every((e) => typeof v === "string" ? typeof e === "string" && noNum(e) === noNum(v) : e === v || v == null && e == null) ? { same: true } : null); continue; }
    if (!Number.isFinite(v)) { law.set(p, w.every((e) => Object.is(e, v)) ? { c: true } : null); continue; }
    if (v === 0 && /p\.?val|\bp\b/i.test(p)) { law.set(p, null); continue; }
    if (w.every((e) => strict(v, e))) { law.set(p, { c: true, e: Math.max(...w.map((e) => rel(v, e, sib))) }); continue; }
    if (w.some((e) => typeof e !== "number" || !Number.isFinite(e))) { law.set(p, null); continue; }
    if (Math.abs(v) < 1e-4 || [v, ...w].every((e) => e >= 0 && e <= 1)) { law.set(p, null); continue; } // p-values and rounding errors
    const [s1, s2, s3] = tries.map(([s]) => s), a = (w[1] - v) / s2;
    if (rel(v + a * s1, w[0], sib) < 1e-7 && rel(v + a * s3, w[2], sib) < 1e-7) { law.set(p, { a }); continue; }
    const q = (y0, y) => { const A = ((y[1] - y0) / s2 - (y[0] - y0) / s1) / (s2 - s1), B = (y[0] - y0) / s1 - A * s1; return [A, B]; };
    const [A, B] = q(v, w); if (rel(v + B * s3 + A * s3 * s3, w[2], sib) < 1e-7) { law.set(p, { A, B }); continue; }
    if (v > 0 && w.every((e) => e > 0)) { const [C, E] = q(v * v, w.map((e) => e * e)); if (rel(v * v + E * s3 + C * s3 * s3, w[2] ** 2, sib) < 1e-7) { law.set(p, { C, E }); continue; } }
    law.set(p, null);
  }
  return law;
}
function checkShift(r, law, got, s) {
  const bad = []; let n = 0;
  for (const [p, [v, sib]] of r) {
    const l = law.get(p); if (!l) continue; n++;
    const g = got.get(p)?.[0];
    if (l.same) { if (typeof v === "string" ? typeof g !== "string" || noNum(g) !== noNum(v) : g !== v && !(v == null && g == null)) bad.push({ path: p, expected: v, got: g, rel: Infinity }); continue; }
    const want = l.c ? v : l.a !== undefined ? v + l.a * s : l.A !== undefined ? v + l.B * s + l.A * s * s : Math.sqrt(Math.max(0, v * v + l.E * s + l.C * s * s));
    const e = rel(want, g, l.c ? sib : 0); if (e > (l.c ? Math.max(TOL, 100 * (l.e ?? 0)) : 3e-3)) bad.push({ path: p, expected: want, got: g, rel: e });
  }
  return { bad, n };
}
// ---- C: trees with rows
function rowDiff(a, b, ctx, path, bad, sib = 0) {
  if (bad.length > 200) return;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (ctx.at !== undefined && a.length === ctx.n && b.length === ctx.n + 1) b = b.filter((_, i) => i !== ctx.at);
    if (a.length !== b.length) { bad.push({ path, expected: `length ${a.length}`, got: `length ${b.length}`, rel: Infinity }); return; }
    if (ctx.perm && a.length === ctx.n) { // direct, or in the order of the rows, or as a set
      const tries = [b, a.map((_, i) => b[ctx.inv[i]])]; let best;
      for (const t of tries) { const l = []; diffArr(a, t, { ...ctx, perm: false }, path, l); if (!l.length) return; if (!best || l.length < best.length) best = l; }
      if (a.every((e) => typeof e === "number")) { const s = (v) => [...v].sort((p, q) => p - q), l = []; diffArr(s(a), s(b), {}, path, l); if (!l.length) return; }
      bad.push(...best); return;
    }
    diffArr(a, b, ctx, path, bad); return;
  }
  if (a !== null && typeof a === "object" && b !== null && typeof b === "object") {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (!(k in a) || !(k in b)) { if ((a[k] ?? b[k]) != null) bad.push({ path: `${path}.${k}`, expected: k in a ? "present" : "absent", got: k in b ? "present" : "absent", rel: Infinity }); }
      else rowDiff(a[k], b[k], ctx, `${path}.${k}`, bad);
    }
    return;
  }
  if (typeof a === "string" && typeof b === "string" ? (ctx.names ? a.replace(/[\s-]+/g, " ") !== b.replace(/[\s-]+/g, " ") : noNum(a) !== noNum(b)) : typeof a === "number" && typeof b === "number" ? rel(a, b, sib) > TOL : rel(a, b) > 0) bad.push({ path, expected: a, got: b, rel: rel(a, b, sib) });
}
function diffArr(a, b, ctx, path, bad) {
  let mx = 0; for (const e of a) if (typeof e === "number" && Number.isFinite(e)) mx = Math.max(mx, Math.abs(e));
  a.forEach((e, i) => rowDiff(e, b[i], ctx, `${path}[${i}]`, bad, mx));
}
const insertRow = (d, n, at, from, set) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, isArr(v) && v.length === n ? (() => { const a = Array.from(v); a.splice(at, 0, k in set ? set[k](a) : clone(a[from])); return a; })() : v]));
const spread = (a) => { const u = a.filter((e) => typeof e === "number" && Number.isFinite(e)); return [Math.min(...u), Math.max(...u)]; };

// ---- D: names. The tokens of the columns are Zq?, of the levels Vq?
export const NAME_SETS = {
  "level2-clash": { cols: { Zqg: "G", Zqx: "G2", Zqz: "G3" }, levels: ["1", "2", "3", "4"] },
  "level2-clash-h": { cols: { Zqh: "H", Zqx: "H2" }, levels: ["1", "2", "3", "4"] },
  "internal-1": { cols: { Zqx: "se", Zqz: "df", Zqg: "p", Zqw: "weights", Zqy: "n", Zqh: "fit", Zqs: "id" } },
  "internal-2": { cols: { Zqx: "fit", Zqz: "estimate", Zqg: "contrast", Zqy: "value", Zqh: "group", Zqs: "level", Zqw: "wt" } },
  "internal-3": { cols: { Zqx: "values", Zqz: "levels", Zqg: "names", Zqy: "x", Zqh: "y", Zqs: "rows", Zqw: "w" } },
  "internal-4": { cols: { Zqx: "offset", Zqz: "scale", Zqg: "strata", Zqy: "response", Zqh: "cluster", Zqs: "subject", Zqw: "weight" } },
  "internal-5": { cols: { Zqx: "length", Zqz: "name", Zqg: "term", Zqy: "data", Zqh: "type", Zqs: "group", Zqw: "count" } },
  "internal-6": { cols: { Zqx: "time", Zqz: "status", Zqg: "treat", Zqy: "sd", Zqh: "mean", Zqs: "study", Zqw: "prob" } },
  "R-functions": { cols: { Zqx: "log", Zqz: "I", Zqg: "factor", Zqy: "exp", Zqh: "T", Zqs: "c", Zqw: "F" } },
  "prefix": { cols: { Zqx: "a", Zqz: "ab", Zqg: "abc", Zqy: "abcd", Zqh: "aa", Zqs: "aab", Zqw: "b" } },
  "spaces": { cols: { Zqx: "body weight", Zqz: "z (cm)", Zqg: "group no", Zqy: "blood pressure", Zqh: "h-1", Zqs: "sub ject", Zqw: "w t" }, tick: true },
  "colon-names": { cols: { Zqx: "x:1", Zqz: "z:a", Zqg: "g:h", Zqy: "y:1" }, tick: true },
  "japanese": { cols: { Zqx: "体重", Zqz: "身長", Zqg: "群", Zqy: "血圧", Zqh: "性別", Zqs: "患者", Zqw: "重み" } },
  "dots": { cols: { Zqx: "x.1", Zqz: "z_2", Zqg: ".g", Zqy: "y.y.", Zqh: "h.", Zqs: "s.1", Zqw: "w.w" } },
  "levels-colon": { levels: ["10:00", "11:00", "12:00", "13:00"] },
  "levels-space": { levels: ["a b", "a c", "b c", "c d"] },
  "levels-sign": { levels: ["a - b", "a/b", "b,c", "c (d)"] },
  "levels-number": { levels: ["1", "2", "3", "4"] },
  "levels-decimal": { levels: ["0.1", "0.2", "0.3", "0.4"] },
  "levels-words": { levels: ["NaN", "null", "true", "undefined"] },
  "levels-dots": { levels: ["a.b", "a.c", "b.", "c_"] },
  "levels-prefix": { levels: ["a", "aa", "aaa", "aab"] },
};
const TOKEN = /Zq[a-z]|Vq[a-d]/g;
export function renamer(set, used) {
  const map = { ...(set.cols ?? {}) }; (set.levels ?? []).forEach((l, i) => { map[`Vq${"abcd"[i]}`] = l; });
  const raw = (s) => s.replace(TOKEN, (t) => map[t] ?? t);
  const formula = (s) => s.replace(TOKEN, (t, i) => { const v = map[t]; if (v === undefined) return t; if (t[0] === "V") return v; return set.tick && !/^[\w.]+$/.test(v) ? `\`${v}\`` : v; });
  return { raw, formula, map };
}
export function renamed(m, R) { // the library with every string of the arguments renamed; results pass as they are
  const results = new WeakSet();
  const isFormula = (s) => /~/.test(s) || /Surv\(|\|/.test(s) || /^[A-Za-z]+\(.*Zq/.test(s) || /Zq[a-z]\s*[*:+]/.test(s);
  const conv = (v) => typeof v === "string" ? (isFormula(v) ? R.formula(v) : R.raw(v)) : typeof v === "function" || v === null || typeof v !== "object" || results.has(v) || (ArrayBuffer.isView(v)) ? v
    : Array.isArray(v) ? v.map(conv) : Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null ? Object.fromEntries(Object.entries(v).map(([k, w]) => [isFormula(k) ? R.formula(k) : R.raw(k), conv(w)])) : v;
  const mark = (v) => { if (v !== null && typeof v === "object") results.add(v); return v; };
  const seen = new WeakMap(), once = (a) => { if (a === null || typeof a !== "object") return conv(a); if (!seen.has(a)) seen.set(a, conv(a)); return seen.get(a); }; // one object stays one object
  return new Proxy(m, { get: (t, k) => typeof t[k] !== "function" ? t[k] : (...a) => mark(t[k](...a.map(once))) });
}
function renameTree(v, raw, lost, path = "") {
  if (typeof v === "string") return clean(raw(v));
  if (Array.isArray(v)) return v.map((e, i) => renameTree(e, raw, lost, `${path}[${i}]`));
  if (v !== null && typeof v === "object") { const o = Object.create(null); for (const k of Object.keys(v)) { const q = clean(raw(k)); if (q in o) lost.push(`${path}.${q}`); o[q] = renameTree(v[k], raw, lost, `${path}.${q}`); } return o; }
  return v;
}

// ---- all variants of a case: { kind, name, run() -> [{fn, ...finding}] , checked: Map fn -> leaves }
export function variants(m, c) {
  const list = [], memo = {}, cached = (k, f) => memo[k] ??= f();
  const base = () => cached("base", () => evaluate(m, c, clone(c.D)));
  const L = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, leaves(v, "", new Map(), 0)]));
  const only = (o) => c.only === undefined || c.only.includes(o);
  const compare = (b, g, f, skip) => { // per thunk
    const out = [], checked = {};
    for (const fn of Object.keys(b)) {
      if (errOf(b[fn]) !== undefined) continue;
      const e = g["(fit)"] ? errOf(g["(fit)"]) : errOf(g[fn]);
      if (e !== undefined && /unexpected '`'/.test(e)) continue; // names in backticks are no part of the formula language
      if (e !== undefined) { out.push({ fn, path: "error", expected: "a result", got: e, rel: Infinity, n: 1 }); checked[fn] = 1; continue; }
      if (skip?.test(fn)) continue;
      const { bad, n } = f(fn); checked[fn] = n;
      if (bad.length) { bad.sort((p, q) => (q.rel === Infinity ? 1e9 : q.rel) - (p.rel === Infinity ? 1e9 : p.rel)); const s = bad.find((x) => x.rel !== Infinity) ?? bad[0]; out.push({ fn, ...bad[0], n: bad.length, of: n, paths: [...new Set(bad.slice(0, 40).map((x) => x.path.replace(/\[\d+\]/g, "[]")))].slice(0, 6), ...(s !== bad[0] ? { also: s } : {}) }); }
    }
    return { out, checked };
  };
  if (only("A")) for (const [slot, names] of Object.entries(slots(c, "scale"))) {
    const at = (f) => cached(`s${slot}${f}`, () => evaluate(m, c, mapSlot(clone(c.D), names, (v, p) => v * f ** p)));
    const laws = () => cached(`law${slot}`, () => { const b = L(base()), t2 = L(at(2)), t3 = L(at(3)); return Object.fromEntries(Object.keys(b).map((k) => [k, lawScale(b[k], [[2, t2[k] ?? new Map()], [3, t3[k] ?? new Map()]])])); });
    for (const f of c.factors ?? FACTORS) list.push({ kind: "A", name: `${slot}*${f}`, go: () => { const b = L(base()), g = at(f), G = L(g); return compare(base(), g, (fn) => checkScale(b[fn], laws()[fn], G[fn] ?? new Map(), f, c.tol ?? TOL)); } });
    if (Object.keys(slots(c, "ties")).includes(slot)) {
      for (const f of [0.1, 0.01]) list.push({ kind: "B", name: `${slot}/${Math.round(1 / f)}`, go: () => { const b = L(base()), g = cached(`t${slot}${f}`, () => evaluate(m, c, mapSlot(clone(c.D), names, (v, p) => v / Math.round(1 / f) ** p))), G = L(g); return compare(base(), g, (fn) => checkScale(b[fn], laws()[fn], G[fn] ?? new Map(), f, 1e-8)); } });
    }
  }
  if (only("A")) for (const [slot, names] of Object.entries(slots(c, "shift"))) {
    const at = (s) => cached(`o${slot}${s}`, () => evaluate(m, c, mapSlot(clone(c.D), names, (v) => v + s)));
    const laws = () => cached(`slaw${slot}`, () => { const b = L(base()), t = [4, 8, 16].map((s) => [s, L(at(s))]); return Object.fromEntries(Object.keys(b).map((k) => [k, lawShift(b[k], t.map(([s, l]) => [s, l[k] ?? new Map()]))])); });
    for (const s of c.origins ?? ORIGINS) list.push({ kind: "A", name: `${slot}+${s}`, go: () => { const b = L(base()), g = at(s), G = L(g); return compare(base(), g, (fn) => checkShift(b[fn], laws()[fn], G[fn] ?? new Map(), s)); } });
    if (Object.keys(slots(c, "ties")).includes(slot)) list.push({ kind: "B", name: `(${slot}+370)/10`, go: () => { // invariant to both; what goes with the unit alone (a bound, a standard deviation) is divided too
      const unit = slots(c, "scale")[slot] ?? names, both = (f) => mapSlot(mapSlot(clone(c.D), names, (v) => v + 370), unit, (v, p) => f(v, p));
      const sc = L(base()), sl = laws(), g = evaluate(m, c, both((v, p) => v / 10 ** p)), G = L(g), h = L(evaluate(m, c, both((v, p) => v * 2 ** p)));
      return compare(base(), g, (fn) => { const bad = []; let n = 0; for (const [p, [v, sib]] of sc[fn]) { const l = sl[fn].get(p); if (!l || !(l.c || l.same) || typeof v !== "number") continue; const w = h[fn]?.get(p)?.[0]; if (rel(v, w, sib) > 1e-8) continue; n++; const x = G[fn]?.get(p)?.[0], e = rel(v, x, sib); if (e > 1e-7) bad.push({ path: p, expected: v, got: x, rel: e }); } return { bad, n }; });
    } });
  }
  const d = c.D.d, n = d ? Math.max(...Object.values(d).filter(isArr).map((v) => v.length)) : 0;
  const cols = d ? Object.keys(d).filter((k) => isArr(d[k]) && d[k].length === n) : [];
  const rowRun = (D2, ctx) => { const g = evaluate(m, c, D2), b = base(); return compare(b, g, (fn) => { const bad = []; rowDiff(b[fn], g[fn], ctx, "", bad); return { bad, n: leaves(b[fn], "", new Map(), 0).size }; }, ctx.perm ? /^simulate|^cum|^unique|^qqPlot|\/boot/ : undefined); };
  if (c.nulls) for (const [vn, val] of [["null", null], ['""', ""]]) list.push({ kind: "C", name: `NaN written as ${vn}`, go: () => { const g = (v) => Number.isNaN(v) ? val : Array.isArray(v) ? v.map(g) : v; return rowRun({ ...clone(c.D), d: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, g(v)])) }, { n }); } });
  if (only("C")) {
    if (c.miss) for (const col of c.miss === true ? cols : c.miss) {
      const num = d[col].some((v) => typeof v === "number");
      for (const [vn, val] of Object.entries(num ? { NaN: NaN, null: null, '""': "" } : { null: null })) for (const at of [2, n]) if (!(c.few && (at === n || val === null && num)) && (at === 2 || vn === "NaN" || !num)) list.push({ kind: "C", name: `${col} ${vn} row ${at === n ? "last" : at}`, go: () => {
        const far = Object.fromEntries(cols.filter((k) => k !== col && (c.wild ?? []).includes(k)).map((k) => [k, (a) => { const [lo, hi] = spread(a); return hi + 0.5 * (hi - lo); }]));
        return rowRun({ ...clone(c.D), d: insertRow(d, n, at, 5, { ...far, [col]: () => val }) }, { n, at }); } });
    }
    if (c.weight) for (const at of [2, n]) for (const wild of [false, true]) list.push({ kind: "C", name: `${c.weight}=0 row ${at === n ? "last" : at}${wild ? " wild" : ""}`, go: () => {
      const far = wild ? Object.fromEntries((c.wild ?? []).map((k) => [k, (a) => { const [lo, hi] = spread(a); return hi + 0.5 * (hi - lo); }])) : {};
      return rowRun({ ...clone(c.D), d: insertRow(d, n, at, 5, { ...far, [c.weight]: () => 0 }) }, { n, at }); } });
    if (c.perm) for (const step of c.few ? [1] : [7, 1]) list.push({ kind: "C", name: step === 1 ? "rows reversed" : "rows permuted", go: () => {
      let s = step; const gcd = (a, b) => b ? gcd(b, a % b) : a; while (gcd(s, n) !== 1) s++;
      const p = Array.from({ length: n }, (_, i) => step === 1 ? n - 1 - i : (3 + i * s) % n), inv = []; p.forEach((v, i) => { inv[v] = i; });
      return rowRun({ ...clone(c.D), d: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, isArr(v) && v.length === n ? p.map((i) => clone(v[i])) : v])) }, { n, perm: true, inv }); } });
  }
  if (only("D") && c.names) for (const [name, set] of Object.entries(NAME_SETS)) {
    if (Array.isArray(c.names) && !c.names.includes(name)) continue;
    const text = JSON.stringify(Object.keys(d ?? {})) + JSON.stringify(c.D) + String(c.run);
    const has = Object.keys(set.cols ?? {}).some((k) => new RegExp(`${k}\\b`).test(text)) || (set.levels && /"Vq[a-d]"/.test(text)); if (!has) continue;
    if (set.cols && set.levels && !/"Vq[a-d]"/.test(text)) continue;
    list.push({ kind: "D", name, go: () => {
      const R = renamer(set), b0 = base(), lost = {}, b = {}; for (const k of Object.keys(b0)) { lost[k] = []; b[k] = errOf(b0[k]) !== undefined ? b0[k] : renameTree(b0[k], R.raw, lost[k]); }
      const g = evaluate(renamed(m, R), c, clone(c.D));
      return compare(b, g, (fn) => { const bad = lost[fn].map((p) => ({ path: p, expected: "two entries", got: "one name", rel: Infinity })); rowDiff(b[fn], g[fn], { names: true }, "", bad); return { bad, n: leaves(b[fn], "", new Map(), 0).size }; });
    } });
  }
  return { list, base };
}
