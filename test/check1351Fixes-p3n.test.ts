// Regression tests of the rStats.js changes of 1.35.1 P3n (qcc's sizes given with a matrix and the np chart with a
// center given, the owner's decisions of 2026-12-05; the tests area's group A on covering arrays;
// experiments/check1351-p3n-log.md). Each expected value is R's output, with the file it comes from.
import { describe, expect, it } from "vitest";
import { cusum, ewma, qcc } from "../src/descriptive/qcc.js";
import { grubbsTest } from "../src/entries/tests.js";
import { pairwise } from "../src/meta/netmeta.js";

const close = (got: readonly number[], want: readonly number[], tol: number): void => {
  expect(got.length).toBe(want.length);
  got.forEach((g, i) => expect(Math.abs(g - want[i]!), `[${i}] ${g} vs ${want[i]}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(want[i]!))));
};

describe("1.35.1 P3n fixes", () => {
  // experiments/check1351-p3n-qcc-sizes1.txt (R prints 7 significant digits)
  const m = [[1, 3], [2, 5], [4, 4], [3, 7], [2, 2]];
  it("qcc uses the sizes given with a matrix in the center, sigma and limits (NEW-qcc-3), as qcc", () => {
    // rStats.js ignored them before (the rows' numbers of values: sigma 1.595745, limits -0.0851 and 6.685)
    let q = qcc(m, { type: "xbar", sizes: 9 });
    expect(q.sizes).toEqual([9, 9, 9, 9, 9]);
    close([q.center as number, q.stdDev as number, ...q.limits.lcl, ...q.limits.ucl], [3.3, 0.6060606, 2.693939, 3.906061], 1e-6);
    q = qcc(m, { type: "xbar", sizes: [2, 3, 4, 5, 6] });
    close([q.center as number, q.stdDev as number], [3.375, 1.052948], 1e-6);
    close(q.limits.lcl, [1.141359, 1.551240, 1.795577, 1.962321, 2.085407], 1e-6);
    close(q.limits.ucl, [5.608641, 5.198760, 4.954423, 4.787679, 4.664593], 1e-6);
    const sds: Record<string, number> = { "UWAVE-SD": 1.435024, "MVLUE-R": 0.8138214, "MVLUE-SD": 1.231051, RMSDF: 1.721557 };
    for (const [method, sd] of Object.entries(sds)) close([qcc(m, { type: "xbar", sizes: [2, 3, 4, 5, 6], stdDev: method as never }).stdDev as number], [sd], 1e-6);
    q = qcc(m, { type: "R", sizes: [2, 3, 4, 5, 6] });
    close([q.center as number, q.stdDev as number, ...q.limits.ucl], [1.65, 1.052948, 4.342926, 4.456223, 4.429186, 4.379513, 4.328841], 1e-6);
    q = qcc(m, { type: "R", sizes: 4, confidenceLevel: 0.9 });
    close([q.stdDev as number, ...q.limits.lcl, ...q.limits.ucl], [0.8742108, 0.6639921, 3.1761473], 1e-6);
    q = qcc(m, { type: "S", sizes: 9 });
    close([q.center as number, q.stdDev as number, ...q.limits.lcl, ...q.limits.ucl], [1.272792, 1.31309, 0.3043664, 2.2412180], 1e-6);
    // a row with a missing value and sizes 3: the statistics are those of the values
    const m3 = [[1, 3, null], [2, 5, 6], [4, 4, 1], [3, 7, 2], [2, 2, 5]];
    q = qcc(m3, { type: "S", sizes: 3 });
    close([...q.statistics, q.center as number, q.stdDev as number, q.limits.ucl[0]!], [1.414214, 2.081666, 1.732051, 2.645751, 1.732051, 1.921146, 2.167782, 4.93383], 1e-6);
    // newdata: newsizes given are used; without them the rows' numbers of values (not sizes)
    q = qcc(m, { type: "xbar", sizes: 9, newdata: [[1, 3], [2, 5]] });
    close([q.limits.lcl[5]!, q.limits.ucl[5]!], [2.014351, 4.585649], 1e-6);
    q = qcc(m, { type: "xbar", sizes: 9, newdata: [[1, 3], [2, 5]], newsizes: 4 });
    close([q.limits.lcl[5]!, q.limits.ucl[5]!], [2.390909, 4.209091], 1e-6);
    q = qcc(m, { type: "xbar", newdata: [[1, 3], [2, 5]], newsizes: 4 });
    close([q.limits.lcl[5]!, q.limits.ucl[5]!], [0.90638298, 5.69361702], 1e-6);
    // sizes that are not counts are an error (qcc reads d2 at them as NA or at their integer part)
    expect(() => qcc(m, { type: "xbar", sizes: 3.2 })).toThrow(/positive integers/);
    expect(() => qcc(m, { type: "xbar", newdata: [[1, 3]], newsizes: 0 })).toThrow(/positive integers/);
    expect(() => qcc(m, { type: "xbar", sizes: [2, 3] })).toThrow(/one value per group/);
  });
  it("cusum and ewma of a matrix use the sizes given, as qcc", () => {
    let c = cusum(m, { sizes: 9 });
    close([c.stdDev, ...c.pos, ...c.neg], [0.6060606, 0, 0.490, 3.455, 11.370, 4.435, -5.935, -4.445, -0.480, 0, -5.935], 1e-6);
    c = cusum(m, { sizes: [2, 3, 4, 5, 6] });
    close([c.center, c.stdDev, ...c.pos], [3.375, 1.052948, 0, 0, 0.6871426, 3.6380336, 0], 1e-6);
    c = cusum(m, { sizes: 9, newdata: [[1, 3], [2, 5]], newsizes: 4 });
    close(c.pos, [0, 0.490, 3.455, 11.370, 4.435, 0, 0.160], 1e-6);
    let e = ewma(m, { sizes: 9 });
    close([...e.y, ...e.sigma], [3.04, 3.132, 3.3056, 3.64448, 3.315584, 0.04040404, 0.05174242, 0.05784414, 0.06143200, 0.06362214], 1e-6);
    e = ewma(m, { sizes: 9, newdata: [[1, 3], [2, 5]], newsizes: 4 });
    close(e.sigma.slice(5), [0.09747765, 0.09876389], 1e-6);
    e = ewma(m, { newdata: [[1, 3], [2, 5]], newsizes: 4 });
    close(e.sigma, [0.2256724, 0.2890017, 0.3230821, 0.3431218, 0.3553545, 0.2566566, 0.2600432], 1e-6);
  });

  // experiments/check1351-p3n-qcc-np1.txt (15 significant digits)
  it("the np chart with unequal sizes and a center given keeps the center and takes pbar = mean(center / n_i) (NEW-qcc-27)", () => {
    // rStats.js took the center as that of the first group (p = center / n_1, the centers n_i p) before
    const x = [29, 6, 6, 5], n = [60, 47, 57, 40];
    let q = qcc(x, { type: "np", sizes: n, center: 8 });
    expect(q.center).toBe(8);
    close([...q.limits.lcl, ...q.limits.ucl], [0, 0.441492866457192, 0, 1.027041283197807, 16.540095426828763, 15.558507133542808, 16.323855381034345, 14.972958716802193], 1e-12);
    close(q.stdDev as number[], [3.23707615805630, 2.86501051915944, 3.15511155910590, 2.64306161525563], 1e-12);
    expect(q.violations.beyondLimits).toEqual([1]);
    q = qcc(x, { type: "np", sizes: n, center: 0.96, nsigmas: 2 });
    close([...q.limits.lcl, ...q.limits.ucl], [0, 0, 0, 0, 3.09225324817595, 2.84717462526557, 3.03826339010219, 2.70097748680770], 1e-12);
    q = qcc(x, { type: "np", sizes: n, center: 8, confidenceLevel: 0.9 });
    expect([...q.limits.lcl, ...q.limits.ucl]).toEqual([5, 4, 5, 3, 15, 12, 14, 10]);
    q = qcc(x, { type: "np", sizes: n, center: 0.96, confidenceLevel: 0.939 });
    // experiments/check1351-p3e-qcc-probe2.txt
    expect([...q.limits.lcl, ...q.limits.ucl]).toEqual([0, 0, 0, 0, 3, 3, 3, 3]);
    // newdata: pbar over the sizes of data and newdata, the center line at the value for both
    q = qcc(x, { type: "np", sizes: n, center: 8, newdata: [3, 9], newsizes: [30, 90] });
    close([...q.limits.lcl, ...q.limits.ucl], [0, 0.336824060213401, 0, 0.930481042930781, 1.877616990642387, 0, 16.658357085876141, 15.663175939786599, 16.439122587995417, 15.069518957069219, 14.122383009357613, 18.604278435603828], 1e-12);
    q = qcc(x, { type: "np", sizes: n, center: 8, confidenceLevel: 0.9, newdata: [3, 9], newsizes: [30, 90] });
    expect([...q.limits.lcl, ...q.limits.ucl]).toEqual([5, 4, 5, 3, 2, 9, 15, 12, 14, 11, 9, 21]);
    // equal sizes of data, newsizes that differ: the same rule
    q = qcc(x, { type: "np", sizes: 50, center: 8, newdata: [3, 9], newsizes: [30, 90] });
    close([...q.limits.lcl, ...q.limits.ucl], [0.108388576203367, 0.108388576203367, 0.108388576203367, 0.108388576203367, 1.887184076179087, 0, 15.891611423796633, 15.891611423796633, 15.891611423796633, 15.891611423796633, 14.112815923820913, 18.587707757373906], 1e-12);
    // the std.dev given is reported but the limits follow from the center
    q = qcc(x, { type: "np", sizes: n, center: 8, stdDev: 2 });
    expect(q.stdDev).toBe(2);
    close(q.limits.ucl, [16.540095426828763, 15.558507133542808, 16.323855381034345, 14.972958716802193], 1e-12);
    q = qcc([9, 10, 11, 12, 13, 14, 15, 16], { type: "np", sizes: [60, 60, 57, 40, 60, 60, 57, 40], center: 8 });
    close([q.limits.lcl[3]!, q.limits.ucl[0]!, q.limits.ucl[2]!, q.limits.ucl[3]!], [1.1925777837777, 16.3373554467154, 16.1262488918708, 14.8074222162223], 1e-12);
    expect(q.violations).toEqual({ beyondLimits: [8], violatingRuns: [7, 8] });
  });

  // experiments/check1351-p3n-grubbs1.txt
  it("grubbsTest tests the value farthest from the mean (the highest on a tie), and opposite the other end", () => {
    // rStats.js took the highest always (and the lowest with opposite): G 0.5 and p 1 here, where R's G is 1.5
    let t = grubbsTest([0, 0, 0, -1.9073486328125e-06]);
    expect(t.statistic[0]).toBeCloseTo(1.5, 14);
    expect(t.alternative).toBe("lowest value -1.9073486328125e-06 is an outlier");
    t = grubbsTest([-10, 1, 2, 3]);
    expect(t.statistic[0]).toBeCloseTo(1.4863010829205867, 14);
    expect(t.statistic[1]).toBeCloseTo(0.018181818181818184, 14);
    expect(t.pValue).toBeCloseTo(0.018265222772551049, 12);
    t = grubbsTest([-10, 1, 2, 3], { opposite: true });
    expect(t.statistic[0]).toBeCloseTo(0.66057825907581635, 14);
    expect(t.alternative).toBe("highest value 3 is an outlier");
    t = grubbsTest([1, 2, 3, 10], { opposite: true });
    expect(t.alternative).toBe("lowest value 1 is an outlier");
    // a tie of the distances: the highest
    expect(grubbsTest([1, 2, 3, 4]).alternative).toBe("highest value 4 is an outlier");
    expect(grubbsTest([1, 2, 3, 4], { opposite: true }).alternative).toBe("lowest value 1 is an outlier");
    // three values 1e-6 apart near 95.37: the lowest is the farther (R 1.0743004020314901, p 0.35845350336357473)
    t = grubbsTest([95.367431090354913, 95.36743187236786, 95.36743233299255]);
    expect(Math.abs(t.statistic[0] / 1.0743004020314901 - 1)).toBeLessThan(1e-8);
    expect(Math.abs(t.pValue / 0.35845350336357473 - 1)).toBeLessThan(1e-7);
    // the value in the alternative as R's as.character (15 significant digits)
    expect(t.alternative).toBe("lowest value 95.3674310903549 is an outlier");
    t = grubbsTest([-3, 1, 1, 1, 0.5], { twoSided: true });
    expect(t.pValue).toBeCloseTo(0.0040619576040645811, 14);
    expect(t.alternative).toBe("lowest value -3 is an outlier");
  });

  // experiments/fuzz1351-tests-htestApw.json (R's netmeta::pairwise)
  it("pairwise: binary data default to the risk ratio, infinite estimates and standard errors of 0 are NaN, the studies sorted", () => {
    // case 47: sm not given; rStats.js took the odds ratio (2.762 for A against B)
    let p = pairwise({ treat: ["A", "B", "D"], studlab: ["s1", "s1", "s1"], n: [32, 21, 44], event: [20, 2, 14] });
    expect(p.TE.map((v, i) => Math.abs(v - [1.8813716279177422, 0.67512867505726704, -1.2062429528604752][i]!) < 1e-14)).toEqual([true, true, true]);
    expect(p.seTE.map((v, i) => Math.abs(v - [0.68638979623895369, 0.25971387853039102, 0.70787163460775226][i]!) < 1e-14)).toEqual([true, true, true]);
    // case 8: an arm without events and incr 0: R's TE and seTE are NA
    p = pairwise({ treat: ["B", "D"], studlab: ["s1", "s1"], n: [54, 54], event: [0, 18] }, { sm: "OR", incr: 0 });
    expect([p.TE[0], p.seTE[0]]).toEqual([NaN, NaN]);
    // case 19: risk differences of arms without events: TE 0, seTE NA
    p = pairwise({ treat: ["A", "B", "C"], studlab: ["s1", "s1", "s1"], n: [18, 18, 18], event: [0, 0, 0] }, { sm: "RD", incr: 0 });
    expect(p.TE).toEqual([0, 0, 0]);
    expect(p.seTE).toEqual([NaN, NaN, NaN]);
    // case 35 (shortened): the studies in the order of their sorted labels
    p = pairwise({ treat: ["A", "D", "B", "D", "A", "C"], studlab: ["s1", "s1", "s10", "s10", "s2", "s2"], n: [58, 58, 58, 58, 58, 58], event: [3, 12, 12, 12, 12, 12] }, { sm: "OR" });
    expect(p.studlab).toEqual(["s1", "s10", "s2"]);
    // case 60: a negative incr is netmeta's error
    expect(() => pairwise({ treat: ["A", "C"], studlab: ["s1", "s1"], n: [12, 12], event: [4, 4] }, { sm: "RR", incr: -0.5 })).toThrow(/incr/);
  });
});
