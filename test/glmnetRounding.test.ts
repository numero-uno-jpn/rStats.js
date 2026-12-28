// glmnet by covariance updates: collinear columns of size 1e-9, where the running gradient went on within its rounding (1.52.0)
import { describe, expect, it } from "vitest";
import { rnorm, setSeed } from "../src/index.js";
import { glmnet } from "../src/entries/regression.js";

describe("glmnet with collinear columns", () => {
  it("converges whatever the unit of the columns", () => {
    setSeed(11);
    for (let k = 0; k < 12; k++) {
      const x = Array.from({ length: 63 }, () => { const z = rnorm(1)[0]!; return Array.from(rnorm(3), (v) => (z + 0.05 * v) * 1e-9); }), e = rnorm(63), y = x.map((r, i) => r[0]! * 1e9 + e[i]!);
      const o = { standardize: false, nlambda: 8 }, small = glmnet(x, y, o), usual = glmnet(x.map((r) => r.map((v) => v * 1e9)), y, o);
      expect(usual.converged.every(Boolean)).toBe(true);
      expect(small.converged.every(Boolean)).toBe(true);
    }
  });
});
