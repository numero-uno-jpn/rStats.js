import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("arima", () => {
  it("G2", () => {
    expect(() => T.arima([1, 2, 3, 4, 5, 6, 7, 8], { order: [0, 0, 0], xreg: [[1, 2, 3, 4]] })).toThrow(
      /lengths of 'x' and 'xreg' do not match/,
    );
    expect(() => T.arima([1, 2, 3, 4], { order: [0, 0, 0], xreg: [[1, 2, 3, 4, 5, 6, 7, 8]] })).toThrow(
      /lengths of 'x' and 'xreg' do not match/,
    );
  });

  it("H1", () => {
    const lh = [2.4, 2.4, 2.4, 2.2, 2.1, 1.5, 2.3, 2.3, 2.5, 2.0, 1.9, 1.7, 2.2, 1.8, 3.2, 3.2, 2.7, 2.2, 2.2, 1.9, 1.9, 1.8, 2.7, 3.0, 2.3, 2.0, 2.0, 2.9, 2.9, 2.7, 2.7, 2.3, 2.6, 2.4, 1.8, 1.7, 1.5, 1.4, 2.1, 3.3, 3.5, 3.5, 3.1, 2.6, 2.1, 3.4, 3.0, 2.9];
    expect(() => T.arima(lh, { order: [1, 0, 0], method: "CSS" })).not.toThrow();
    expect(() => T.arima(lh, { order: [1, 0, 0], method: "css" as never })).toThrow(
      /'arg' should be one of "CSS-ML", "ML", "CSS"/,
    );
  });
});
