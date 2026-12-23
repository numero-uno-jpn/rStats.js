// 1.49.2, block C1: glm, glmNb, gee and svyglm (experiments/review2/stage2/models-glm.md G2-G10, again/models-glm.md)
import { describe, expect, it } from "vitest";
import { geeAnova, geeglm, geeQIC } from "../src/models/gee.js";
import { glm, glmPredict } from "../src/models/glm.js";
import { glmNb, glmNbAnova } from "../src/models/glmNb.js";
import { svyglm } from "../src/models/svyglm.js";

const near = (a: readonly number[], b: readonly number[], tol = 1e-8) => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => expect(Math.abs(v - b[i]!)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b[i]!))));
};

/** 60 clusters of waves 1, 2, 3; clusters 30-59 lack wave 2 */
function clusters(gaps: boolean) {
  const d = { y: [] as number[], x: [] as number[], id: [] as number[], w: [] as number[] };
  for (let c = 0; c < 60; c++) {
    for (const w of [1, 2, 3]) {
      if (gaps && c >= 30 && w === 2) continue;
      d.id.push(c);
      d.w.push(w);
      d.x.push(Math.sin(c * 2.1 + w));
      d.y.push(1 + Math.sin(c * 1.7) + 0.5 * Math.sin(c + w * 3.3) + (w === 2 ? Math.sin(c * 1.7) : 0) + Math.sin(c * 5 + w * w) * 0.4);
    }
  }
  return d;
}
/** The rows of each cluster in the reverse order */
const reversed = <T extends { id: number[] }>(d: T): T => {
  const order = d.id.map((_, i) => i).sort((a, b) => d.id[a]! - d.id[b]! || b - a);
  return Object.fromEntries(Object.entries(d).map(([k, v]) => [k, order.map((i) => (v as unknown[])[i])])) as T;
};

describe("geeglm unstructured goes by the waves", () => {
  it.each([false, true])("the order of the rows carries nothing (gaps: %s)", (gaps) => {
    const d = clusters(gaps);
    const options = { id: "id", waves: "w", corstr: "unstructured" as const };
    const a = geeglm("y ~ x", d, options);
    const b = geeglm("y ~ x", reversed(d), options);
    near(b.coefficients, a.coefficients);
    near(b.alpha, a.alpha);
  });
  it("alpha of a pair of waves is the moment of the clusters that have both", () => {
    const d = clusters(true);
    const fit = geeglm("y ~ 1", d, { id: "id", waves: "w", corstr: "unstructured" });
    const scale = fit.scale as unknown as number;
    const moment = (a: number, b: number) => {
      let s = 0, n = 0;
      for (let c = 0; c < 60; c++) {
        const at = (w: number) => d.id.findIndex((id, i) => id === c && d.w[i] === w);
        if (at(a) < 0 || at(b) < 0) continue;
        s += (d.y[at(a)]! - fit.coefficients[0]!) * (d.y[at(b)]! - fit.coefficients[0]!);
        n++;
      }
      return s / n / scale;
    };
    near(fit.alpha, [moment(1, 2), moment(1, 3), moment(2, 3)], 1e-3);
  });
  it("two rows of a cluster at one wave are an error", () => {
    expect(() => geeglm("y ~ 1", { y: [1, 2, 3, 5], id: [1, 1, 2, 2], w: [1, 1, 1, 2] }, { id: "id", waves: "w", corstr: "unstructured" })).toThrow(/distinct/);
  });
});

const n = 24;
const g = {
  y: Array.from({ length: n }, (_, i) => (Math.sin(i * 2.3) + (i % 3) * 0.6 > 0.5 ? "yes" : "no")),
  dose: Array.from({ length: n }, (_, i) => 1 + (i % 3)),
  x: Array.from({ length: n }, (_, i) => Math.cos(i)),
  id: Array.from({ length: n }, (_, i) => Math.floor(i / 3)),
};

describe("geeAnova keeps the levels of the fit", () => {
  it("on the response and on a predictor", () => {
    const coded = { ...g, y: g.y.map((v) => (v === "yes" ? 1 : 0)), dose: g.dose.map((v) => `d${v}`) };
    const a = geeAnova(geeglm("y ~ dose + x", g, { id: "id", family: "binomial", levels: { y: ["no", "yes"], dose: [1, 2, 3] } }));
    const b = geeAnova(geeglm("y ~ dose + x", coded, { id: "id", family: "binomial" }));
    expect(a.values).toEqual(b.values);
  });
  it("a reduced model of another response is an error", () => {
    const d = clusters(false);
    const full = geeglm("y ~ x", d, { id: "id" });
    const other = geeglm("y ~ 1", { ...d, y: d.y.map((v) => v + 1) }, { id: "id" });
    expect(() => geeAnova(full, other)).toThrow(/same response/);
  });
});

describe("geeQIC of the quasi and inverse gaussian families", () => {
  const d = { y: [1, 2, 4, 3, 6, 5, 8, 7], x: [1, 2, 3, 4, 5, 6, 7, 8], id: [1, 1, 2, 2, 3, 3, 4, 4] };
  const p = { ...d, y: [0, 1, 0, 1, 1, 0, 1, 1] };
  it.each([["quasipoisson", "poisson", d], ["quasibinomial", "binomial", p]] as const)("%s has the quasi-likelihood of %s", (quasi, family, data) => {
    const a = geeQIC(geeglm("y ~ x", data, { id: "id", family: quasi }));
    const b = geeQIC(geeglm("y ~ x", data, { id: "id", family }));
    expect([a.Q, a.QIC, a.QICu]).toEqual([b.Q, b.QIC, b.QICu]);
  });
  it("inverse gaussian: sum of 1/mu - y / (2 mu^2)", () => {
    const fit = geeglm("y ~ x", d, { id: "id", family: "inverse.gaussian", link: "log" });
    const q = d.y.reduce((s, y, i) => s + 1 / fit.fittedValues[i]! - y / (2 * fit.fittedValues[i]! ** 2), 0);
    near([geeQIC(fit).Q], [q]);
  });
});

describe("svyglm", () => {
  const x = [[1], [2], [NaN], [4], [5], [6], [7]];
  const y = [1, 3, 2, 5, 4, 7, 9];
  const weights = [1, 2, 1, 3, 1, 2, 1];
  const without = <T>(v: T[]) => v.filter((_, i) => i !== 2);
  it("a row with a missing value is as not there", () => {
    const a = svyglm(x, y, { weights });
    const b = svyglm(without(x), without(y), { weights: without(weights) });
    for (const k of ["coefficients", "se", "pValue"] as const) near(a[k], b[k]);
    expect(a.dfResidual).toBe(4);
    near([a.dispersion], [b.dispersion]);
  });
  it.each([["a multiple", (v: number) => 2 * v], ["a constant", () => 3]])("an aliased column (%s) is NaN and the rest as without it", (_, f) => {
    const x1 = [1, 2, 3, 4, 5, 6, 7];
    const a = svyglm(x1.map((v) => [v, f(v)]), y, { weights });
    const b = svyglm(x1.map((v) => [v]), y, { weights });
    expect(a.coefficients[2]).toBeNaN();
    expect(a.se[2]).toBeNaN();
    expect(a.dfResidual).toBe(b.dfResidual);
    near(a.se.slice(0, 2), b.se);
    near(a.pValue.slice(0, 2), b.pValue);
    near(a.vcov[1]!.slice(0, 2), b.vcov[1]!);
  });
});

describe("glm, glmNb", () => {
  it("strings as y of the matrix form need levels.y; booleans are 0 and 1", () => {
    const x = [1, 2, 3, 4, 5, 6];
    expect(() => glm(x, ["13", "31", "22", "40", "51", "61"] as unknown as number[], { family: "binomial" })).toThrow(/levels\.y/);
    const b = [false, true, false, true, true, true];
    expect(glm(x, b as unknown as number[], { family: "binomial" }).coefficients).toEqual(glm(x, b.map(Number), { family: "binomial" }).coefficients);
  });
  it("glmPredict: newoffset without newdata is an error", () => {
    const fit = glm([1, 2, 3, 4], [1, 2, 4, 7], { family: "poisson" });
    expect(() => glmPredict(fit, { newoffset: [1, 1, 1, 1] })).toThrow(/newdata/);
  });
  const x = Array.from({ length: 30 }, (_, i) => (i % 7) / 2);
  const y = x.map((v, i) => Math.round(Math.exp(1 + 0.5 * v) * (1 + 0.6 * Math.sin(i * 3.1))));
  it("glmNbAnova refuses fits of other responses or weights", () => {
    const one = glmNb("y ~ 1", { y: y.map((v, i) => v + (i % 5)) });
    const two = glmNb("y ~ x", { x, y });
    expect(() => glmNbAnova(one, two)).toThrow(/same response/);
    expect(() => glmNbAnova(glmNb("y ~ 1", { y }, { weights: y.map(() => 2) }), two)).toThrow(/prior weights/);
  });
});
