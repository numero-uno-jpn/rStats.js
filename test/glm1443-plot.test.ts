import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

// (G1, "n =" in the density plot's label, was a false alarm: R's label is "N = ...", the model's R code built its own
// string; reverted by Claude)
describe("plot distribution fixes", () => {
  it("G2: qqPlotData's axis labels as R's qqnorm", () => {
    const d = T.qqPlotData([3.1, 1.2, 5.5, 1.2, 9.0]);
    expect(d.meta.xLabel).toBe("Theoretical Quantiles");
    expect(d.meta.yLabel).toBe("Sample Quantiles");
    expect(d.layers.points.length).toBe(5);
  });
});