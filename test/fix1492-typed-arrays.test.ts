// 1.49.2 (review r3 F2-F5, F11): a typed array in the place of a numeric array, and typed arrays as the rows of a
// matrix, give the result of plain arrays in every function. Table driven: each call is made with plain arrays, then
// again with one numeric array (also inside options and data frames) as a typed array at a time.
import { describe, expect, it } from "vitest";
import * as causal from "../src/entries/causal.js";
import * as descriptive from "../src/entries/descriptive.js";
import * as distributions from "../src/entries/distributions.js";
import * as linalg from "../src/entries/linalg.js";
import * as multivariate from "../src/entries/multivariate.js";
import * as numerics from "../src/entries/numerics.js";
import * as plot from "../src/entries/plot.js";
import * as regression from "../src/entries/regression.js";
import * as smoothing from "../src/entries/smoothing.js";
import * as tests from "../src/entries/tests.js";
import * as timeseries from "../src/entries/timeseries.js";

const R = { ...causal, ...descriptive, ...distributions, ...linalg, ...multivariate, ...numerics, ...plot, ...regression, ...smoothing, ...tests, ...timeseries };

type Call = [string, unknown[]];

const y = [10.1, 9.8, 10.3, 10.0, 9.7, 10.4, 12.5, 9.9, 10.2, 10.6, 9.5, 10.1];
const z = [4.2, 5.1, 3.9, 6.0, 5.5, 4.8, 7.1, 5.2, 4.4, 6.3, 3.8, 5.0];
const ints = [3, 5, 2, 8, 6, 4, 9, 7, 1, 10, 12, 11];
const g2 = ["a", "a", "a", "a", "a", "a", "b", "b", "b", "b", "b", "b"];
const bin = [0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1];
const series = Array.from({ length: 48 }, (_, i) => 20 + 0.3 * i + 3 * Math.sin((2 * Math.PI * i) / 12) + ((i * 37) % 11) / 7);
const mat = y.map((v, i) => [v, z[i]!, ints[i]!]);
const two = Array.from({ length: 32 }, (_, i) => [Math.sin(i), Math.cos(i * 2)]);
const ratings = [[1, 1, 2], [2, 2, 2], [1, 2, 1], [3, 3, 3], [1, 1, 1], [2, 3, 3]];
const model = { T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [1.2], P: [[2]], Pn: [[2]] };
const frame = { y: ints, x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], g: g2 };

const calls: Call[] = [
  ["cusum", [y]], ["ewma", [y]], ["qcc", [y, { type: "xbar.one" }]], ["qcc", [mat, { type: "xbar" }]],
  ["mqcc", [mat]], ["processCapability", [R.qcc(mat, { type: "xbar" }), [0, 14]]], ["paretoChart", [ints]], ["ewmaSmooth", [ints, y]],
  ["kappamFleiss", [ratings]], ["icc", [ratings]], ["specPgram", [two]], ["spectrum", [two]], ["spectrum", [y]],
  ["bs", [ints, { df: 4 }]], ["ns", [ints, { df: 3 }]], ["dist", [mat]], ["cmdscale", [mat.map((r) => mat.map((s) => Math.hypot(...r.map((v, k) => v - s[k]!))))]],
  ["isoMDS", [mat.map((r) => mat.map((s) => Math.hypot(...r.map((v, k) => v - s[k]!))))]], ["cor", [mat]], ["cov", [mat]], ["prcomp", [mat]],
  ["cancor", [mat, z.map((v) => [v])]], ["ca", [ratings]], ["varimax", [mat]], ["promax", [mat]],
  ["ansariTest", [y, z]], ["bartlettTest", [[y, z]]], ["corTest", [y, z]], ["varTest", [y, z]], ["wilcoxTest", [y, z]], ["runsTest", [bin]], ["grubbsTest", [y]],
  ["tamhaneT2Test", [y, g2]], ["tamhaneT2Test", [ints, bin]], ["TukeyHSD", [y, bin]], ["onewayTest", [y, bin]], ["qccGroups", [y, bin]], ["kruskalTest", [[y, z]]], ["tTest", [y, z]],
  ["acf", [series]], ["ccf", [series, series.slice().reverse()]], ["boxCox", [y, 0.5]], ["boxCoxLambda", [series, { frequency: 12 }]], ["boxTest", [y, { lag: 3 }]], ["invBoxCox", [y, 0.5]],
  ["diffinv", [y, { xi: [1] }]], ["dmTest", [y, z]], ["kpssTest", [series]], ["poTest", [series.map((v, i) => [v, v / 2 + (i % 3)])]], ["ndiffs", [series]], ["findfrequency", [series]],
  ["ets", [series]], ["ses", [series]], ["holt", [series]], ["meanf", [series]], ["naive", [series]], ["rwf", [series]], ["snaive", [series, { frequency: 12 }]], ["ma", [series, 4]],
  ["mstl", [series, { frequency: 12 }]], ["naInterp", [series]], ["tsclean", [series]], ["tsoutliers", [series]], ["arima0", [series, { order: [1, 0, 0] }]],
  ["kalmanLike", [y, model]], ["kalmanRun", [y, model]], ["kalmanSmooth", [y, model]], ["kalmanForecast", [3, model]], ["mvfft", [[y, z]]], ["fft", [y]],
  ["rma", [[0.1, 0.5, 0.3, 0.8, 0.2], [0.04, 0.09, 0.06, 0.16, 0.04]]], ["metareg", [R.metagen([0.1, 0.5, 0.3, 0.8, 0.2], [0.2, 0.3, 0.25, 0.4, 0.2]), [[1], [2], [3], [4], [5]]]],
  ["grad", [(p: readonly number[]) => p[0]! ** 2 + 3 * p[1]!, [1, 2]]], ["hessian", [(p: readonly number[]) => p[0]! ** 2 * p[1]!, [1, 2]]], ["jacobian", [(p: readonly number[]) => [p[0]! * p[1]!], [1, 2]]],
  ["optim", [[1, 2], (p: readonly number[]) => (p[0]! - 3) ** 2 + (p[1]! + 1) ** 2]], ["nlm", [(p: readonly number[]) => (p[0]! - 3) ** 2 + (p[1]! + 1) ** 2, [1, 2]]],
  ["nlminb", [[1, 2], (p: readonly number[]) => (p[0]! - 3) ** 2 + (p[1]! + 1) ** 2]],
  ["addmargins", [{ counts: [3, 5, 2, 8], dim: [2, 2] }]], ["propTable", [{ counts: [3, 5, 2, 8], dim: [2, 2] }]], ["marginTable", [{ counts: [3, 5, 2, 8], dim: [2, 2] }, 1]], ["tapply", [y, g2, (v: number[]) => v.length]],
  ["mean", [ints]], ["quantile", [y, [0.25, 0.5]]], ["rank", [y]], ["cumsum", [y]], ["diff", [y]], ["tabulate", [ints]], ["ecdf", [y]], ["density", [y]],
  ["dunif", [ints, { min: 0, max: 20 }]], ["dbinom", [ints, 12, 0.4]], ["dpois", [ints, 3]], ["plogis", [ints]], ["pgrubbs", [[1.5, 2], 10]], ["ptriang", [[0.2, 0.5], { a: 0, b: 1, c: 0.5 }]],
  ["split", [ints, g2]], ["lm", ["y ~ x", frame]], ["glm", ["y ~ x", frame, { family: "poisson" }]], ["rq", ["y ~ x", frame]],
  ["mcnemarTest", [[[10, 5], [3, 12]]]], ["mcnemarTest", [ints.map((v) => v % 2), bin]], ["kmeans", [mat, [mat[0]!, mat[3]!]]],
  ["numDEpi", [{ x1: bin, x2: [0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0] }, 0.8, 2]],
  ["powerCT", [{ time: ints, status: bin, group: g2.map((v) => (v === "a" ? "E" : "C")) }, 100, 100, 0.7]],
  ["glmnet", [mat, y]], ["cvGlmnet", [mat, y, { foldid: [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3] }]],
  ["blandAltmanRepeated", [y, z, [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4]]], ["tableOneSmd", [y, bin]],
  ["balTab", [bin, { a: y, b: ints }]], ["weightit", [bin, { a: y, b: ints }]],
];

const json = (v: unknown): string =>
  String(JSON.stringify(v, (_, x: unknown) => (typeof x === "number" && !Number.isFinite(x) ? `#${x}` : ArrayBuffer.isView(x) ? Array.from(x as Float64Array) : x instanceof Map ? [...x] : typeof x === "function" ? "fn" : x)));
const run = (name: string, args: unknown[]): string => {
  R.setSeed(1);
  return json((R as unknown as Record<string, (...a: unknown[]) => unknown>)[name]!(...args));
};
const isNumbers = (v: unknown): v is number[] => Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === "number");

/** The call's arguments with one numeric array (or one matrix's rows) typed, for each such place */
function* variants(v: unknown, path: string): Generator<[string, unknown]> {
  if (isNumbers(v)) {
    yield [`${path}:Float64Array`, Float64Array.from(v)];
    if (v.every((x) => Number.isInteger(x))) yield [`${path}:Int32Array`, Int32Array.from(v)];
  } else if (Array.isArray(v) && v.length > 0 && v.every(isNumbers)) {
    yield [`${path}:Float64Array rows`, v.map((r) => Float64Array.from(r))];
  } else if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) for (const [p, w] of variants(v[i], `${path}.${i}`)) yield [p, v.map((x, j) => (j === i ? w : x))];
  } else if (typeof v === "object" && v !== null && Object.getPrototypeOf(v) === Object.prototype && !("dataUsage" in v) && !("statistics" in v)) {
    for (const [k, x] of Object.entries(v)) for (const [p, w] of variants(x, `${path}.${k}`)) yield [p, { ...v, [k]: w }];
  }
}

describe("typed arrays give the results of plain arrays (1.49.2)", () => {
  it.each(calls)("%s", (name, args) => {
    const plain = run(name, args);
    for (let i = 0; i < args.length; i++) {
      for (const [label, w] of variants(args[i], String(i))) {
        expect(run(name, args.map((a, j) => (j === i ? w : a))), `${name} ${label}`).toBe(plain);
      }
    }
  }, 30_000);

  it("points of cmdscale (typed rows in a matrix object) are a matrix", () => {
    const points = R.cmdscale(R.dist([[1, 2], [4, 6], [0, 1], [5, 5]])).points;
    for (const name of ["dist", "cor", "cov", "prcomp"] as const) {
      expect(json((R[name] as (x: unknown) => unknown)(points))).toBe(json((R[name] as (x: unknown) => unknown)(points.values.map((r) => Array.from(r as ArrayLike<number>)))));
    }
    expect(() => R.isoMDS(points as never)).toThrow(/distance|matrix|square/);
  });

  it("a vectorised function gives a Float64Array for a typed array", () => {
    expect(R.dunif(Int32Array.from([1, 2]) as never, { min: 0, max: 4 })).toEqual(Float64Array.from([0.25, 0.25]));
    expect(R.pnorm(Float64Array.from([0]))).toEqual(Float64Array.from([0.5]));
  });
});
