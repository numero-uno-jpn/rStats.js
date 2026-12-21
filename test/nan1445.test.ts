// 1.44.5: a NaN number option is R's NA and an error in checkOptions, as a null one (experiments/nan1445-log.md). The
// contract audit's option-nan found 65 pairs of a function and an option where NaN silently became the default and 3
// where it failed inside; a few representatives here, with the NaN that keeps a meaning (NAN_OPTIONS).
import { describe, expect, it } from "vitest";
import { kmeans, naiveBayes, naiveBayesPredict } from "../src/entries/multivariate.js";
import { distSummary, qmvt } from "../src/entries/distributions.js";
import { metagen } from "../src/entries/tests.js";
import { ar, boxTest, specPgram } from "../src/entries/timeseries.js";
import { mad, ppoints } from "../src/entries/descriptive.js";
import { ksmooth } from "../src/entries/smoothing.js";
import { approx } from "../src/entries/numerics.js";

const x = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4];
const NA = (key: string, fn: string): string => `option '${key}' of ${fn} is NaN (R's NA)`;

describe("a NaN option is an error where it became the default", () => {
  it("naiveBayesPredict's eps and threshold (1.44.4's finding)", () => {
    const m = naiveBayes("y ~ x1", { x1: [1, 2, 3, 7, 8, 9], y: ["a", "a", "a", "b", "b", "b"] });
    expect(() => naiveBayesPredict(m, { x1: [2, 8] }, { eps: NaN })).toThrow(NA("eps", "naiveBayesPredict"));
    expect(() => naiveBayesPredict(m, { x1: [2, 8] }, { threshold: NaN })).toThrow(NA("threshold", "naiveBayesPredict"));
  });
  it("metagen's levels, boxTest's fitdf, ppoints' a, ksmooth's bandwidth, qmvt's maxpts", () => {
    expect(() => metagen([0.1, 0.3, 0.5], [0.1, 0.2, 0.15], { levelMa: NaN })).toThrow(NA("levelMa", "metagen"));
    expect(() => boxTest(x, { lag: 3, fitdf: NaN })).toThrow(NA("fitdf", "boxTest"));
    expect(() => ppoints(5, { a: NaN })).toThrow(NA("a", "ppoints"));
    expect(() => ksmooth([1, 2, 3, 4], [1, 3, 2, 4], { bandwidth: NaN })).toThrow(NA("bandwidth", "ksmooth"));
    expect(() => qmvt(0.5, 4, { corr: [[1, 0.5], [0.5, 1]], maxpts: NaN })).toThrow(NA("maxpts", "qmvt"));
  });
  it("where NaN failed inside: kmeans' nstart, specPgram's pad, ar's orderMax", () => {
    expect(() => kmeans([[1], [2], [8], [9]], 2, { nstart: NaN })).toThrow(NA("nstart", "kmeans"));
    expect(() => specPgram(x, { pad: NaN })).toThrow(NA("pad", "specPgram"));
    expect(() => ar(x, { orderMax: NaN })).toThrow(NA("orderMax", "ar"));
  });
});

describe("a NaN that keeps its meaning (NAN_OPTIONS)", () => {
  it("a distribution's parameter propagates; mad's centre gives NaN; approx's yleft is a value", () => {
    expect(distSummary("norm", { mean: 0, sd: NaN }).mean).toBeNaN();
    expect(mad([1, 2, 3, 4], { center: NaN })).toBeNaN();
    expect(approx([1, 2], [1, 2], { xout: [0, 1.5], yleft: NaN }).y).toEqual([NaN, 1.5]);
  });
});
