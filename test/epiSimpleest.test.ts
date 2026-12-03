// epiR's epi.sssimpleestb and epi.sssimpleestc (1.35.0) against epiR (oracle/episimpleest.R): fractional sizes to
// 1e-14 and the rounded ones exactly, with and without N. Without N, epi.sssimpleestc uses N = 10^7 in its finite
// population formula (its values are those of N = 1e7 to 1e-14); rStats.js uses the infinite population, n = z² σ² /
// ε², 3.4e-6 relative above R's at n = 34.6, the same rounded sizes here.
import { describe, expect, it } from "vitest";
import { epiSssimpleestb, epiSssimpleestc } from "../src/index.js";
import { loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("epiSimpleest");

describe("epiSssimpleestb and epiSssimpleestc against R", () => {
  fixture.cases.forEach((c, index) => {
    const a = c.args as Record<string, string | boolean>;
    it(`#${index} ${a.fn} ${a.nfractional ? "fractional" : "rounded"}`, () => {
      const common = { ...(a.N !== undefined ? { N: num(a.N as string) } : {}), error: a.error as "relative" | "absolute", nfractional: a.nfractional as boolean, confLevel: num(a["conf.level"] as string) };
      const v = a.fn === "b"
        ? epiSssimpleestb(num(a.Py as string), num(a.epsilon as string), { ...common, se: num(a.se as string), sp: num(a.sp as string) })
        : epiSssimpleestc(num(a.xbar as string), num(a.sigma as string), num(a.epsilon as string), common);
      const e = num((c.expected as Record<string, string>).value!);
      if (a.fn === "c" && a.N === undefined) {
        const r = epiSssimpleestc(num(a.xbar as string), num(a.sigma as string), num(a.epsilon as string), { ...common, N: 1e7 });
        if (a.nfractional) {
          expect(Math.abs(r - e)).toBeLessThanOrEqual(1e-14 * e); // R's substitute N
          expect(v / e - 1).toBeGreaterThan(0);
          expect(v / e - 1).toBeLessThan(1e-5);
        } else expect([v, r]).toEqual([e, e]);
        return;
      }
      if (a.nfractional) expect(Math.abs(v - e)).toBeLessThanOrEqual(1e-14 * Math.max(1, e));
      else expect(v).toBe(e);
    });
  });
});
