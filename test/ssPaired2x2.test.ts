// ssizePaired2x2 (1.35.0): the smallest number of pairs reaching a power with the exact McNemar test, checked against
// exact2x2's powerPaired2x2 at every n (oracle/sspaired2x2.R): rStats.js's powers equal R's (to R's errbound, 1e-6, or
// 1e-12 with errbound 0), and the n found are those of R's sequences, for targets on and between the powers. R's
// powerPaired2x2 with errbound = 0 and pb > pc is wrong (0 at n = 6 where the mirror case, errbound 1e-12 and the
// default give 0.000729; experiments/feat135-diag3-mcnemar1.R): that case is checked against the mirror case's R
// sequence (pb and pc swapped, the default errbound, case #0).
import { describe, expect, it } from "vitest";
import { powerPaired2x2, ssizePaired2x2, type SsizePaired2x2Options } from "../src/index.js";
import { loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";
import { noteTime } from "./helpers/timing.js";

const fixture = loadAnovaFixture("ssPaired2x2");

describe("ssizePaired2x2 against R's powerPaired2x2 sequences", () => {
  fixture.cases.forEach((c, index) => {
    const a = c.args as Record<string, string | boolean>;
    it(`#${index}`, () => {
      const options: SsizePaired2x2Options = {
        ...(a["sig.level"] !== undefined ? { sigLevel: num(a["sig.level"] as string) } : {}),
        ...(a.alternative !== undefined ? { alternative: a.alternative as "one.sided" } : {}),
        ...(a.strict !== undefined ? { strict: a.strict as boolean } : {}),
        ...(a.errbound !== undefined ? { errbound: num(a.errbound as string) } : {}),
        ...(a.tsmethod !== undefined ? { tsmethod: a.tsmethod as "minlike" } : {}),
      };
      const nmax = num(a.nmax as string);
      const mirror = a.errbound === "0" && num(a.pb as string) > num(a.pc as string);
      const R = ((mirror ? fixture.cases[0]! : c).expected as Record<string, string[]>).power!.map(num).slice(0, nmax);
      if (mirror) expect([num((fixture.cases[0]!.args as Record<string, string>).pb!), num((fixture.cases[0]!.args as Record<string, string>).pc!)]).toEqual([num(a.pc as string), num(a.pb as string)]);
      const tol = a.errbound === "0" && !mirror ? 1e-12 : 2e-6;
      const mine = R.map((_, i) => powerPaired2x2(num(a.pb as string), num(a.pc as string), i + 1, options).power);
      mine.forEach((p, i) => expect(Math.abs(p - R[i]!), `n = ${i + 1}`).toBeLessThanOrEqual(tol));
      // targets: midway between consecutive distinct powers of R's sequence (away from ties within the tolerance)
      const levels = [...new Set(R.map((p) => Math.round(p * 1e5) / 1e5))].sort((x, y) => x - y);
      const targets = [0.5, 0.8, 0.9, ...levels.slice(1).map((v, i) => (v + levels[i]!) / 2).filter((_, i) => i % 7 === 3)].filter((t) => t > 0 && t < Math.max(...R) - 1e-5);
      for (const target of targets) {
        if (R.some((p) => Math.abs(p - target) < 1e-5)) continue;
        const first = R.findIndex((p) => p >= target) + 1;
        const r = ssizePaired2x2(num(a.pb as string), num(a.pc as string), target, { ...options, nmax });
        expect(r.npairs, `target ${target}`).toBe(first);
        expect(r.power).toBe(mine[first - 1]);
      }
    });
  });
  it("errors, the saw-tooth and speed", () => {
    expect(() => ssizePaired2x2(0.1, 0.3, 1)).toThrow(/'power'/);
    expect(() => ssizePaired2x2(0.1, 0.3, 0.99, { nmax: 10 })).toThrow(/does not reach/);
    expect(() => ssizePaired2x2(0.1, 0.3, 0.8, { nmax: 0 })).toThrow(/'nmax'/);
    // the first n reaching 0.06 is 7; the power falls below it at n = 8 (the TSDoc's example)
    const r = ssizePaired2x2(0.3, 0.6, 0.06);
    expect(r.npairs).toBe(7);
    expect(powerPaired2x2(0.3, 0.6, 8).power).toBeLessThan(0.06);
    expect(ssizePaired2x2(0.1, 0.3, 0.6).power).toBeGreaterThanOrEqual(0.6);
    const t0 = performance.now();
    expect(ssizePaired2x2(0.02, 0.05, 0.9).npairs).toBeGreaterThan(500);
    noteTime(performance.now() - t0, 5000);
  });
});
