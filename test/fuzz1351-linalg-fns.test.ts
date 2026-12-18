// The linear algebra on covering arrays of its options, the input axes and extra factors (1.35.1 P2,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-linalg-fns.R, the arrays briefs/check-1.35.1/arrays/
// fuzz1351-linalg-fns.json): base R's crossprod, tcrossprod, backsolve, forwardsolve, norm, chol, chol2inv, qr and its
// qr.* functions, solve, det, determinant, rcond, svd, kappa, eigen, %*%, the element-wise +, -, *, /, outer, t, diag,
// cbind, rbind, matrix, kronecker, seq and prcomp, MASS::ginv, Matrix::Schur, Matrix::lu and expm::expm. A matrix is
// recorded by rows with its dimensions (m and dim; a decomposition's matrices as <name> and <name>Dim).
//
// The comparison is normwise, as the area's tests (test/linalg.test.ts and the like: each field within a tolerance
// times its largest absolute value): FuzzCall.normTol of test/helpers/fuzz.ts, 1e-13, times the condition number of the
// input for the results of a solve (inverse, solution, decomposition of an ill-conditioned matrix), as
// test/helpers/linalg.ts condScaled. The columns of singular and eigenvector matrices are compared after the rule of
// test/helpers/linalg.ts (sign or phase; close values left out by the mask the experiment records with the input).
// The warnings are compared (R's recycling warning of the element-wise functions, cbind's and matrix's).
import { describe, expect, it } from "vitest";
import { setWarningHandler } from "../src/index.js";
import {
  add,
  backsolve,
  cbind,
  chol,
  chol2inv,
  crossprod,
  det,
  determinant,
  diag,
  divide,
  eigen,
  expm,
  forwardsolve,
  ginv,
  kappa,
  kronecker,
  lu,
  matMul,
  matrix,
  multiply,
  norm,
  outer,
  prcomp,
  qr,
  qrCoef,
  qrFitted,
  qrQ,
  qrQty,
  qrQy,
  qrR,
  qrResid,
  qrSolve,
  qrX,
  rbind,
  rcond,
  schur,
  seq,
  solve,
  subtract,
  svd,
  t,
  tcrossprod,
} from "../src/entries/linalg.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import { alignColumns, alignComplexColumns } from "./helpers/linalg.js";

const EXP = "fuzz1351-linalg-fns";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type M = number[][];

/** A recorded matrix ({ m: by rows, dim }) */
const matOf = (v: { m: unknown; dim: unknown }): M => {
  const [nr, nc] = nums(v.dim) as [number, number];
  const m = nums(v.m);
  return Array.from({ length: nr }, (_, i) => m.slice(i * nc, i * nc + nc));
};
const isMat = (v: unknown): v is { m: unknown; dim: unknown } => typeof v === "object" && v !== null && !Array.isArray(v) && "dim" in v;
/** A recorded operand: a matrix or a vector */
const op = (v: unknown): M | number[] => (isMat(v) ? matOf(v) : nums(v));
const rec = (m: M): { m: number[]; dim: number[] } => ({ m: m.flat(), dim: [m.length, m[0]?.length ?? 0] });
const pre = (name: string, m: M): Record<string, number[]> => ({ [name]: m.flat(), [`${name}Dim`]: [m.length, m[0]?.length ?? 0] });
/** A result that is a matrix or a vector, as the experiment records it */
const res = (v: M | number[]): Record<string, unknown> => (Array.isArray(v[0]) ? rec(v as M) : { v: v as number[] });
const TOL = 1e-13;

/**
 * A call with rStats.js's warnings as R's would be recorded (each once, sorted? no: in order), the handler that
 * checkFuzz silenced put back afterwards
 */
function warned<T extends Record<string, unknown>>(f: () => T): T & { warnings: string[] } {
  const w: string[] = [];
  const previous = setWarningHandler((m) => {
    if (!w.includes(m)) w.push(m);
  });
  try {
    return { ...f(), warnings: w };
  } finally {
    setWarningHandler(previous);
  }
}
const W = {};
/**
 * NEW-linalg-13 (design): R's qr.qy and qr.qty of a LAPACK decomposition give a one-column matrix for a vector y
 * (LINPACK's give a vector, as rStats.js always does): the vector compared as that column
 */
const lapackColumn = (i: Record<string, unknown>, v: number[] | M): Record<string, unknown> =>
  i.lapack === true && !Array.isArray(v[0]) ? rec((v as number[]).map((x) => [x])) : res(v);

/** The sign rule of alignColumns on the columns from `start` (0-based) on, those with a non-finite entry left as they are */
function alignFrom(m: M, start: number): void {
  const ncol = m[0]?.length ?? 0;
  for (let k = start; k < ncol; k++) {
    const a = m.map((r) => Math.abs(r[k]!));
    if (!a.every(Number.isFinite)) continue;
    const top = Math.max(...a);
    const i = a.findIndex((v) => v >= top * (1 - 1e-8));
    if (m[i]![k]! < 0) for (const r of m) r[k] = -r[k]!;
  }
}
/**
 * The smallest gap (relative to the largest value) between a compared value of a case's field and any other value: the
 * second singular value 4.96e-6 of a singular matrix next to its masked 5.7e-18, at 7.4e-5 of the largest 0.0674:
 * vectors 6e-13 apart, within 100 eps / 7.4e-5 = 3e-10; with the masked value left out the gap was 1)
 */
function gapOf(values: number[], mask: number[]): number {
  const s = Math.max(0, ...values.map(Math.abs).filter(Number.isFinite));
  let gap = 1;
  values.forEach((v, k) => {
    if (mask.includes(k + 1)) return;
    for (let j = 0; j < values.length; j++) if (j !== k) gap = Math.min(gap, Math.abs(v - values[j]!) / s);
  });
  return gap > 0 ? gap : 1;
}
/**
 * The tolerance of singular and eigenvectors: 1e-13, or 100 eps / gap where the values are close (test/svd.test.ts,
 * test/eigen.test.ts), times the condition number for a nonsymmetric eigenproblem
 */
const vectorTol = (field: string, cond = false) => (c: FuzzCase): number => {
  const v = c.r.value as Record<string, unknown> | undefined;
  const vals = nums(v?.[field]);
  const n = field === "values" ? vals.length / 2 : vals.length;
  const t = Math.max(TOL, (100 * Number.EPSILON) / gapOf(vals.slice(0, n), nums(c.input.mask)));
  return cond ? t * condOf(matOf(c.input.x)) : t;
};

/** The 1-norm condition number of the case's square input (1 where it is not finite or not square), from rStats.js */
const condOf = (x: M): number => {
  if (x.length === 0 || (x[0]?.length ?? 0) === 0) return 1;
  try {
    const k = kappa(x, { exact: true });
    return Number.isFinite(k) ? Math.max(1, k) : 1;
  } catch {
    return 1;
  }
};
/** The tolerance of a solve: 1e-13 times the condition number of the matrix of input key */
const solveTol = (key: string) => (c: FuzzCase): number => TOL * condOf(matOf(c.input[key]));

const CALLS: Record<string, FuzzCall> = {
  crossprod: { call: (i) => ({ ...rec(i.y === undefined ? crossprod(matOf(i.x)) : crossprod(matOf(i.x), matOf(i.y))), ...W }), normTol: TOL },
  tcrossprod: { call: (i) => ({ ...rec(i.y === undefined ? tcrossprod(matOf(i.x)) : tcrossprod(matOf(i.x), matOf(i.y))), ...W }), normTol: TOL },
  backsolve: { call: (i, o) => ({ ...res(backsolve(matOf(i.r), op(i.x) as number[], o as Opts)), ...W }), normTol: solveTol("r") },
  forwardsolve: { call: (i, o) => ({ ...res(forwardsolve(matOf(i.r), op(i.x) as number[], o as Opts)), ...W }), normTol: solveTol("r") },
  norm: { call: (i, o) => ({ v: [norm(matOf(i.x), o as Opts)], ...W }), normTol: TOL },
  chol: {
    call: (i, o) => {
      const r = chol(matOf(i.x), o as Opts) as M | { r: M; pivot: number[]; rank: number };
      // rStats.js's pivots are 0-based, R's 1-based
      return Array.isArray(r) ? { ...rec(r), ...W } : { ...rec(r.r), pivot: r.pivot.map((k) => k + 1), rank: [r.rank], ...W };
    },
    normTol: solveTol("x"),
  },
  chol2inv: { call: (i, o) => ({ ...rec(chol2inv(matOf(i.x), o as Opts)), ...W }), normTol: solveTol("x") },
  qr: {
    call: (i, o) => {
      const { LAPACK: lapack, ...rest } = o as Opts;
      const q = qr(matOf(i.x), { ...rest, ...(lapack === undefined ? {} : { lapack }) });
      return { qr: q.qr.flat(), dim: [q.qr.length, q.qr[0]?.length ?? 0], rank: [q.rank], qraux: q.qraux, pivot: q.pivot.map((k) => k + 1), ...W };
    },
    normTol: TOL,
  },
  "qr.Q": { call: (i, o) => ({ ...rec(qrQ(qr(matOf(i.x)), { ...((o as Opts).complete === undefined ? {} : { complete: (o as Opts).complete }), ...((o as Opts).Dvec === undefined ? {} : { dvec: nums((o as Opts).Dvec) }) })), ...W }), normTol: TOL },
  "qr.R": { call: (i, o) => ({ ...rec(qrR(qr(matOf(i.x)), o as Opts)), ...W }), normTol: TOL },
  "qr.X": { call: (i, o) => ({ ...rec(qrX(qr(matOf(i.x)), o as Opts)), ...W }), normTol: TOL },
  "qr.coef": { call: (i) => ({ ...res(qrCoef(qr(matOf(i.x), { lapack: i.lapack === true }), op(i.y) as number[])), ...W }), normTol: solveTol("x") },
  "qr.qy": { call: (i) => ({ ...lapackColumn(i, qrQy(qr(matOf(i.x), { lapack: i.lapack === true }), op(i.y) as number[])), ...W }), normTol: TOL },
  "qr.qty": { call: (i) => ({ ...lapackColumn(i, qrQty(qr(matOf(i.x), { lapack: i.lapack === true }), op(i.y) as number[])), ...W }), normTol: TOL },
  "qr.resid": { call: (i) => ({ ...res(qrResid(qr(matOf(i.x), { lapack: i.lapack === true }), op(i.y) as number[])), ...W }), normTol: solveTol("x") },
  "qr.fitted": { call: (i, o) => ({ ...res(qrFitted(qr(matOf(i.x)), op(i.y) as number[], o as Opts)), ...W }), normTol: solveTol("x") },
  "qr.solve": { call: (i, o) => ({ ...res(qrSolve(matOf(i.x), op(i.b) as number[], o as Opts)), ...W }), normTol: solveTol("x") },
  solve: {
    call: (i, o) => ({ ...res(i.b === undefined ? solve(matOf(i.a), undefined, o as Opts) : solve(matOf(i.a), op(i.b) as number[], o as Opts)), ...W }),
    normTol: solveTol("a"),
  },
  det: { call: (i) => ({ v: [det(matOf(i.x))], ...W }), normTol: solveTol("x") },
  determinant: {
    call: (i, o) => {
      const d = determinant(matOf(i.x), o as Opts);
      return { modulus: [d.modulus], logarithm: [d.logarithm], sign: [d.sign], ...W };
    },
    normTol: solveTol("x"),
  },
  rcond: { call: (i, o) => ({ v: [rcond(matOf(i.x), o as Opts)], ...W }), normTol: TOL },
  svd: {
    call: (i, o) => {
      const s = svd(matOf(i.x), o as Opts);
      const mask = nums(i.mask);
      const out: Record<string, unknown> = { d: s.d, ...W };
      if (s.u && s.u[0]!.length > 0) {
        alignColumns(s.u, mask, s.v);
        // v's columns beyond u's by their own sign
        if (s.v) alignFrom(s.v, s.u[0]!.length);
        Object.assign(out, pre("u", s.u));
        if (s.v) Object.assign(out, pre("v", s.v));
      } else if (s.v) {
        alignColumns(s.v, mask);
        Object.assign(out, pre("v", s.v));
      }
      return out as never;
    },
    normTol: vectorTol("d"),
  },
  // a condition number is as accurate as the matrix is well conditioned: the tolerance times the value
  kappa: { call: (i, o) => ({ v: [kappa(matOf(i.x), o as Opts)], ...W }), normTol: (c) => TOL * Math.max(1, ...nums((c.r.value as { v?: unknown } | undefined)?.v).filter(Number.isFinite)) },
  ginv: { call: (i, o) => ({ ...rec(ginv(matOf(i.x), o as Opts)), ...W }), normTol: solveTol("x") },
  eigen: {
    call: (i, o) => {
      const x = matOf(i.x);
      const e = eigen(x, o as Opts);
      const n = x.length;
      const out: Record<string, unknown> = { values: [...e.values, ...(e.valuesIm ?? e.values.map(() => 0))], ...W };
      if (e.vectors) {
        const im = e.vectorsIm ?? Array.from({ length: n }, () => new Array<number>(n).fill(0));
        alignComplexColumns(e.vectors, im, nums(i.mask));
        Object.assign(out, pre("vectors", e.vectors), pre("vectorsIm", im));
      }
      return out as never;
    },
    normTol: vectorTol("values", true),
  },
  Schur: {
    call: (i) => {
      // the eigenvalues sorted by real and imaginary part, as the experiment sorts R's (the Schur form itself is not
      // unique: test/schur.test.ts checks T and Q by their invariants)
      const s = schur(matOf(i.x));
      const ev = s.valuesRe.map((re, k) => [re, s.valuesIm[k]!] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      return { values: [...ev.map((v) => v[0]), ...ev.map((v) => v[1])], ...W } as never;
    },
    normTol: solveTol("x"),
  },
  expm: { call: (i, o) => ({ ...rec(expm(matOf(i.x), o as Opts)), ...W }), normTol: solveTol("x") },
  lu: {
    call: (i) => {
      const r = lu(matOf(i.x));
      return { ...pre("P", r.P), ...pre("L", r.L), ...pre("U", r.U), ...W } as never;
    },
    normTol: solveTol("x"),
  },
  "%*%": { call: (i) => ({ ...rec(matMul(op(i.x), op(i.y))), ...W }), normTol: TOL },
  "+": { call: (i) => ({ ...res(add(op(i.x), op(i.y))), ...W }), normTol: TOL },
  "-": { call: (i) => ({ ...res(subtract(op(i.x), op(i.y))), ...W }), normTol: TOL },
  "*": { call: (i) => ({ ...res(multiply(op(i.x), op(i.y))), ...W }), normTol: TOL },
  "/": { call: (i) => ({ ...res(divide(op(i.x), op(i.y))), ...W }), normTol: TOL },
  outer: {
    call: (i, o) => {
      const f = (o as Opts).FUN;
      const fun = f === undefined ? undefined : f === "given" ? (a: number, b: number) => a * b + 1 : f;
      return { ...rec(fun === undefined ? outer(nums(i.x), nums(i.y)) : outer(nums(i.x), nums(i.y), fun)), ...W };
    },
    normTol: TOL,
  },
  t: { call: (i) => ({ ...rec(t(op(i.x))), ...W }), normTol: TOL },
  // diag() without x is R's diag(1, nrow, ncol)
  diag: { call: (i, o) => ({ ...res(i.x === undefined ? diag(1, o as Opts) : diag(op(i.x), o as Opts)), ...W }), normTol: TOL },
  cbind: { call: (i) => ({ ...rec(cbind(...(i.parts as unknown[]).map(op))), ...W }), normTol: TOL },
  rbind: { call: (i) => ({ ...rec(rbind(...(i.parts as unknown[]).map(op))), ...W }), normTol: TOL },
  matrix: { call: (i, o) => ({ ...rec(matrix(nums(i.data), o as Opts)), ...W }), normTol: TOL },
  kronecker: { call: (i) => ({ ...res(kronecker(op(i.x), op(i.y))), ...W }), normTol: TOL },
  seq: {
    call: (_i, o) => {
      const { from, to, ...rest } = o as Opts;
      return { v: seq(from, to, rest), ...W };
    },
    normTol: TOL,
  },
  prcomp: {
    call: (i, o) => {
      const { scale, center, ...rest } = o as Opts;
      const opts = { ...rest, ...(center === undefined ? {} : { center: typeof center === "boolean" ? center : nums(center) }), ...(scale === undefined ? {} : { scale: typeof scale === "boolean" ? scale : nums(scale) }) };
      const p = prcomp(matOf(i.x), opts);
      // the columns of rotation by the sign rule, x's flipped with them (as the experiment does R's)
      const mask = nums(i.mask);
      const before = p.rotation.map((r) => [...r]);
      alignColumns(p.rotation, mask);
      p.x.forEach((r) => r.forEach((_, j) => (r[j] = mask.includes(j + 1) ? NaN : before[0] === undefined ? r[j]! : r[j]! * (p.rotation.reduce((a, row, k) => a + row[j]! * before[k]![j]!, 0) < 0 ? -1 : 1))));
      return { sdev: p.sdev, ...pre("rotation", p.rotation), ...pre("x", p.x), center: p.center ?? [false], scale: p.scale ?? [false], ...W } as never;
    },
    normTol: vectorTol("sdev"),
  },
};

// every call with rStats.js's warnings (the ...W of the calls above is a placeholder)
for (const f of Object.values(CALLS)) {
  const call = f.call;
  f.call = (i, o) => warned(() => call(i, o) as Record<string, unknown>) as never;
}

const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes";
const lev = (c: FuzzCase, k: string): string => c.factors?.[k] ?? "default";
const rWarned = (c: FuzzCase): boolean => c.r.warnings.length > 0;
const rError = (c: FuzzCase, re: RegExp): boolean => c.r.error !== undefined && re.test(c.r.error);
const rv1 = (c: FuzzCase): number => nums((c.r.value as { v?: unknown } | undefined)?.v)[0] ?? NaN;

/**
 * A numerically rank-deficient matrix whose results agree with R's up to its rank (D1154): qr's rank and pivot equal R's
 * and the columns of qr (and qraux) before the rank within TOL of the largest; qr.qty's rows before the numerical rank
 * (singular values above 1e-13 of the largest) likewise
 */
function beyondRank(c: FuzzCase): boolean {
  const x = matOf(c.input.x);
  const ncol = x[0]?.length ?? 0;
  const r = c.r.value as Record<string, unknown> | undefined;
  if (r === undefined || c.r.error !== undefined) return false;
  const near = (a: number[], b: number[]): boolean => {
    const s = Math.max(1e-300, ...b.filter(Number.isFinite).map(Math.abs));
    return a.length === b.length && a.every((v, k) => Math.abs(v - b[k]!) <= TOL * s);
  };
  if (c.fn === "qr") {
    const q = qr(x, c.opts.tol === undefined ? {} : { tol: Number(c.opts.tol) });
    const rank = nums(r.rank)[0]!;
    if (!(rank < ncol) || q.rank !== rank || !q.pivot.every((p, k) => p + 1 === nums(r.pivot)[k])) return false;
    const rq = nums(r.qr);
    const cols = (m: number[]): number[] => m.filter((_, k) => k % ncol < rank);
    return near(cols(q.qr.flat()), cols(rq)) && near(q.qraux.slice(0, rank), nums(r.qraux).slice(0, rank));
  }
  const d = svd(x).d;
  const rank = d.filter((v) => v > 1e-13 * d[0]!).length;
  if (!(rank < ncol)) return false;
  const js = qrQty(qr(x, { lapack: c.input.lapack === true }), op(c.input.y) as number[]) as number[] | number[][];
  const rows = (Array.isArray(js[0]) ? (js as number[][]) : (js as number[]).map((v) => [v])).slice(0, rank);
  const rm = nums(r.m), w = rows[0]!.length;
  return near(rows.flat(), rm.slice(0, rank * w));
}

const NA_FNS = ["solve", "det", "determinant", "chol", "chol2inv", "qr", "qr.coef", "qr.qty", "qr.qy"];

const KNOWN: KnownFuzz[] = [
  // the way the cases are made
  { fn: "diag", when: (c) => lev(c, "x") === "none" && c.opts.nrow === undefined, reason: "D1150 (NEW-linalg-1, the call, not a result): R's diag() without x and nrow stops (argument \"nrow\" is missing); rStats.js's diag always takes x (diag(1, options) here)" },
  { fn: "diag", when: (c) => nums((c.r.value as { dim?: unknown } | undefined)?.dim)[0] === 0, reason: "D1151 (NEW-linalg-2, design): a matrix with no rows is [] in rStats.js (an array of rows has no column count); R's 0 x k matrix has k columns" },
  { fn: "matrix", when: (c) => nums((c.r.value as { dim?: unknown } | undefined)?.dim)[0] === 0, reason: "D1151 (NEW-linalg-2, design): a matrix with no rows is [] in rStats.js (an array of rows has no column count)" },
  // NaN in the input
  {
    fn: "lu",
    when: (c) => {
      // R's U has an exact 0 at k where rStats.js's is a rounding error of the elimination (at most 64 eps max |x|)
      const k = Number(/exactly singular, U\[i,i\]=0, i=(\d+)/.exec(c.r.warnings.join(" "))?.[1] ?? NaN) - 1;
      if (!(k >= 0)) return false;
      const x = matOf(c.input.x as { m: unknown; dim: unknown });
      if (!x.flat().every(Number.isFinite)) return false;
      const big = Math.max(...x.flat().map(Math.abs));
      const u = lu(x).U[k]?.[k] ?? NaN;
      return u !== 0 && Math.abs(u) <= 64 * Number.EPSILON * big;
    },
    reason: "D1154 (NEW-linalg-15, both): whether the elimination of an exactly singular matrix ends on an exact 0 depends on the rounding of the updates (R's BLAS); where R's U[k,k] is 0 and warns \"exactly singular\", rStats.js's is a rounding error (1.5e284 for entries of 4e300)",
  },
  { fn: "lu", when: (c) => has(c, "na"), reason:"D0573: lu of a matrix with NaN throws (R's factors do not give back the matrix)" },
  ...NA_FNS.map((fn): KnownFuzz => ({ fn, when: (c) => has(c, "na"), reason: "D0571, D0572: NaN in the matrix: LAPACK's and LINPACK's results with NA are not defined; R and rStats.js propagate it differently (each entry NaN or a number by the order of the operations)" })),
  // R's errors and failures
  { fn: "kappa", when: (c) => c.opts.exact === true && c.opts.norm !== "2" && rError(c, /singular/), reason: "D0290: kappa(exact = TRUE) of an exactly singular matrix with a norm other than 2 stops in R; rStats.js gives Inf" },
  { fn: "kappa", when: (c) => has(c, "na") && c.opts.exact === true && c.opts.norm !== undefined && c.opts.norm !== "2", reason: "D0571, D0572: kappa(exact = TRUE) with a norm other than 2 goes through solve, whose results with NaN are not defined (R NA, rStats.js Inf where its solve finds the matrix exactly singular)" },
  { fn: "kappa", when: (c) => !has(c, "na") && (has(c, "constant") || has(c, "singular")) && has(c, "scaleTiny") && rError(c, /foreign function call/), reason: "D1512 (r-fails, was UNRESOLVED-linalg-2): R's QR of a rank-deficient matrix of entries near 1e-300 has Inf or NaN in qraux beyond the rank, and the estimate then stops (\"NA/NaN/Inf in foreign function call\"); rStats.js gives R's value on the matrix rescaled by a power of 2 (Inf; experiments/w147/w3/09-qr-scaled.R)" },
  { fn: "kappa", when: (c) => has(c, "na") && rError(c, /foreign function call/), reason: "D1155 (NEW-linalg-7, r-fails): kappa's estimate on a matrix with NA stops in R (\"NA/NaN/Inf in foreign function call\"); rStats.js gives NaN or a number" },
  { fn: "kappa", when: (c) => (has(c, "singular") || has(c, "constant")) && (rv1(c) >= 1e15 || rv1(c) === Infinity), reason: "D1154 (NEW-linalg-6, r-inaccurate, both): the condition number of a numerically singular matrix (1e15 and above) is rounding noise; R and rStats.js both report it as singular (above 1/eps)" },
  { fn: "rcond", when: (c) => has(c, "singular") && rv1(c) < 1e-16, reason: "D1154 (NEW-linalg-6): the reciprocal condition number of a numerically singular matrix (below 1e-16) is rounding noise" },
  { fn: "prcomp", when: (c) => rError(c, /dimnames/), reason: "D1156 (NEW-linalg-9, r-fails): prcomp stops (\"length of 'dimnames' [2] not equal to array extent\") where tol leaves no component of a 1-column or rank-0 matrix; rStats.js gives the components it keeps" },
  { fn: "prcomp", when: (c) => has(c, "scaleHuge") && c.opts["scale."] === true, reason: "D0306: R's scale. overflows (the standard deviations of values near 1e300 are Inf in R)" },
  { fn: "expm", when: (c) => Number(c.opts.order) < 1, reason: "D0442: expm with the methods Taylor, Pade, TaylorO, PadeO throws for an order below 1 (R gives a value)" },
  { fn: "expm", when: (c) => has(c, "na") && rError(c, /foreign function call/), reason: "D1155 (NEW-linalg-7, r-fails): expm's Pade and Taylor methods stop on NA (\"NA/NaN/Inf in foreign function call\"); rStats.js gives NaN" },
  { fn: "expm", when: (c) => /^Taylor/.test(String(c.opts.method)) && Number(c.opts.order) <= 2, reason: "D1157 (NEW-linalg-14, r-inaccurate): expm's Taylor of order 1 is off by 2e-3 (exp(0.3923) is 1.480431, R 1.476904); rStats.js's is within 1e-15" },
  { fn: "qr.fitted", when: (c) => Number(c.opts.k) < 0, reason: "D0401: k < 0 has no meaning (an error in rStats.js; R gives a value)" },
  ...["+", "-", "*", "/"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => c.r.warnings.some((w) => w.startsWith("Recycling array of length 1")),
    reason: "D1152 (NEW-linalg-10, design): a 1 x 1 matrix with a longer vector is an error in rStats.js (\"dims do not match\"); R recycles it with a warning that the recycling is deprecated",
  })),
  ...["crossprod", "tcrossprod", "%*%"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "scaleHuge"),
    reason: "D1154 (NEW-linalg-8, both): where a sum of products overflows, Inf or NaN (Inf - Inf) depends on the order of the summation (R's BLAS; test/linalg.test.ts treats it the same way)",
  })),
  // numerically singular matrices: decisions by rounding
  ...["qr.X", "qr.Q"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => (has(c, "singular") || has(c, "constant")) && has(c, "scaleTiny") && rError(c, /foreign function call/),
    reason: "D1512 (r-fails, was UNRESOLVED-linalg-2): R's qr of a rank-deficient matrix of entries near 1e-300 has Inf or NaN in qraux beyond the rank, and qr.Q and qr.X stop (\"NA/NaN/Inf in foreign function call\"); rStats.js's equal R's on the matrix rescaled by a power of 2 (to 1e-15; experiments/w147/w3/09-qr-scaled.R)",
  })),
  ...["qr", "qr.qty"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => beyondRank(c),
    reason: "D1154 (note, rounding; was UNRESOLVED-linalg-2): a numerically rank-deficient matrix: the rank, the pivot and the columns (or rows of Q'y) up to the rank agree; the columns beyond the rank hold the rounding noise of a zero column, whose Householder vectors (qr, qraux) differ (R's on the matrix rescaled by a power of 2 are its own at 1e+-300: experiments/w147/w3/09-qr-scaled.R)",
  })),
];

describe("linear algebra on covering arrays against R (fuzz1351-linalg-fns)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
