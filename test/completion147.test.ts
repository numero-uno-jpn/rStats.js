// The fixes of 1.47.0's completion (briefs/w147/completion-plan.ja.md, W1): known defects left from earlier versions.
import { describe, expect, it } from "vitest";
import { qccGroups } from "../src/index.js";

describe("qccGroups with every sample label missing (1.46.0's finding)", () => {
  it("is an error, as R's (before: an empty result)", () => {
    expect(() => qccGroups([10, 20, 30], [NaN, NaN, NaN])).toThrow(/every sample label is missing/);
    expect(() => qccGroups([10, 20], [null as unknown as number, null as unknown as number])).toThrow(RangeError);
  });
  it("one label left keeps working", () => {
    expect(qccGroups([10, 20, 30], [NaN, 1, NaN]).names).toEqual(["1"]);
  });
});

describe("dnbinom with mu when size + x loses x (the glm.nb review's candidate)", () => {
  it("is the Poisson's to O(1/size): -116.04819318290696 (R: +5e-101, not a log probability)", async () => {
    const { dnbinom, dpois } = await import("../src/index.js");
    const v = dnbinom(1e100, 1e300, { mu: 1e100, log: true }) as number;
    expect(v).toBeCloseTo(-116.04819318290696, 10);
    expect(v).toBe(dpois(1e100, 1e100, { log: true }) as number);
    expect(dnbinom(1e100, 1e300, { mu: 1e100 })).toBe(Math.exp(v));
  });
});

describe("glmnet's multinomial intercepts sum to 0, as R's (the 1.45.1 review's finding)", () => {
  // R glmnet 4.x at thresh 1e-14 (experiments/w147/w1/02-glmnet.txt): a0 = -0.98627968627877705, 0.3185655410025145,
  // 0.66771414527626272; the coefficients are R's optimum to about 2e-5 (R's own default thresh 1e-7 is 4e-4 from it)
  const X = [[0.5, 1.0], [1.2, -0.4], [-0.3, 0.8], [2.1, 0.3], [0.7, -1.2], [-1.1, 0.6], [1.8, -0.7], [0.2, 1.5], [-0.6, 0.1], [1.4, -0.9], [0.9, 0.4], [-0.2, 1.1]];
  const y = ["a", "b", "c", "a", "b", "c", "a", "b", "c", "a", "b", "c"];
  it("the intercepts", async () => {
    const { glmnet } = await import("../src/entries/regression.js");
    const f = glmnet(X, y, { family: "multinomial", lambda: [0.05] }) as unknown as { a0: number[][] };
    const a0 = f.a0.map((r) => r[0]!);
    expect(Math.abs(a0[0]! + a0[1]! + a0[2]!)).toBeLessThan(1e-14);
    [-0.98627968627877705, 0.3185655410025145, 0.66771414527626272].forEach((v, k) => expect(Math.abs(a0[k]! - v)).toBeLessThan(5e-5));
  });
});
