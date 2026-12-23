// 1.49.2, second reading of htest-2 H1 and H3: the standardised difference of paired data has no units, also where the
// pairs (of the data or of a resample) lie on a line or have equal differences
import { describe, expect, it } from "vitest";
import { setSeed } from "../src/index.js";
import { bootTTOST } from "../src/htest/tostExtra.js";
import { tTOST } from "../src/htest/tTOST.js";

const close = (a: number[], b: number[]): void => a.forEach((v, i) => (Number.isNaN(b[i]!) ? expect(v).toBeNaN() : expect(v).toBeCloseTo(b[i]!, 8)));

describe("bootTTOST, paired: the same interval in every unit", () => {
  it.each([
    [[51, 49, 56, 58, 60], [53, 52, 55, 61, 59]],
    [[5.1, 4.9, 5.6, 5.8, 6.0], [5.3, 5.2, 5.5, 6.1, 5.9]],
  ])("%s", (x, y) => {
    const run = (c: number) => {
      setSeed(1);
      const r = bootTTOST(x.map((v) => v * c), y.map((v) => v * c), { eqb: 5 * c, paired: true });
      return [r.smd.estimate, r.smd.se, ...r.smd.confInt];
    };
    const base = run(1);
    expect(base[1]!).toBeLessThan(100);
    for (const c of [3, 5, 100, 0.1]) close(run(c), base);
  });
});

describe("tTOST, paired, y = k x", () => {
  it.each(["z", "goulet", "t", "nct"] as const)("%s: the same in every unit", (smdCi) => {
    const x = [1, 2, 4, 7];
    const run = (c: number) => {
      const r = tTOST(x.map((v) => v * c), x.map((v) => v * 3 * c), { eqb: 100 * c, paired: true, smdCi });
      return [r.smd.estimate, r.smd.se, ...r.smd.confInt];
    };
    const base = run(1);
    // the limit at r = 1 of the standard error that is multiplied by sqrt(2 (1 - r)) is 0
    if (smdCi === "z" || smdCi === "goulet") expect(base[1]).toBe(0);
    for (const c of [3, 0.1, 7.3]) close(run(c), base);
  });
});
