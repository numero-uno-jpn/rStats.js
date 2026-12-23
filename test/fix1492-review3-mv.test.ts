// 1.49.2, third reading: multivariate (experiments/review3/multivariate.md; experiments/fix1492/J6).
import { describe, expect, it } from "vitest";
import { ca, ckmeans, classIntervals, isoMDS, kmeans, lda, ldaPredict, manova, mjca, naiveBayes, naiveBayesPredict } from "../src/entries/multivariate.js";

describe("manova", () => {
  it("MV1: as.numeric of a numeric response with a missing value is the response", () => {
    const y = [1.5, 10, 2, 3, 4, 12, 7, 8.5, null], z = [2, 1, 4, 3, 6, 5, 8, 2, 1], g = [..."aaaabbbbb"];
    const a = manova("cbind(as.numeric(y),z)~g", { y, z, g }), b = manova("cbind(y,z)~g", { y, z, g });
    expect(a.residualSSP).toEqual(b.residualSSP);
    // the sum of squares about the group means by hand: 80.375 (R: experiments/fix1492/J6/03-mv.txt)
    const rss = [[1.5, 10, 2, 3], [4, 12, 7, 8.5]].reduce((s, v) => { const m = v.reduce((p, q) => p + q, 0) / 4; return s + v.reduce((p, q) => p + (q - m) ** 2, 0); }, 0);
    expect(a.residualSSP[0]![0]).toBeCloseTo(rss, 10);
  });
});

describe("naiveBayes", () => {
  const X = [[1, 5], [2, NaN], [3, 7], [10, 8], [12, 9], [13, 12]], y = [..."aaabbb"];
  it("MV2: naAction applies to a matrix of predictors as to a data frame", () => {
    const cols = { V1: X.map((r) => r[0]!), V2: X.map((r) => r[1]!) };
    const a = naiveBayes(X, y, { naAction: "omit" }), b = naiveBayes(cols, y, { naAction: "omit" });
    expect(a.tables).toEqual(b.tables);
    expect((a.tables.V1 as unknown as { sd: number[] }).sd[0]).toBeCloseTo(Math.SQRT2, 14);
    expect(a.apriori).toEqual([2, 3]);
    expect(() => naiveBayes(X, y, { naAction: "fail" })).toThrow();
    // without it each variable skips its own missing values, as R's na.pass
    expect((naiveBayes(X, y).tables.V1 as unknown as { sd: number[] }).sd[0]).toBeCloseTo(1, 14);
  });
  it("MV4: the posterior does not depend on the unit of a predictor, however far the value from a class", () => {
    const x = [2.95e6, 3e6, 3.05e6, 3e6, 4e6, 5e6, 6e6, 5.2e6], k = [..."AAAABBBB"];
    for (const unit of [1, 1e6, 1e-6]) {
      const f = naiveBayes({ x: x.map((v) => v / unit) }, k), at = { x: [5e6 / unit] };
      expect(naiveBayesPredict(f, at)).toEqual(["B"]);
      expect(naiveBayesPredict(f, at, { type: "raw" })[0]![1]).toBeCloseTo(1, 12);
    }
    // the documented replacement where it is asked for, as e1071's (03-mv.txt: 0.99951615 for A)
    expect(naiveBayesPredict(naiveBayes({ x }, k), { x: [5e6] }, { type: "raw", threshold: 0.001 })[0]![0]).toBeCloseTo(0.99951615, 7);
  });
  it("MV8: a class without rows has the posterior 0; one with a single row is warned about", () => {
    const u = [1, 2, 3, 9, 8], g = [..."aaabb"];
    const f = naiveBayes({ u }, g, { levels: { y: ["a", "b", "z"] } }), h = naiveBayes({ u }, g);
    const p = naiveBayesPredict(f, { u: [9, 2] }, { type: "raw" });
    expect(p.map((r) => r.slice(0, 2))).toEqual(naiveBayesPredict(h, { u: [9, 2] }, { type: "raw" }));
    expect(p.map((r) => r[2])).toEqual([0, 0]);
  });
});

describe("classIntervals and ckmeans", () => {
  it("MV3: style \"fixed\" keeps its breaks when n would reach the number of distinct values", () => {
    const x = [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 3, 3];
    const f = classIntervals(x, undefined, { style: "fixed", fixedBreaks: [0, 2.5, 6] });
    expect(f.brks).toEqual([0, 2.5, 6]);
    expect(f.warnings).toEqual([]);
  });
  it("MV14: the multiples of style \"sd\" in any order give increasing breaks", () => {
    const x = [1, 5, 9, 12, 3, 20, 8];
    expect(classIntervals(x, 3, { style: "sd", sdM: [2, -1, 0] }).brks).toEqual(classIntervals(x, 3, { style: "sd", sdM: [-1, 0, 2] }).brks);
  });
  it("MV10: a value far below the others gives the best partition, as the mirrored data", () => {
    let s = 11;
    const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
    for (let trial = 0; trial < 20; trial++) {
      const x = Array.from({ length: 15 }, () => Math.round(u() * 1e4) / 100);
      const best = ckmeans(x, 3).totWithinss;
      for (const far of [-1e9, -1e12, 1e12]) expect(ckmeans([...x, far], 4).totWithinss / best).toBeCloseTo(1, 6);
      const b = classIntervals([...x, -1e12], 4, { style: "jenks" }).brks, m = classIntervals(x, 3, { style: "jenks" }).brks;
      expect(b.slice(2)).toEqual(m.slice(1));
    }
  });
  it("MV11: values of weight 0 do not change the number of clusters", () => {
    let s = 5;
    const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
    for (let trial = 0; trial < 100; trial++) {
      const x = Array.from({ length: 9 }, () => Math.round(u() * 300) / 10), w = x.map(() => 1 + Math.floor(3 * u()));
      if (new Set(w).size === 1) continue;
      const z = Array.from({ length: 5 }, () => Math.round(u() * 300) / 10);
      for (const estimateK of ["BIC", "BIC 3.4.12"] as const) {
        const a = ckmeans([...x, ...z], [1, 6], { y: [...w, 0, 0, 0, 0, 0], estimateK }), b = ckmeans(x, [1, 6], { y: w, estimateK });
        expect(a.size).toEqual(b.size);
      }
    }
  });
});

describe("mjca, lda, isoMDS, kmeans", () => {
  const a = [..."pqppqqppqp"], b = [..."uuvvuvuvvu"], c = [..."xyxyyxyxxx"];
  it("MV5: a supplementary column equal to an active one has its principal coordinates in the indicator analysis", () => {
    const rows = a.map((v, i) => [v, b[i]!, c[i]!, v]);
    const f = mjca({ cols: ["a", "b", "c", "s"], values: rows } as never, { lambda: "indicator", supcol: 4 });
    const at = (n: string): number => f.levelnames.indexOf(n);
    for (const l of ["p", "q"]) {
      f.colpcoord.values[at(`s:${l}`)]!.forEach((v, j) => expect(v).toBeCloseTo(Number(f.colpcoord.values[at(`a:${l}`)]![j]!), 10));
      f.colcor.values[at(`s:${l}`)]!.forEach((v, j) => expect(v).toBeCloseTo(Number(f.colcor.values[at(`a:${l}`)]![j]!), 10));
    }
    // and those of ca() of the indicator matrix with the column supplementary
    const Z = a.map((v, i) => [+(v === "p"), +(v === "q"), +(b[i] === "u"), +(b[i] === "v"), +(c[i] === "x"), +(c[i] === "y"), +(v === "p"), +(v === "q")]);
    const g = ca(Z, { supcol: [7, 8] });
    f.colpcoord.values[at("s:p")]!.slice(0, 2).forEach((v, j) => expect(Math.abs(Number(v))).toBeCloseTo(Math.abs(Number(g.colcoord.values[6]![j]!) * g.sv[j]!), 8));
  });
  it("MV6: a predictor named values is a column of newdata", () => {
    const g = [..."aaabbb"], v = [1, 2, 3, 6, 7, 9], b = [2, 1, 3, 3, 4, 2];
    const f = lda("g~values+b", { g, values: v, b }), h = lda("g~w+b", { g, w: v, b });
    expect(ldaPredict(f, { newdata: { values: [1, 6], b: [2, 3] } as never }).class).toEqual(ldaPredict(h, { newdata: { w: [1, 6], b: [2, 3] } as never }).class);
    expect(ldaPredict(f, { newdata: { values: [1, 6], b: [2, 3] } as never }).class).toHaveLength(2);
  });
  it("MV7: a variable constant within groups up to rounding is an error, as the constant one (R too)", () => {
    const g = [..."aaabbb"];
    expect(() => lda([[0.3, 1], [0.1 + 0.2, 2], [0.3, 3], [0.7, 2], [0.7, 4], [0.7, 3]], g)).toThrow(/constant within groups/);
    // whole numbers near 1e15 vary
    expect(lda([[1e15, 1], [1e15 + 2, 2], [1e15 + 1, 3], [1e15 + 5, 2], [1e15 + 6, 4], [1e15 + 8, 3]], g).svd.every(Number.isFinite)).toBe(true);
  });
  it("MV12: an asymmetric dissimilarity matrix is an error, as in sammon", () => {
    const p = [[1, 3], [4, 1], [2, 9], [8, 2], [5, 6], [7, 8], [3, 5]];
    const d = p.map((u) => p.map((v) => Math.hypot(u[0]! - v[0]!, u[1]! - v[1]!)));
    expect(isoMDS(d).stress).toBeLessThan(0.1);
    const e = d.map((r) => r.slice()); e[0]![5] = 20;
    expect(() => isoMDS(e)).toThrow(/symmetric/);
  });
  it("MV13: kmeans takes its centers as a typed array", () => {
    expect(kmeans([1, 2, 20, 21], Float64Array.from([1, 20]) as never).cluster).toEqual(kmeans([1, 2, 20, 21], [1, 20]).cluster);
  });
});
