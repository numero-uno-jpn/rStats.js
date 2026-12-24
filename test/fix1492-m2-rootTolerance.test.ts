// K6 (experiments/fix1492/K/findings.md): the interval and estimate of the rank tests scale with the data.
import { describe, expect, it } from "vitest";
import { ansariTest } from "../src/htest/ansariTest.js";
import { wilcoxTest } from "../src/htest/wilcoxTest.js";
import { wilcoxTOST } from "../src/htest/tostExtra.js";

const x = [14, 17, 12, 19, 25, 21, 15, 30, 28, 11], y = [18, 24, 22, 31, 27, 29, 35, 20, 33, 26];
const times = (v: readonly number[], k: number) => v.map((t) => t * k);
const close = (got: readonly number[], want: readonly number[], tolerance: number) =>
  got.forEach((v, i) => expect(Math.abs(v - want[i]!), `${v} for ${want[i]}`).toBeLessThanOrEqual(tolerance * (Math.abs(want[i]!) + 0.1)));

describe("limits and estimate in other units", () => {
  const fine = { confInt: true, exact: false, tolRoot: 1e-10 } as const;
  const two = wilcoxTest(x, y, fine), one = wilcoxTest(x, fine);
  for (const k of [1e-3, 1e-6, 1e-9, 1e-200]) {
    it(`wilcoxTest and wilcoxTOST, x ${k}`, () => {
      for (const [got, want] of [[wilcoxTest(times(x, k), times(y, k), { confInt: true, exact: false }), two],
        [wilcoxTest(times(x, k), { confInt: true, exact: false }), one]] as const) {
        close(times([...got.confInt!], 1 / k), want.confInt!, 2e-3);
        // (integer data: the statistic is 0 on a whole interval between two differences, any point of which is a root)
        expect(Math.abs((got.estimate as number) / k - (want.estimate as number))).toBeLessThan(1);
      }
      const tost = wilcoxTOST(times(x, k), times(y, k), { eqb: 5 * k }).location;
      close(times([...tost.confInt], 1 / k), wilcoxTOST(x, y, { eqb: 5 }).location.confInt, 1e-2);
    });
  }
  it("a tolRoot of the caller is used as it is", () => {
    const r = wilcoxTest(times(x, 1e-6), times(y, 1e-6), { confInt: true, exact: false, tolRoot: 1e-4 });
    close(times([...r.confInt!], 1e6), [-24, 12], 1e-9);
  });
  it("ansariTest with samples in different units", () => {
    const a = x.map((v) => v - 19), b = y.map((v) => v - 26.5);
    const base = ansariTest(a, b, { confInt: true, exact: false }), small = ansariTest(times(a, 1e-6), b, { confInt: true, exact: false });
    close(times([...small.confInt!, small.estimate as number], 1e6), [...base.confInt!, base.estimate as number], 2e-3);
  });
});
