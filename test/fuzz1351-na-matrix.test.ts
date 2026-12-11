// Missing values in the matrices of linear algebra, the multivariate functions, the agreement and reliability
// coefficients and the tests of tables against R (1.43.0 stage 3, briefs/na-143.ja.md section 3,
// experiments/fuzz1351-na-matrix.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-na-matrix.json): one cell, a row, a
// column or every cell missing (R's NA or NaN; rStats.js's NaN). R's matrices by columns (as.vector); within 1e-6;
// R's warnings are not compared.
import { describe, expect, it } from "vitest";
import * as R from "../src/api-reference.js";
import { checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { CompareOptions, Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-na-matrix";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const OPT: CompareOptions = { tol: 1e-6, warnings: false };
const H = (t: Any): Fields => ({ statistic: t.statistic, p: t.pValue });
const byCols = (m: readonly (readonly number[])[]): number[] => (m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j]!)));
/** A result as R's as.vector: a matrix (array of rows) by columns, a number as one value */
const vec = (v: Any): Fields => ({ v: typeof v === "number" ? [v] : Array.isArray(v[0]) ? byCols(v) : Array.from(v as ArrayLike<number>) });
const c = (f: (x: number[][], o: Any, i: Any) => Fields, options: CompareOptions = OPT): FuzzCall => ({ call: (i, o) => f(rows(i.x, i.nrow as number), o, i), options });
/** The 2 x 2 x 3 table of mantelhaen.test from its 4 x 3 recording (R's array by columns) */
const strata = (x: number[][]): number[][][] => [0, 1, 2].map((k) => [[x[0]![k]!, x[2]![k]!], [x[1]![k]!, x[3]![k]!]]);

const CALLS: Record<string, FuzzCall> = {
  scale: c((x) => vec(A.scale(x).scaled)),
  crossprod: c((x) => vec(A.crossprod(x))),
  tcrossprod: c((x) => vec(A.tcrossprod(x))),
  norm: c((x) => vec(A.norm(x, { type: "O" }))),
  det: c((x) => vec(A.det(x))),
  chol: c((x) => vec(A.chol(x))),
  solve: c((x) => vec(A.solve(x))),
  qr: c((x) => vec(A.qr(x).rank)),
  svd: c((x) => vec(A.svd(x).d)),
  eigen: c((x) => vec(A.eigen(x, { symmetric: true }).values)),
  rcond: c((x) => vec(A.rcond(x))),
  ginv: c((x) => vec(A.ginv(x))),
  t: c((x) => vec(A.t(x))),
  kronecker: c((x, _o, i) => vec(A.kronecker(x, rows(i.k, 2)))),
  cov2cor: c((x) => vec(A.cov2cor(x))),
  cor: c((x, o) => vec(A.cor(x, undefined, o))),
  cov: c((x, o) => vec(A.cov(x, undefined, o))),
  mahalanobis: c((x, _o, i) => vec(A.mahalanobis(x, [5, 5, 2.5], rows(i.sq, 3)))),
  prcomp: c((x) => vec(A.prcomp(x).sdev)),
  princomp: c((x) => vec(A.princomp(x).sdev)),
  cancor: c((x) => vec(A.cancor(x.map((r) => [r[0]!, r[1]!]), x.map((r) => r[2]!)).cor)),
  kmeans: c((x) => vec(A.kmeans(x, [x[0]!, x[1]!]).cluster)),
  dist: c((x) => vec(A.dist(x).values ?? A.dist(x))),
  hclust: c((x) => vec(A.hclust(A.dist(x)).height)),
  cmdscale: c((x) => {
    const p = A.cmdscale(A.dist(x), { k: 1 }).points;
    return { v: byCols(p.values ?? p).map(Math.abs) };
  }),
  medpolish: c((x, o) => {
    const p = A.medpolish(x, o);
    return { overall: p.overall, row: p.row, col: p.col };
  }),
  addmargins: c((x) => ({ v: A.addmargins({ counts: byCols(x), dim: [x.length, x[0]!.length] }).counts })),
  kappa2: c((x) => vec(A.kappa2(x.map((r) => [r[0]!, r[1]!])).value)),
  icc: c((x) => vec(A.icc(x).value)),
  kendall: c((x) => vec(A.kendallW(x).value)),
  alpha: c((x) => vec(A.cronbachAlpha(x).rawAlpha)),
  CochranQTest: c((x) => H(A.cochranQTest(x))),
  "mantelhaen.test": c((x) => H(A.mantelhaenTest(strata(x)))),
  "chisq.test": c((x) => H(A.chisqTest(x))),
};

const throwsWith = (c: FuzzCase, re: RegExp): boolean => {
  try {
    CALLS[c.fn]!.call(c.input, c.opts);
    return false;
  } catch (e) {
    return re.test((e as Error).message);
  }
};
const KNOWN: KnownFuzz[] = [
  {
    fn: "cor",
    // the criterion: the entries differ only on the diagonal, where R has 1 and rStats.js NaN
    when: (c) => {
      const r = nums((c.r.value as Any)?.v);
      const ours = CALLS.cor!.call(c.input, c.opts).v as number[];
      const p = Math.round(Math.sqrt(r.length));
      return r.every((v, k) => (Number.isNaN(v) ? Number.isNaN(ours[k]!) : k % (p + 1) === 0 ? v === 1 && (ours[k] === 1 || Number.isNaN(ours[k]!)) : Math.abs(v - ours[k]!) <= 1e-9));
    },
    reason: "D1445 (r-bug, suspected): under use \"everything\" R puts 1 on the diagonal of a column with missing values; rStats.js NaN",
  },
  { fn: "alpha", when: (c) => throwsWith(c, /contains missing values/), reason: "D1446: psych's alpha uses the pairwise complete covariances; rStats.js stops (as icc, D1323)" },
  { fn: "icc", when: (c) => throwsWith(c, /contains missing values/), reason: "D1323: irr's icc leaves out the incomplete subjects (or gives NA); rStats.js stops on missing ratings" },
  { fn: "CochranQTest", when: (c) => throwsWith(c, /at least two complete rows/), reason: "D1423: with a column missing no row is complete: DescTools gives NaN; rStats.js stops" },
];

describe("missing values in matrices against R (fuzz1351-na-matrix)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});

