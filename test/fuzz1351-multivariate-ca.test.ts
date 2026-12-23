// ca, caSummary, caCoord and mjca of /multivariate (the ca package) on covering arrays of their options and the input
// axes (1.35.1 P2g, briefs/check-1.35.1.ja.md; experiments/fuzz1351-multivariate-ca.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-multivariate-ca.json). The comparison is normwise (FuzzCall.normTol: each field
// within 1e-10 of its largest absolute value). The coordinates are unique up to the sign of each dimension: R's
// columns are turned to agree with rStats.js's (one sign per dimension for the rows and the columns together) before
// the comparison.
import { describe, expect, it } from "vitest";
import { ca, caCoord, caSummary, mjca, type CaFit, type CaInputTable } from "../src/entries/multivariate.js";
import { camelOptions, checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-multivariate-ca";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;
const TOL = 1e-10;

const labels = (v: unknown): string[] => [v].flat().map(String);
const tableOf = (i: In): CaInputTable => ({ rows: labels(i.rnames), cols: labels(i.cnames), values: rows(i.x, nums(i.nrow)[0]!) });
const flat = (m: { values: (number | string)[][] }): number[] => m.values.flat().map(Number);
const ncolOf = (m: { values: unknown[][] }): number => m.values[0]?.length ?? 0;
/** The fields of a fit (R's names) */
function caFields(f: CaFit): Fields {
  return {
    sv: f.sv, nd: f.nd === "NA" ? NaN : f.nd, rowmass: f.rowmass, rowdist: f.rowdist, rowinertia: f.rowinertia, rowcoord: flat(f.rowcoord),
    rowcoordNcol: ncolOf(f.rowcoord), rowsup: f.rowsup, colmass: f.colmass, coldist: f.coldist,
    colinertia: f.colinertia, colcoord: flat(f.colcoord), colcoordNcol: ncolOf(f.colcoord), colsup: f.colsup,
    warnings: f.warnings,
  };
}
const cell = (v: unknown): number => (String(v).trim() === "NA" ? NaN : Number(String(v).trim()));

const CALLS: Record<string, FuzzCall> = {
  ca: { call: (i, o) => caFields(ca(tableOf(i), o as Opts)), normTol: TOL },
  "summary.ca": {
    call: (i) => {
      const s = caSummary(ca(tableOf(i)));
      const out: Fields = { scree: s.scree.values.flat(), warnings: s.warnings };
      for (const [side, t] of [["rows", s.rows], ["columns", s.columns]] as const) {
        const v = t.values as unknown as string[][];
        out[`${side}.name`] = v.map((r) => r[0]!);
        out[side] = v.flatMap((r) => r.slice(1).map(cell));
        out[`${side}.cols`] = t.cols;
      }
      return out;
    },
    normTol: TOL,
  },
  cacoord: {
    call: (i, o) => {
      const v = caCoord(ca(tableOf(i)), { ...(o as Opts), ...(raw.type === undefined ? {} : { type: raw.type }) });
      if ("columns" in v) {
        return { rows: flat(v.rows), rowsNcol: ncolOf(v.rows), columns: flat(v.columns), columnsNcol: ncolOf(v.columns), rowsr: v.rows.rows, colsr: v.columns.rows, warnings: [] };
      }
      return { m: flat(v), mNcol: ncolOf(v), mr: v.rows, warnings: [] };
    },
    normTol: TOL,
  },
  mjca: {
    call: (i) => {
      const d = i.data as Record<string, unknown>;
      const cols = Object.keys(d);
      const n = labels(d[cols[0]!]).length;
      const values = Array.from({ length: n }, (_, r) => cols.map((c) => { const v = [d[c]].flat()[r]; return v === "NA" || v === null ? null : String(v); }));
      const o = camelOptions(raw) as Opts;
      if (raw.lambda !== undefined) o.lambda = raw.lambda;
      if (raw.ps !== undefined) o.ps = raw.ps;
      const f = mjca({ rows: null, cols, values }, o);
      const m = (x: { values: (number | string)[][] } | "NA" | undefined): number[] | undefined => (x === undefined || x === "NA" ? undefined : flat(x));
      const out: Fields = {
        sv: f.sv, lambda: f.lambda, "inertia.e": f.inertiaE, "inertia.t": f.inertiaT, "inertia.et": f.inertiaEt === "NA" ? NaN : f.inertiaEt,
        levelnames: f.levelnames, "levels.n": f.levelsN.values, nd: f.nd, "nd.max": f.ndMax, colmass: f.colmass, coldist: f.coldist,
        colinertia: f.colinertia, colcoord: m(f.colcoord), colcoordNcol: ncolOf(f.colcoord), colpcoord: m(f.colpcoord), colpcoordNcol: ncolOf(f.colpcoord),
        colctr: m(f.colctr), colctrNcol: ncolOf(f.colctr), colcor: m(f.colcor), colcorNcol: ncolOf(f.colcor),
        colsup: f.colsup === "NA" ? NaN : f.colsup, subsetcol: f.subsetcol === "NA" ? NaN : f.subsetcol, warnings: f.warnings,
      };
      if (f.rowmass !== undefined) {
        // (rowdist and rowinertia are not compared, 1.49.2: R's ca leaves the masses of the categories out of the chi-square
        // distance; checked against the definition in test/fix1492-mv-review.test.ts)
        Object.assign(out, { rowmass: f.rowmass, rowcoord: m(f.rowcoord), rowcoordNcol: f.rowcoord ? ncolOf(f.rowcoord) : 0, rowpcoord: m(f.rowpcoord), rowpcoordNcol: f.rowpcoord ? ncolOf(f.rowpcoord) : 0 });
      }
      if (f.indmat !== undefined && f.indmat !== "NA") Object.assign(out, { indmat: flat(f.indmat), indmatNcol: ncolOf(f.indmat) });
      return out;
    },
    options: { skip: ["rowdist", "rowinertia"] },
    normTol: TOL,
  },
};

// the raw options of the case being compared (camelOptions has turned its strings into numbers)
let raw: FuzzCase["opts"] = {};

/** R's matrices { values, ncol } as the flat values and <field>Ncol */
function flatten(v: Fields): Fields {
  const out: Fields = {};
  for (const [k, x] of Object.entries(v)) {
    if (typeof x === "object" && x !== null && !Array.isArray(x) && "values" in x) {
      out[k] = (x as { values: unknown }).values;
      out[`${k}Ncol`] = (x as unknown as { ncol: unknown }).ncol;
    } else out[k] = x;
  }
  return out;
}
const asRows = (v: unknown, ncol: number): number[][] => (ncol > 0 ? rows(v, nums(v).length / ncol) : []);
/** The sign of each column that turns R's matrix to agree with rStats.js's (0 where a column's product is 0) */
function signs(r: unknown, j: unknown, ncol: number): number[] {
  const a = asRows(r, ncol), b = asRows(j, ncol);
  if (a.length !== b.length || a.length === 0) return new Array<number>(ncol).fill(0);
  return Array.from({ length: ncol }, (_, q) => Math.sign(a.reduce((t, row, i) => t + row[q]! * b[i]![q]!, 0)));
}
const turn = (v: unknown, ncol: number, s: number[]): string[] => asRows(v, ncol).flatMap((row) => row.map((x, q) => String(x * (s[q] || 1))));
/** Turns R's coordinate fields by one sign per dimension (from the first field whose product is not 0) */
function orient(r: Fields, j: Fields | undefined, fields: string[]): void {
  if (j === undefined) return;
  const present = fields.filter((f) => r[f] !== undefined && j[f] !== undefined && nums(r[`${f}Ncol`])[0] === nums(j[`${f}Ncol`])[0]);
  if (present.length === 0) return;
  const k = nums(r[`${present[0]}Ncol`])[0]!;
  const s = new Array<number>(k).fill(0);
  for (const f of present) signs(r[f], j[f], k).forEach((x, q) => { if (s[q] === 0) s[q] = x; });
  for (const f of present) r[f] = turn(r[f], k, s);
}
/**
 * summary.ca's tables: each dimension's coordinate column (" k=1", " k=2", ...) of R's rows and columns turned by the
 * sign that makes R's rows agree with rStats.js's (the columns' where the rows' product is 0)
 */
function orientSummary(r: Fields, j: Fields): void {
  const cols = labels(r["rows.cols"]);
  const width = cols.length - 1;
  if (width <= 0 || labels(j["rows.cols"]).length !== cols.length) return;
  const coord = cols.slice(1).map((name, q) => (/k=\d/.test(name) ? q : -1)).filter((q) => q >= 0);
  const sideSign = (side: string, q: number): number => {
    const a = asRows(r[side], width), b = asRows(j[side], width);
    if (a.length !== b.length) return 0;
    return Math.sign(a.reduce((t, row, i) => t + row[q]! * b[i]![q]!, 0));
  };
  for (const q of coord) {
    const s = sideSign("rows", q) || sideSign("columns", q) || 1;
    for (const side of ["rows", "columns"]) r[side] = asRows(r[side], width).flatMap((row) => row.map((x, k) => String(k === q ? x * s : x)));
  }
}
/** rStats.js's fields of a case (undefined when it throws) */
function js(c: FuzzCase): Fields | undefined {
  raw = c.opts;
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts)) as Fields;
  } catch {
    return undefined;
  }
}
function thrownBy(c: FuzzCase): string {
  raw = c.opts;
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
function prepare(c: FuzzCase): FuzzCase["r"] {
  raw = c.opts;
  if (c.r.value === undefined) return c.r;
  const v = flatten(c.r.value as Fields);
  const j = js(c);
  if (c.fn === "ca") orient(v, j, ["rowcoord", "colcoord"]);
  if (c.fn === "cacoord") {
    orient(v, j, ["rows", "columns"]);
    orient(v, j, ["m"]);
  }
  if (c.fn === "mjca") orient(v, j, ["colcoord", "colpcoord", "rowcoord", "rowpcoord"]);
  if (c.fn === "summary.ca" && j !== undefined) orientSummary(v, j);
  raw = c.opts;
  return { ...c.r, value: v };
}
for (const fn of Object.keys(CALLS)) {
  CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => prepare(c) };
}

const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;

const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
const given = (c: FuzzCase, k: string): boolean => c.opts[k] !== undefined;
/**
 * Whether rStats.js agrees with R's record (as compared) within the perturbation bound of each field: the coordinates of
 * dimension q to eps sv_1 / gap_q (gap_q the distance of sv_q to the other singular values and to 0), the other
 * numbers to 10 eps relative to their field's largest value, and every field at least to TOL; eps is the relative
 * accuracy of the standardised residuals (1e-8 for counts on an offset of 1e8, whose departures from independence
 * are 1e-8 of the counts; 1e-14 otherwise). The strings, lengths and R's conditions must agree.
 */
function withinBound(c: FuzzCase): boolean {
  const j = js(c);
  const r = prepare(c).value as Fields | undefined;
  if (j === undefined || r === undefined) return false;
  const eps = c.axes?.includes("offset") ? 1e-8 : 1e-14;
  let sv: number[];
  try {
    raw = c.opts;
    sv = ca(tableOf(c.input), c.fn === "ca" ? (camelOptions(c.opts) as Opts) : {}).sv;
  } catch {
    return false;
  }
  const bound = (q: number): number => {
    const others = sv.filter((_, k) => k !== q).map((x) => Math.abs(sv[q]! - x));
    const gap = Math.min(sv[q] ?? 0, ...others);
    return Math.max(TOL, (10 * eps * (sv[0] ?? 0)) / Math.max(gap, 1e-300));
  };
  // the coordinate fields and the dimension of each of their columns
  const dims = (f: string): number[] | undefined => {
    if (["rowcoord", "colcoord", "rows", "columns", "m"].includes(f)) {
      const k = nums(r[`${f}Ncol`])[0] ?? 0;
      const d = c.fn === "cacoord" && c.opts.dim !== undefined ? nums(c.opts.dim).map((x) => x - 1) : Array.from({ length: k }, (_, q) => q);
      return d.length === k ? d : undefined;
    }
    if (f === "rows" || f === "columns") return undefined;
    return undefined;
  };
  for (const [f, ev] of Object.entries(r)) {
    if (f.endsWith("Ncol") || f === "warnings") continue;
    const e = [ev].flat(Infinity), a = [j[f]].flat(Infinity);
    if (e.length !== a.length) return false;
    if (e.some((x) => typeof x === "string" && !/^(NA|NaN|-?Inf|[-+0-9.eE]+)$/.test(x))) {
      if (e.some((x, i) => String(x) !== String(a[i]))) return false;
      continue;
    }
    const en = nums(e), an = a.map(Number);
    const scale = Math.max(0, ...en.filter(Number.isFinite).map(Math.abs));
    const d = c.fn === "summary.ca" ? undefined : dims(f);
    const k = d?.length ?? 1;
    for (let i = 0; i < en.length; i++) {
      if (Number.isNaN(en[i]!) !== Number.isNaN(an[i]!)) return false;
      if (!Number.isFinite(en[i]!)) continue;
      // summary.ca's numbers are R's rounded thousandths: 1 apart at a rounding boundary
      const tol = c.fn === "summary.ca" ? (f === "scree" ? 10 * eps : 1 / Math.max(scale, 1e-300) + 10 * eps) : d === undefined ? Math.max(TOL, 10 * eps) : bound(d[i % k]!);
      if (Math.abs(en[i]! - an[i]!) > tol * Math.max(scale, 1e-300)) return false;
    }
  }
  return true;
}

/**
 * D1529: ca's mjca (adjusted or Burt lambda) takes the first J columns of a supplementary category's Burt row as its
 * cross-counts with the J active categories. Whether R's supplementary standard coordinates are, up to the columns'
 * signs, that rule's from rStats.js's active coordinates and singular values (and R's active ones rStats.js's).
 */
function supFromFirstColumns(c: FuzzCase): boolean {
  if (!given(c, "supcol") || given(c, "subsetcat") || !["adjusted", "Burt"].includes(String(c.opts.lambda ?? "adjusted")) || c.r.error !== undefined) return false;
  const j = js(c);
  if (j === undefined) return false;
  const d = c.input.data as Record<string, unknown>, names = Object.keys(d);
  const col = (k: string): string[] => [d[k]].flat().map((v) => (v === null ? "NA" : String(v)));
  if (names.some((k) => col(k).includes("NA"))) return false;
  const sup = new Set(nums(c.opts.supcol).map((v) => v - 1));
  if (!names.some((_, q) => !sup.has(q) && [...sup].some((s) => s < q))) return false;
  const cats = names.flatMap((k, q) => [...new Set(col(k))].sort().map((level) => ({ q, level })));
  const active = cats.map((x, i) => (sup.has(x.q) ? -1 : i)).filter((i) => i >= 0);
  const ncol = nums(j.colcoordNcol)[0]!, ours = asRows(j.colcoord, ncol), sv = nums(j.sv);
  const theirs = asRows((rv(c).colcoord as { values: unknown }).values, nums((rv(c).colcoord as { ncol: unknown }).ncol)[0]!);
  if (theirs.length !== cats.length || theirs[0]!.length !== ncol) return false;
  const n = col(names[0]!).length, has = (i: number, x: { q: number; level: string }): boolean => col(names[x.q]!)[i] === x.level;
  const sign = Array.from({ length: ncol }, (_, k) => Math.sign(active.reduce((t, i) => t + theirs[i]![k]! * ours[i]![k]!, 0)) || 1);
  const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
  if (!active.every((i) => ours[i]!.every((v, k) => close(theirs[i]![k]! * sign[k]!, v)))) return false;
  return cats.every((x, s) => {
    if (!sup.has(x.q)) return true;
    const prof = active.map((_, k) => Array.from({ length: n }, (_, i) => (has(i, x) && has(i, cats[k]!) ? 1 : 0)).reduce((a: number, b: number) => a + b, 0));
    const total = prof.reduce((a, b) => a + b, 0);
    return Array.from({ length: ncol }, (_, k) => prof.reduce((t, p, m) => t + p * ours[active[m]!]![k]!, 0) / total / sv[k]!).every((v, k) => close(theirs[s]![k]! * sign[k]!, v));
  });
}

const KNOWN: KnownFuzz[] = [
  ...(["ca", "cacoord", "summary.ca"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => withinBound(c),
    reason: "D1207 (NEW-mv-6, ill-conditioned) and NEW-mv-7 (ill-posed): coordinates of nearly equal or zero singular values, and tables on an offset of 1e8 (departures from independence of 1e-8 of the counts): rStats.js agrees with R within the perturbation bound of each dimension (1e-8 or 1e-14 times sv1 over the gap of its singular value)",
  })),
  {
    fn: "ca",
    when: (c) => {
      if (!c.axes?.includes("offset") || !(given(c, "suprow") || given(c, "supcol"))) return false;
      const a = nums(js(c)?.sv), b = nums(rv(c).sv);
      const scale = Math.max(0, ...b.map(Math.abs));
      return a.length === b.length && a.length > 0 && a.every((x, i) => Math.abs(x - b[i]!) <= 1e-6 * scale);
    },
    reason: "UNRESOLVED-mv-4: tables of entries 1e8 (or 1e-292) apart by 1e-7 to 1e-5 of themselves: the deviations from independence are 1e-9 to 1e-6 of the entries (the singular values), so the supplementary points' coordinates, distances and inertias rest on 7 to 9 digits; they differ by 1e-9 relative mostly and up to 2e-4 (case 26: four singular values 5.9e-7, 7.6e-9, 4.4e-9, 2.7e-9) or 14 %, and where the table is independent (sv 0, case 5) R gives NaN or -Inf where rStats.js has 0; which side is nearer the exact values is not checked (a reference in higher precision would be needed)",
  },
  {
    fn: "ca",
    when: (c) => Number(c.opts.nd) >= 0 && Number(c.opts.nd) < 1 && nums((rv(c).rowcoord as { ncol?: unknown } | undefined)?.ncol)[0] === 1 && nums(js(c)?.rowcoordNcol)[0] === 0,
    reason: "D1211 (NEW-mv-15, r-bug): ca with nd in [0, 1): R keeps one dimension (its 1:nd is c(1, 0) or 1) and stops with supplementary points (\"non-conformable arrays\"); rStats.js keeps none (nd truncated to 0)",
  },
  {
    fn: "cacoord",
    when: (c) => c.r.error === "non-conformable arguments" && nums(c.opts.dim).length === 1 && js(c) !== undefined,
    reason: "D1211 (NEW-mv-16, r-bug): cacoord with one dimension (dim of length 1) of a scaled map (all types but standard): R drops the coordinates to a vector and stops (\"non-conformable arguments\"); rStats.js returns the one column",
  },
  {
    fn: "summary.ca",
    when: (c) => c.axes?.includes("single") === true && c.r.error === "subscript out of bounds" && js(c) !== undefined,
    reason: "D1212 (NEW-mv-17, r-fails): summary.ca of a one-row table (no dimension): R stops (\"subscript out of bounds\"); rStats.js gives the tables of no dimension",
  },
  {
    fn: "mjca",
    when: (c) => c.opts.lambda === "JCA" && /lambda 'JCA' is not supported/.test(thrownBy(c)),
    reason: "D1213 (NEW-mv-18, design): mjca does not fit lambda \"JCA\" (joint correspondence analysis, an iterative fit of the Burt matrix's off-diagonal blocks); the ca package does",
  },
  {
    fn: "mjca",
    when: (c) => (Number(c.opts.nd) < 1 || !Number.isInteger(Number(c.opts.nd))) && /'nd' must be a positive integer/.test(thrownBy(c)),
    reason: "D0401 (NEW-mv-19, D0401): mjca's nd below 1 or fractional is an error; the ca package returns its fit (nd only cuts the dimensions given)",
  },
  {
    fn: "mjca",
    when: (c) => c.axes?.includes("na") === true && Object.values(c.input.data as Record<string, unknown>).some((v) => [v].flat().includes("NA")) &&
      (js(c) === undefined || nums(rv(c).rowmass).length > nums(js(c)?.rowmass).length || c.r.error !== undefined),
    reason: "D1214 (NEW-mv-22, design): mjca drops the rows with a missing value (MjcaInputTable, `omitted`); the ca package keeps them, the missing cell an indicator row of zeros for that variable (its fit has every row, and its categories those of the rows with values)",
  },
  {
    fn: "mjca",
    when: (c) => c.r.error !== undefined && js(c) !== undefined &&
      /^(subscript out of bounds|non-conformable arguments|invalid 'nrow' value \(too large or NA\)|length of 'dimnames' \[2\] not equal to array extent|NAs are not allowed in subscripted assignments|dim\(X\) must have a positive length)$/.test(c.r.error) &&
      (given(c, "supcol") || given(c, "subsetcat") || c.axes?.includes("constant") === true || c.axes?.includes("single") === true || c.axes?.includes("smallN") === true),
    reason: "D1215 (NEW-mv-23, r-fails): the ca package's mjca stops with internal errors (\"subscript out of bounds\", \"non-conformable arguments\", \"invalid 'nrow' value\", \"dim(X) must have a positive length\") on supplementary variables with a subset of categories, on a variable of one level, on one row or on a few rows with a level that has no other; rStats.js returns its fit",
  },
  {
    fn: "mjca",
    when: (c) => {
      const j = js(c);
      if (j === undefined || c.r.error !== undefined) return false;
      const a = nums(j.sv), b = nums(rv(c).sv);
      const zero = (x: number): boolean => Math.abs(x) <= 1e-7 * b[0]!;
      return b.length > a.length && a.length > 0 && b.slice(a.length).every(zero) &&
        a.every((x, i) => (zero(b[i]!) ? zero(x) : Math.abs(x - b[i]!) <= TOL * b[0]!));
    },
    reason: "D1216 (NEW-mv-24, rounding): mjca keeps the dimensions whose singular value is above 1e-12 of the largest; the ca package keeps J - Q of them, numerically zero ones too (2.2e-16, 5e-9: roots of eigenvalues at the rounding), with their arbitrary coordinates",
  },
  // mjca with subsetcat (W3 mv-2 of 1.47.0, settled in 1.48.0 A1 but for the adjusted singular values: experiments/w148/a1/
  // 09-mjca-subset.txt, 09b-mjca-adjusted-subset.txt, c10-mjca-subset.mts, c11-mjca-adjusted-subset.mts)
  {
    fn: "mjca",
    when: (c) => given(c, "subsetcat") && c.r.error === undefined && c.opts.lambda === "indicator" && js(c) !== undefined,
    reason: "D1558 (r-bug, suspected): the ca package's mjca with lambda indicator and subsetcat gives the full analysis's singular values and inertias beside the subset analysis's row coordinates; rStats.js gives the subset analysis (the subset matrix's singular values)",
  },
  {
    fn: "mjca",
    when: (c) => given(c, "subsetcat") && c.r.error === undefined && c.opts.lambda === "Burt" && (js(c) !== undefined || /empty active category/.test(thrownBy(c))),
    reason: "D1559 (r-bug, suspected): the ca package's Burt subset analysis puts the rows at sum_k z_ik a_k / (Q sv) over the subset's categories (a row without one at 0), without the term of the subset's centring, so that they are the subset matrix's standard row coordinates moved by a constant in each dimension; rStats.js gives the subset matrix's (its singular values, inertias and column results are R's)",
  },
  {
    fn: "mjca",
    when: (c) => given(c, "subsetcat") && c.r.error === undefined && (c.opts.lambda ?? "adjusted") === "adjusted" && (js(c) !== undefined || /empty active category/.test(thrownBy(c))),
    reason: "UNRESOLVED-mv-2 (3 R experiments: experiments/w147/w3/45a-help-mjca.txt, experiments/w148/a1/09-mjca-subset.txt, 09b-mjca-adjusted-subset.txt): the adjusted subset analysis's singular values. Its total inertia is R's from 1.48.0 (Q / (Q - 1) times the subset Burt matrix's inertia less that of its diagonal blocks); R's singular values (0.05292, 0.00817 on 09b's first subset) are neither (Q / (Q - 1)) (lambda^2 - 1 / Q) of the subset matrix's lambda (0.04135, rStats.js's), nor that less each dimension's part of the diagonal blocks, nor the eigenvalues of the Burt matrix less its diagonal blocks (c11-mjca-adjusted-subset.mts)",
  },
  {
    fn: "mjca",
    when: (c) => supFromFirstColumns(c),
    reason: "D1529 (r-bug, suspected; UNRESOLVED-mv-3 until 1.47.0): ca's mjca with the adjusted or Burt lambda and a supplementary variable before an active one: R's supplementary categories' coordinates are those of the first J columns of their Burt rows (the categories in the table's order, supplementary ones among them) taken as the J active categories' (checked: R's coordinates by that rule from rStats.js's active ones); the same data with the supplementary variables last gives rStats.js's (experiments/w147/w3/30-mjca-supcol.R)",
  },
];

describe("ca, caSummary, caCoord and mjca on covering arrays against R (fuzz1351-multivariate-ca)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
