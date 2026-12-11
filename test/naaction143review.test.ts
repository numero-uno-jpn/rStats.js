// The fixes of the independent review of 1.43.0 (naAction), against R (experiments/na143-review-probe1.R ->
// experiments/na143-review-probe1.txt; values copied here, 10 digits).
import { describe, expect, it } from "vitest";
import { rq } from "../src/models/rq.js";
import { nls } from "../src/models/nls.js";
import { geeglm, geePredict } from "../src/models/gee.js";
import { glm, glmPredict } from "../src/models/glm.js";
import { naResid } from "../src/models/naAction.js";

const x = [1.2, 2.3, 3.1, 4.1, 5.0, 6.2, 7.1, 8.3, 9.0, 10.4];
const y = [2.0, 2.9, 4.2, 5.1, 6.4, 7.3, 7.9, 9.4, 10.1, 11.8];
const w = [1, 1, 1, 1, 0, 1, 1, 1, 1, 1];
const xn = x.map((v, i) => (i === 2 ? NaN : v));
const id = x.map((_, i) => Math.floor(i / 2) + 1);

function close(actual: ArrayLike<number>, expected: number[], tol = 1e-8): void {
  expect(actual.length).toBe(expected.length);
  Array.from(actual).forEach((v, i) => {
    if (Number.isNaN(expected[i]!)) expect(v, `[${i}]`).toBeNaN();
    else expect(Math.abs(v - expected[i]!), `[${i}] ${v} vs ${expected[i]}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(expected[i]!)));
  });
}

describe("rows of weight 0 are not rows left out for a missing value (rq, nls, geeglm)", () => {
  it("rq: only the row with a missing value is recorded, residuals padded as R's", () => {
    const fit = rq("y ~ x", { x: xn, y }, { weights: w, naAction: "exclude" });
    expect(fit.naAction).toEqual({ type: "exclude", omitted: [2], nInput: 10 });
    close(naResid(fit, fit.residuals as number[]) as number[], [0, -0.24647887324, NaN, 0.07746478873, 0.43943661972, 0.08873239437, -0.24929577465, 0, -0.02957746479, 0.21126760563], 1e-7);
    expect(rq("y ~ x", { x, y }, { weights: w }).naAction).toBeUndefined();
    const fail = rq("y ~ x", { x, y }, { weights: w, naAction: "fail" });
    close(Object.values(fail.coefficients) as number[], [0.7492957746, 1.0422535211], 1e-7);
  });
  it("nls: only the row with a missing value is recorded; fail does not throw for a weight 0", () => {
    const opts = { start: { a: 1, b: 1 }, weights: w };
    expect(nls("y ~ a + b * x", { x: xn, y }, { ...opts, naAction: "exclude" }).naAction).toEqual({ type: "exclude", omitted: [2], nInput: 10 });
    expect(nls("y ~ a + b * x", { x, y }, opts).naAction).toBeUndefined();
    close(Object.values(nls("y ~ a + b * x", { x, y }, { ...opts, naAction: "fail" }).coefficients), [0.7067686868, 1.05104607], 1e-6);
  });
  it("geeglm: only the row with a missing value is recorded; fail does not throw for a weight 0", () => {
    expect(geeglm("y ~ x", { x: xn, y, id }, { id: "id", weights: w, naAction: "exclude" }).naAction).toEqual({ type: "exclude", omitted: [2], nInput: 10 });
    expect(geeglm("y ~ x", { x, y, id }, { id: "id", weights: w }).naAction).toBeUndefined();
    expect(() => geeglm("y ~ x", { x, y, id }, { id: "id", weights: w, naAction: "fail" })).not.toThrow();
  });
});

describe("geePredict ignores the response column of new data (as glm's and lm's predictions)", () => {
  it("a missing response in new data does not make the prediction NaN", () => {
    const yc = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12];
    const g = geeglm("y ~ x", { x, y: yc, id }, { id: "id", family: "poisson" });
    const f = glm("y ~ x", { x, y: yc }, { family: "poisson" });
    const nd = { x: [1, 2], y: [NaN, 1] };
    const expected = glmPredict(f, { newdata: nd }).fit;
    close(geePredict(g, { newdata: nd }), expected, 1e-9);
    close(geePredict(g, { newdata: { x: [1, NaN] } }), [expected[0]!, NaN], 1e-9);
  });
});
