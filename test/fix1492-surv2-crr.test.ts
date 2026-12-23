import { describe, expect, it } from "vitest";
import { crr } from "../src/index.js";

const t = [31, 35, 2, 5, 20, 12, 26, 40, 11, 26, 23, 20, 5, 18, 1, 28, 35, 22, 11, 15];
const st = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 2, 1, 1, 1, 2, 1];
const x = [.578263, .691738, .509081, .00758536, .511708, .67922, .230737, .868821, .283313, .802497, .431635, .980848, 44.9029, .86946, .96571, .225612, .106178, .732152, .382778, .651014];

describe("crr: data whose full Newton step overshoots", () => {
  it("converges to the maximum found from a start near it", () => {
    const near = crr(t, st, x.map((v) => [v]), undefined, { init: [0.05] } as never);
    const fit = crr(t, st, x.map((v) => [v]));
    expect(near.converged).toBe(true);
    expect(fit.converged).toBe(true);
    expect(fit.coefficients[0]!).toBeCloseTo(near.coefficients[0]!, 6);
    expect(fit.loglik).toBeCloseTo(near.loglik, 8);
  });
});
