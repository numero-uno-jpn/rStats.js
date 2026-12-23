// 1.49.2 (review r3 F10): metareg takes one moderator as a vector, as rma and rmaMv do.
import { describe, expect, it } from "vitest";
import { metagen, metareg, rma } from "../src/entries/tests.js";

const te = [0.1, 0.5, 0.3, 0.8, 0.2, 0.4];
const se = [0.2, 0.3, 0.25, 0.4, 0.2, 0.3];
const x = [1, 2, 3, 4, 5, NaN];

describe("metareg with a moderator vector", () => {
  const m = metagen(te, se);
  it("is the fit of the matrix of one column, and rma's", () => {
    const vector = metareg(m, x);
    const matrix = metareg(m, x.map((v) => [v]));
    expect(vector.beta.values).toEqual(matrix.beta.values);
    expect(vector.se).toEqual(matrix.se);
    expect(vector.warnings).toEqual(matrix.warnings);
    const direct = rma(te.slice(0, 5), se.slice(0, 5).map((s) => s * s), { method: "REML", mods: x.slice(0, 5) });
    expect(vector.beta).toEqual(direct.beta);
  });
  it("the wrong length is an error", () => {
    expect(() => metareg(m, [1, 2])).toThrow(/one row per study/);
  });
});
