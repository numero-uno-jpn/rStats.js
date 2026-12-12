import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("match.arg option validation", () => {
  it("H3", () => {
    const y = [0, 2, 0, 0, 3, 0, 0, 0, 1, 0, 0, 4];
    expect(() => T.croston(y, { type: "sba " as never })).toThrow(/'arg' should be one of "croston", "sba", "sbj"/);
  });

  it("H4", () => {
    const e1 = [1.2, -0.8, 0.5, 2.1, -1.3, 0.7, 1.9, -0.4];
    const e2 = [0.9, 1.1, -0.6, 1.4, 0.2, -1.8, 0.8, 1.1];
    expect(() => T.dmTest(e1, e2, { h: 1, alternative: "two.sided " as never })).toThrow(/'arg' should be one of "two.sided", "less", "greater"/);
  });

  it("H5", () => {
    const y = [1.5, 2.1, 2.4, 3.0, 3.6, 4.1, 4.8, 5.2, 5.9, 6.4, 7.1, 7.6, 8.3, 8.8, 9.5, 10.1];
    expect(() => T.ndiffs(y, { test: "kpss " as never })).toThrow(/'arg' should be one of "kpss", "adf", "pp"/);
  });

  it("H6", () => {
    const y = [112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118, 115, 126];
    expect(() => T.ets(y, { ic: "bic " as never })).toThrow(/'arg' should be one of "aicc", "aic", "bic"/);
  });
});
