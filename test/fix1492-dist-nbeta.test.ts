// Block F1 of 1.49.2: the noncentral F and beta with a second shape near 1e15, where df2 = Infinity is the limit.
import { describe, expect, it } from "vitest";
import { pf, df } from "../src/distributions/f.js";
import { pchisq, dchisq } from "../src/distributions/chisq.js";

describe("pf and df with ncp and a df2 near 1e16", () => {
  it("are the noncentral chi-squared's (their limit)", () => {
    for (const [x, m, n, ncp] of [[2, 10, 2.002e15, 10], [1.9, 10, 2.002e15, 10], [26, 40, 3e16, 1000], [1.25, 2, 2.002e15, 0.5], [3, 5, 5e15, 4]] as const) {
      expect(Math.abs(pf(x, m, n, { ncp }) - pchisq(m * x, m, { ncp }))).toBeLessThan(1e-9);
      expect(Math.abs(pf(x, m, n, { ncp, lowerTail: false }) - pchisq(m * x, m, { ncp, lowerTail: false }))).toBeLessThan(1e-9);
      expect(Math.abs(df(x, m, n, { ncp }) / (m * dchisq(m * x, m, { ncp })) - 1)).toBeLessThan(1e-6);
    }
  });
});
