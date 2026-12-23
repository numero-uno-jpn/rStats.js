// 1.49.2, review of multivariate and clustering (stage1 and second reading); R values: experiments/fix1492/C4/r1.out
import { describe, expect, it } from "vitest";
import * as mv from "../src/entries/multivariate.js";
import { setWarningHandler } from "../src/internal/warnings.js";

const X = [[1, 2], [2, 1], [1.5, 2.5], [5, 6], [6, 5.5], [5.5, 7], [3, 3], [2, 2]];
const g = ["a", "a", "a", "b", "b", "b", "a", "b"];

describe("kmeans", () => {
  it("null and the empty string are missing values, not 0", () => {
    for (const x of [[10, 11, null, 12, 30, 31], [10, 11, "", 12, 30, 31]]) expect(() => mv.kmeans(x as never, 2)).toThrow(/NA/);
    expect(() => mv.kmeans({ a: [10, null, 30, 31], b: [1, 2, 3, 4] } as never, 2)).toThrow(/NA/);
    expect(() => mv.kmeans([[1, null], [2, 2], [3, 3]] as never, 2)).toThrow(/NA/);
  });
});

describe("classIntervals", () => {
  it("dpih with an interquartile range of 0 is KernSmooth's error", () => {
    expect(() => mv.classIntervals([1, 1, 1, 1, 1, 1, 1, 1, 2], 3, { style: "dpih" })).toThrow(/scale estimate is zero/);
    expect(mv.classIntervals([1, 1, 1, 1, 1, 1, 1, 1, 2], 3, { style: "dpih", scalest: "stdev" }).brks.length).toBeGreaterThan(1);
  });
  it("leaves infinite values out, as classInt", () => {
    const x = [1, 2, 3, 4, 5, Infinity];
    const sd = mv.classIntervals(x, 3, { style: "sd" });
    [-0.1622776602, 1.4188611699, 3, 4.5811388301, 6.1622776602].forEach((v, i) => expect(sd.brks[i]!).toBeCloseTo(v, 9));
    expect(sd.warnings).toContain("var has infinite values, omitted in finding classes");
    expect(mv.classIntervals(x, 3, { style: "fisher" }).brks).toEqual([1, 1.5, 3.5, 5]);
    expect(mv.classIntervals([-Infinity, 1, 2, 3, 4, 5], 2, { style: "equal" }).brks).toEqual([1, 3, 5]);
  });
  it("equal classes of a range beyond the largest number", () => {
    expect(mv.classIntervals([-1.7e308, 0, 1, 1.7e308], 2, { style: "equal" }).brks).toEqual([-1.7e308, 0, 1.7e308]);
  });
  it("a negative iqrMult is an error", () => expect(() => mv.classIntervals([1, 2, 3, 40], 2, { style: "box", iqrMult: -1 })).toThrow(/iqrMult/));
  it("a sample with fewer values than classes is an error", () => {
    const x = Array.from({ length: 12 }, (_, i) => i + 1);
    for (const style of ["fisher", "jenks"] as const) expect(() => mv.classIntervals(x, 6, { style, largeN: 5, sampProp: 0.1 })).toThrow(/sampProp/);
  });
});

describe("lda", () => {
  it("CV with an unused declared class: one column per class of the rows", () => {
    for (const options of [{ levels: { grouping: ["z", "a", "b"] } }, { groupLevels: ["z", "a", "b"] }]) {
      const p = mv.lda(X, g, { CV: true, ...options }).posterior;
      expect(p.cols).toEqual(["a", "b"]);
      expect(p.values.every((row) => row.length === 2)).toBe(true);
    }
  });
  it("ldaPredict takes new data as named columns", () => {
    const fit = mv.lda("g ~ x + y", { g, x: X.map((r) => r[0]!), y: X.map((r) => r[1]!) });
    expect(mv.ldaPredict(fit, { newdata: { x: [1, 6], y: [2, 6] } as never }).class).toEqual(["a", "b"]);
    expect(() => mv.ldaPredict(fit, { newdata: { x: [1] } as never })).toThrow(/"y"/);
  });
  it("a row without a class is reported as left out", () => {
    const gg = g.slice() as (string | null)[]; gg[6] = null;
    const u = mv.lda(X, gg as string[]).dataUsage!;
    expect(u.nUsed).toBe(7);
  });
});

describe("isoMDS", () => {
  it("takes a square matrix", () => {
    const d = [[0, 3, 4, 5], [3, 0, 5, 4], [4, 5, 0, 3], [5, 4, 3, 0]];
    expect(mv.isoMDS(d)).toEqual(mv.isoMDS(mv.asDist(d)));
  });
});

describe("ckmeans with weights of 0", () => {
  it("has finite centres, sums of squares and BIC", () => {
    for (const [x, k, y] of [[[1, 2, 3, 10, 11, 100], 3, [1, 1, 1, 1, 1, 0]], [[989, 680, 822, 766], 3, [0, 2, 3, 0]]] as const) {
      for (const estimateK of ["BIC", "BIC 3.4.12"] as const) {
        const f = mv.ckmeans(x, k, { y, estimateK });
        expect([...f.centers, f.totWithinss, ...f.bic.map((b) => b.bic)].every(Number.isFinite)).toBe(true);
      }
    }
  });
  it("all weights 0 is an error", () => expect(() => mv.ckmeans([1, 2, 3], 2, { y: 0 })).toThrow(/positive weight/));
});

describe("naiveBayesPredict", () => {
  const fit = mv.naiveBayes([[1, 10], [2, 11], [3, 12], [11, 30], [12, 31], [13, 33]], ["a", "a", "a", "b", "b", "b"]);
  it("warns of a predictor missing from a matrix, as from a data frame", () => {
    const seen: string[] = [];
    const previous = setWarningHandler((message) => { seen.push(message); });
    try { expect(mv.naiveBayesPredict(fit, [[2], [12]])).toEqual(["a", "b"]); } finally { setWarningHandler(previous); }
    expect(seen.join()).toMatch(/Type mismatch.*'V2'/);
  });
  it("refuses columns or rows of unequal length", () => {
    expect(() => mv.naiveBayesPredict(fit, { V1: [2, 12], V2: [11] })).toThrow(/equal lengths/);
    expect(() => mv.naiveBayesPredict(fit, [[2, 11], [12]])).toThrow(/same length/);
  });
});

describe("caCoord and dist", () => {
  it("caCoord without dim gives the dimensions ca kept", () => {
    const fit = mv.ca([[10, 3, 2, 6], [2, 12, 3, 2], [3, 4, 14, 3], [4, 2, 5, 11]], { nd: 2 });
    const c = mv.caCoord(fit);
    expect((c.rows as { cols: string[] }).cols).toEqual(["Dim1", "Dim2"]);
  });
  it("dist takes typed arrays", () => {
    expect(mv.dist(Float64Array.of(1, 2, 4) as never)).toEqual(mv.dist([1, 2, 4]));
    expect(mv.dist([Float64Array.of(1, 2), Float64Array.of(3, 4)] as never)).toEqual(mv.dist([[1, 2], [3, 4]]));
  });
});

describe("mjca", () => {
  it("rowdist is the chi-square distance of the row, and the row inertias add up to the total", () => {
    const rows = ["axu", "axv", "byu", "byv", "cxw", "cyw", "ayu", "bxw", "axu"].map((r) => [...r]);
    const n = rows.length;
    const f = mv.mjca({ rows: null, cols: ["A", "B", "C"], values: rows }, { lambda: "indicator" });
    // by hand: the squared distance of an indicator row is sum(n / n_j) / Q - 1 over its categories
    const count = (j: number, v: string): number => rows.filter((r) => r[j] === v).length;
    rows.forEach((r, i) => expect(f.rowdist![i]).toBeCloseTo(Math.sqrt(r.reduce((s, v, j) => s + n / count(j, v), 0) / 3 - 1), 12));
    expect(f.rowdist![0]).toBeCloseTo(Math.sqrt(1.1), 12);
    // the total inertia of the indicator matrix is (J - Q) / Q
    expect(f.rowinertia!.reduce((a, b) => a + b, 0)).toBeCloseTo((8 - 3) / 3, 12);
  });
});
