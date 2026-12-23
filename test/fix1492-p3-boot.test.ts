// bootTTOST paired, studentized intervals (review 4, ranks R1): a resample with a constant x or y has no correlation.
// Its 1 - r was NaN or ±Infinity by the last bit of the SD of the differences, so that the interval of a standardised
// difference, which has no unit, changed with the unit of the data.
import { describe, expect, it } from "vitest";
import { bootTTOST, setSeed } from "../src/index.js";
import { pairSpread } from "../src/htest/tTOST.js";

const run = (x: number[], y: number[], D: number): { smd: number[]; raw: number[] } => {
  setSeed(1);
  const r = bootTTOST(x.map((v) => v / D), y.map((v) => v / D), { eqb: 1 / D, paired: true, R: 999 }) as unknown as { smd: { confInt: number[] }; raw: { confInt: number[] } };
  return { smd: r.smd.confInt, raw: r.raw.confInt.map((v) => v * D) };
};

describe("bootTTOST paired: the unit of the data", () => {
  const x = [5, 3, 4, 2, 2, 4];
  const y = [1, 3, 3, 2, 1, 3];

  it.each([3, 7, 10, 100, 1000])("the interval of the standardised difference over %d", (D) => {
    const one = run(x, y, 1);
    const other = run(x, y, D);
    for (const k of [0, 1]) {
      expect(other.smd[k]).toBeCloseTo(one.smd[k]!, 8);
      expect(other.raw[k]).toBeCloseTo(one.raw[k]!, 8);
    }
  });

  it("a constant x or y: 1 - r is NaN, whether or not the SD of the differences equals the other SD to the bit", () => {
    for (const D of [1, 3, 7, 10, 100, 1000]) {
      const x = [2, 2, 2, 2].map((v) => v / D);
      const y = [1, 3, 4, 7].map((v) => v / D);
      const s = 2.5 / D;
      for (const sdif of [s, s * (1 + Number.EPSILON), s * (1 - Number.EPSILON)]) {
        expect(pairSpread(x, y, 0, s, sdif).oneMinusR).toBeNaN();
        expect(pairSpread(y, x, s, 0, sdif).oneMinusR).toBeNaN();
      }
    }
  });
});
