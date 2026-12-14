// The findings held over from the GLM reviews of 1.44.3 (experiments/review1443-glm-triage.md), settled in 1.44.4 with
// designed inputs against R 4.6.2 (stats, ca, e1071): experiments/hold1444/probe1.R, probe2.R, probe3.R with their
// output (.out) and the same calls through rStats.js (compare1.mjs, compare2.mjs).
import { describe, expect, it } from "vitest";
import { ca, caSummary, naiveBayes, naiveBayesPredict } from "../src/entries/multivariate.js";
import { constrOptim, nlminb } from "../src/entries/numerics.js";
import { supsmu, tukeySmooth } from "../src/entries/smoothing.js";
import { setWarningHandler } from "../src/index.js";
import { cohenES } from "../src/entries/tests.js";
import { glm, glmResiduals } from "../src/entries/tests.js";
import { seq, solve } from "../src/entries/linalg.js";
import { ar, arima, cpgram, predictAr, predictArima } from "../src/entries/timeseries.js";

/** The warnings of a call (the handler put back afterwards) */
function warningsOf(f: () => unknown): string[] {
  const w: string[] = [];
  const previous = setWarningHandler((m) => w.push(m));
  try {
    f();
  } finally {
    setWarningHandler(previous);
  }
  return w;
}

describe("optim H1: constrOptim's value and barrier value", () => {
  const fq = (x: number[]) => (x[0]! - 2) ** 2 + 0.6, gq = (x: number[]) => [2 * (x[0]! - 2)];
  it("one outer iteration: value is f at par, the barrier of the last inner run (R)", () => {
    const r = constrOptim([0.5], fq, [[-1]], [-1.5], { grad: gq, outerIterations: 1 });
    expect(r.par[0]).toBeCloseTo(1.4999000327766907, 12);
    expect(r.value).toBeCloseTo(fq(r.par), 14);
    // R: barrier.value 0.00077107681598342914 (the slacks of the start, not of the end)
    expect(r.barrierValue).toBeCloseTo(0.00077107681598342914, 12);
  });
  it("to convergence (R: barrier.value -0.00014999997536402354)", () => {
    const r = constrOptim([0.5], fq, [[-1]], [-1.5], { grad: gq });
    expect(r.value).toBeCloseTo(fq(r.par), 14);
    expect(r.barrierValue).toBeCloseTo(-0.00014999997536402354, 12);
  });
});

describe("multivariate H3: caSummary with nd below the rank", () => {
  const tab4 = { rows: ["r1", "r2", "r3", "r4"], cols: ["c1", "c2", "c3", "c4"], values: [[20, 4, 2, 6], [5, 18, 7, 1], [3, 6, 25, 4], [4, 2, 3, 19]] };
  // R's summary(ca(tab4)) (all dimensions, two shown); summary(ca(tab4, nd = 2)) is an error in R
  const rowQlt = ["832", "655", "846", "917"], rowCor1 = ["366", "391", "568", "601"], rowCor2 = ["466", "264", "278", "316"];
  const colQlt = ["818", "591", "867", "945"];
  for (const nd of [2, undefined]) {
    it(`qlt and cor are shares of the point's whole inertia (nd ${nd})`, () => {
      const s = caSummary(nd === undefined ? ca(tab4) : ca(tab4, { nd }));
      const v = s.rows.values as unknown as string[][];
      expect(v.map((r) => r[2]!.trim())).toEqual(rowQlt);
      expect(v.map((r) => r[5]!.trim())).toEqual(rowCor1);
      expect(v.map((r) => r[8]!.trim())).toEqual(rowCor2);
      expect((s.columns.values as unknown as string[][]).map((r) => r[2]!.trim())).toEqual(colQlt);
    });
  }
  it("a supplementary row before the active ones does not shift their distances (GLM's diff review H1, a false alarm)", () => {
    const t = [[20, 4, 2, 6], [5, 18, 7, 1], [3, 6, 25, 4], [4, 2, 3, 19], [9, 9, 1, 2]];
    const qa = (caSummary(ca(t, { suprow: [1], nd: 2 })).rows.values as unknown as string[][]).slice(1).map((r) => r[2]!.trim());
    const qb = (caSummary(ca(t.slice(1), { nd: 2 })).rows.values as unknown as string[][]).map((r) => r[2]!.trim());
    expect(qa).toEqual(qb);
    expect(qa).toEqual(["842", "989", "997", "846"]);
  });
  it("every dimension kept: qlt 1000 (R)", () => {
    const v = caSummary(ca(tab4, { nd: 3 })).rows.values as unknown as string[][];
    expect(v.map((r) => r[2]!.trim())).toEqual(["1000", "1000", "1000", "1000"]);
  });
});

describe("optim G2: nlminb with an objective that is NaN during the run", () => {
  const f = (x: number[]) => (x[0]! > 3 ? NaN : (x[0]! - 4) ** 2);
  it("warns as R and does not report convergence", () => {
    const r = nlminb([0], f);
    // R: the warning "NA/NaN function evaluation", par 3, "false convergence (8)"
    expect(r.warnings).toEqual(["NA/NaN function evaluation"]);
    expect(r.convergence).toBe(1);
    expect(r.message).toBe("false convergence (8)");
  });
  it("an objective finite everywhere is unchanged", () => {
    const r = nlminb([0], (x) => (x[0]! - 4) ** 2);
    expect(r.warnings).toEqual([]);
    expect(r.convergence).toBe(0);
    expect(r.par[0]).toBeCloseTo(4, 6);
  });
});

describe("multivariate G2: naiveBayesPredict with a fitted predictor missing from newdata", () => {
  const d = { x1: [1, 2, 3, 7, 8, 9], x2: [5, 4, 6, 1, 2, 0], y: ["a", "a", "a", "b", "b", "b"] };
  const m = naiveBayes("y ~ x1 + x2", d);
  const W = "Type mismatch between training and new data for variable 'x2'. Did you use factors with numeric labels for training, and numeric values for new data?";
  it("predicts from the others with R's warning", () => {
    let raw: number[][] = [];
    expect(warningsOf(() => { raw = naiveBayesPredict(m, { x1: [2, 8] }, { type: "raw" }); })).toEqual([W]);
    // R: 1.522998e-08
    expect(raw[0]![1]).toBeCloseTo(1.522998e-8, 13);
    expect(warningsOf(() => naiveBayesPredict(m, { x1: [2, 8] }))).toEqual([W]);
  });
  it("no warning when every predictor is there", () => {
    expect(warningsOf(() => naiveBayesPredict(m, { x1: [2, 8], x2: [5, 1] }))).toEqual([]);
  });
});

describe("smoothing G4: tukeySmooth kind 3 at n = 3 applies Tukey's end-point rule", () => {
  it("as kind 3R and Tukey's rule (R reads the left end against 0: experiments/hold1444/probe2.out)", () => {
    // [x, rStats.js, R]
    const cases: [number[], number[], number[]][] = [
      [[5, 1, 1], [1, 1, 1], [3, 1, 1]],
      [[105, 101, 101], [101, 101, 101], [105, 101, 101]],
      [[1, 1, 5], [1, 1, 1], [1, 1, 1]],
      [[4, 1, 3], [3, 3, 3], [4, 3, 3]],
      [[1, 2, 3], [1, 2, 3], [2, 2, 2]],
    ];
    for (const [x, want] of cases) expect(tukeySmooth(x, { kind: "3" }).y).toEqual(want);
    // shifting the data shifts the result
    expect(tukeySmooth([105, 101, 101], { kind: "3" }).y).toEqual(tukeySmooth([5, 1, 1], { kind: "3" }).y.map((v) => v + 100));
    // the same as kind 3R at n = 3 here
    for (const [x] of cases) expect(tukeySmooth(x, { kind: "3" }).y).toEqual(tukeySmooth(x, { kind: "3R" }).y);
  });
});

describe("3: a null positional argument is R's NA, an error (it was the default or gave nothing)", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const N = null as any;
  const x = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4];
  it("cohenES's size and glmResiduals's type (optionalArgs)", () => {
    expect(() => cohenES("r", N)).toThrow("argument 'size' is null (R's NA)");
    expect(cohenES("r").size).toBe("small");
    const g = glm("y ~ x", { y: [1, 3, 2, 5, 4, 6, 8, 7], x: [1, 2, 3, 4, 5, 6, 7, 8] });
    expect(() => glmResiduals(g, N)).toThrow("argument 'type' is null (R's NA)");
    expect(glmResiduals(g).length).toBe(8);
  });
  it("seq's from, predictAr's and predictArima's horizon, solve's b", () => {
    expect(() => seq(N, 5)).toThrow("'from' must be a finite number");
    expect(seq(undefined, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(() => predictAr(ar(x), N)).toThrow("'n.ahead' is NA");
    expect(() => predictArima(arima(x, { order: [1, 0, 0] }), N)).toThrow("'n.ahead' is NA");
    expect(() => solve([[2, 0], [0, 4]], N)).toThrow("'b' is null (R's NA)");
  });
});

describe("GLM timeseries2b G1: supsmu with unit weights is supsmu without weights", () => {
  it("at x near 1e300 (the weighted path lacked the scaling of x)", () => {
    const x = [1e300, 1e300 + 1e297, 1e300 + 2e297, 1e300 + 3e297], y = [1, 2, 3, 4];
    const a = supsmu(x, y, { span: 0.5 }).y, b = supsmu(x, y, { span: 0.5, wt: [1, 1, 1, 1] }).y;
    for (let i = 0; i < 4; i++) expect(b[i]).toBeCloseTo(a[i]!, 10);
    expect(b[0]).toBeCloseTo(1, 10);
  });
  it("at ordinary x (R: 1.2 2.2 3.2 3.8 5.2 6.2 7.6 9 both ways, experiments/hold1444/probe4.out)", () => {
    const x = [1, 2, 3, 4, 5, 6, 7, 8], y = [2, 1, 4, 3, 6, 5, 8, 9];
    const want = [1.2, 2.2, 3.2, 3.8, 5.2, 6.2, 7.6, 9];
    for (const r of [supsmu(x, y, { span: 0.5 }).y, supsmu(x, y, { span: 0.5, wt: Array(8).fill(1) }).y]) r.forEach((v, i) => expect(v).toBeCloseTo(want[i]!, 12));
  });
});

describe("GLM timeseries2b H1: cpgram keeps the Fourier frequencies, the Nyquist left out (D1472, the user's decision)", () => {
  it("n = 7 keeps 3/7 and n = 8 leaves out 4/8 (R: the other way round)", () => {
    expect(cpgram([1, 3, 2, 5, 4, 6, 5]).freq).toEqual([0, 1 / 7, 2 / 7, 3 / 7]);
    expect(cpgram([1, 3, 2, 5, 4, 6, 5, 8]).freq).toEqual([0, 0.125, 0.25, 0.375]);
    // n = 5 and n = 10 as R
    expect(cpgram([1, 3, 2, 5, 4]).freq).toEqual([0, 0.2, 0.4]);
    expect(cpgram([1, 3, 2, 5, 4, 6, 5, 8, 7, 9]).freq.length).toBe(5);
  });
});
