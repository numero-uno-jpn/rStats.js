// The exported helpers without a comparison with R until 1.34.0, against the public R functions they stand for
// (oracle/helpers134.R, test/fixtures/helpers134.json; experiments/check134-B-log.md section 3): genqInterval
// (metafor's GENQ interval), heterogeneityIntervals (meta's H and I2 intervals), shewhartRules (qcc), easterSunday
// (forecast's easter shares), kpssStatistic and kpssPValue (tseries' kpss.test), minRootModulus (polyroot),
// ocsbCritical (forecast's ocsb.test), nknotsSmspl (.nknots.smspl) and the self-start models' values and gradients.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { genqInterval, heterogeneityIntervals } from "../src/entries/tests.js";
import { shewhartRules } from "../src/entries/descriptive.js";
import { easterSunday, kpssPValue, kpssStatistic, minRootModulus, ocsbCritical } from "../src/entries/timeseries.js";
import { nknotsSmspl } from "../src/entries/smoothing.js";
import * as M from "../src/entries/regression.js";
import { num } from "./helpers/fixture.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const F = JSON.parse(readFileSync(new URL("./fixtures/helpers134.json", import.meta.url), "utf8")) as Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
const rows = (key: string): Row[] => F[key];
const nums = (a: string[]): number[] => a.map(num);
/** |a - e| within rel * max(|e|, floor) (both NaN or equal infinities pass) */
function close(a: number, e: number, rel: number, floor = 1): boolean {
  if (Number.isNaN(e)) return Number.isNaN(a);
  if (!Number.isFinite(e)) return a === e;
  return Math.abs(a - e) <= rel * Math.max(Math.abs(e), floor);
}

describe("genqInterval against metafor's GENQ interval (confint of rma(method = \"GENQ\"))", () => {
  it.each(rows("genqInterval").map((c, i) => [i, c] as const))("case %i", (_i, c) => {
    const [lo, hi] = genqInterval(nums(c.y), nums(c.v), nums(c.a), num(c.level));
    const [rlo, rhi] = nums(c.ci) as [number, number];
    // metafor solves for the bounds with uniroot's default tolerance (about 1.2e-4 in tau^2); rStats.js bisects to
    // the last bits. The tolerance is that of R's root, relative to the upper bound
    const tol = 2e-4 * Math.max(rhi, 1e-3);
    expect(Math.abs(lo - rlo)).toBeLessThanOrEqual(tol);
    expect(Math.abs(hi - rhi)).toBeLessThanOrEqual(tol);
  });
});

/**
 * A bug (reported in briefs/check-2026-12/B-done.ja.md): with two studies and Q > k, Higgins and Thompson's standard
 * error of log H is defined and meta gives the H and I2 intervals, but rStats.js gives NaN for every k <= 2. The case
 * checks that the bounds are still NaN, so that the test fails once the bug is fixed and the case joins the comparison.
 */
const knownWrongHet = (c: Record<string, any>): boolean => num(c.k) === 2 && num(c.Q) > 2;

describe("heterogeneityIntervals against meta's metagen (level.hetstat; H, I2 and their intervals)", () => {
  it.each(rows("heterogeneityIntervals").map((c, i) => [i, c] as const))("case %i", (_i, c) => {
    const r = heterogeneityIntervals(num(c.Q), num(c.k), num(c.level));
    if (knownWrongHet(c)) {
      expect([r.lH, r.uH, r.lI2, r.uI2].every(Number.isNaN)).toBe(true);
      expect(close(r.H, num(c.H), 1e-13) && close(r.I2, num(c.I2), 1e-13)).toBe(true);
      return;
    }
    for (const [key, rkey] of [["H", "H"], ["lH", "lH"], ["uH", "uH"], ["I2", "I2"], ["lI2", "lI2"], ["uI2", "uI2"]] as const) {
      expect(close(r[key], num(c[rkey]), 1e-13), `${key}: ${r[key]} vs ${c[rkey]}`).toBe(true);
    }
  });
});

describe("shewhartRules against qcc's shewhart.rules", () => {
  it.each(rows("shewhartRules").map((c, i) => [i, c] as const))("case %i", (_i, c) => {
    const center = nums(c.center);
    const r = shewhartRules(nums(c.statistics), center.length === 1 ? center[0]! : center, { lcl: nums(c.lcl), ucl: nums(c.ucl) }, { runLength: c.runLength });
    expect(r.beyondLimits).toEqual(c.beyondLimits);
    // A known difference (reported in briefs/check-2026-12/B-done.ja.md): qcc lists the runs above the center first,
    // then those below (as beyond.limits); rStats.js lists them in time order. The same points
    const sorted = (a: number[]): number[] => [...a].sort((x, y) => x - y);
    expect(sorted(r.violatingRuns)).toEqual(sorted(c.violatingRuns));
    const stats = nums(c.statistics);
    const side = (i: number): number => Math.sign(stats[i - 1]! - (center.length === 1 ? center[0]! : center[i - 1]!));
    const qccOrder = [...r.violatingRuns.filter((i) => side(i) > 0), ...r.violatingRuns.filter((i) => side(i) < 0)];
    expect(qccOrder).toEqual(c.violatingRuns);
  });
});

describe("easterSunday against forecast's easter()", () => {
  it.each(rows("easter").map((c) => [c.easterMon, c] as const))("easterMon %s: the shares of the holidays in March and April, 400 years", (_m, c) => {
    const shares = nums(c.shares);
    const days = c.easterMon ? [-2, -1, 0, 1] : [-2, -1, 0];
    for (let y = 0; y < c.years; y++) {
      const Y = c.startYear + y;
      const [month, day] = easterSunday(Y);
      // Easter is a Sunday between 22 March and 25 April
      const sunday = Date.UTC(Y, month - 1, day);
      expect(new Date(sunday).getUTCDay()).toBe(0);
      expect(sunday >= Date.UTC(Y, 2, 22) && sunday <= Date.UTC(Y, 3, 25)).toBe(true);
      const expected = new Array<number>(12).fill(0);
      for (const d of days) expected[new Date(sunday + d * 86400000).getUTCMonth()]! += 1 / days.length;
      expect(expected.map((v) => Math.round(v * 100) / 100), String(Y)).toEqual(shares.slice(12 * y, 12 * y + 12));
    }
  });
});

describe("kpssStatistic and kpssPValue against tseries' kpss.test", () => {
  it.each(rows("kpss").map((c) => [`${c.name} ${c.type} lshort=${c.lshort}`, c] as const))("%s", (_n, c) => {
    expect(close(kpssStatistic(nums(c.x), c.type, num(c.lag)), num(c.statistic), 1e-12)).toBe(true);
    expect(close(kpssPValue(num(c.statistic), c.type), num(c.p), 1e-14)).toBe(true);
  });
});

describe("minRootModulus against min(Mod(polyroot(c(1, coefficients))))", () => {
  // A known difference (reported in briefs/check-2026-12/B-done.ja.md): the eigenvalues of the companion matrix, without
  // the polishing of polyroot, lose half the digits at a double root: (1 - 0.9 z)^2 gives 1.11111109621 for 1/0.9
  // (relative 1.3e-8). R's polyroot is accurate there. Only for stationarity checks, where 1e-8 does not matter
  const doubleRoot = (c: Record<string, any>): boolean => c.c.length === 2 && num(c.c[1]) > 0 && Math.abs(num(c.c[0]) ** 2 - 4 * num(c.c[1])) < 1e-12;
  it.each(rows("minRootModulus").map((c) => [c.c.join(", "), c] as const))("c = %s", (_n, c) => {
    const tol = doubleRoot(c) ? 1e-7 : 1e-12;
    expect(close(minRootModulus(nums(c.c)), num(c.modulus), tol), `${minRootModulus(nums(c.c))} vs ${c.modulus}`).toBe(true);
  });
});

describe("ocsbCritical against forecast's ocsb.test", () => {
  // A known difference (reported in briefs/check-2026-12/B-done.ja.md): the table holds R's values for m = 2..400, 500,
  // 730, 1000 and 8766 (exact there); between them rStats.js interpolates linearly in log m and beyond 8766 keeps the
  // last value, where R's critical value is a smooth function of m: up to 1.2e-3 off (m = 2000)
  const TABLE = new Set([...Array.from({ length: 399 }, (_, i) => i + 2), 500, 730, 1000, 8766]);
  it.each(rows("ocsbCritical").map((c) => [num(c.m), c] as const))("m = %i", (m, c) => {
    const tol = TABLE.has(m) ? 1e-14 : 2e-3;
    expect(close(ocsbCritical(m), num(c.critical), tol), `${ocsbCritical(m)} vs ${c.critical}`).toBe(true);
  });
});

describe("nknotsSmspl against .nknots.smspl", () => {
  it("gives R's numbers of knots", () => {
    for (const c of F.nknotsSmspl) expect(nknotsSmspl(num(c.n)), c.n).toBe(num(c.nknots));
  });
});

describe("the self-start models' values and gradients against R's", () => {
  it.each(rows("selfStart").map((c) => [`${c.model}(${c.input.join(", ")})`, c] as const))("%s", (_n, c) => {
    const p = {
      SSlogis: [10, 3, 1.5], SSfpl: [2, 12, 3, 1.5], SSmicmen: [200, 0.1], SSasymp: [10, 1, -0.5], SSasympOff: [10, -0.5, -1],
      SSasympOrig: [10, -0.5], SSbiexp: [3, 0.2, 0.6, -1.5], SSgompertz: [10, 2, 0.7], SSweibull: [10, 8, -0.5, 1.8],
    } as Record<string, number[]>;
    const input = nums(c.input);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = c.model === "SSfol" ? M.SSfol(4.4, input, -2.5, 0.5, -3) : (M as any)[c.model](input, ...p[c.model]!);
    const value = nums(c.value);
    r.value.forEach((v: number, i: number) => expect(close(v, value[i]!, 1e-13), `value ${i}: ${v} vs ${value[i]}`).toBe(true));
    c.gradient.forEach((row: string[], i: number) => {
      const g = nums(row);
      // relative to the row's largest entry (a component can be a difference that cancels)
      const scale = Math.max(...g.filter(Number.isFinite).map(Math.abs), 1e-300);
      g.forEach((e, j) => {
        const a = r.gradient[i]![j]!;
        // Known differences where R is wrong (R's own expressions, from deriv()): SSweibull's derivative in pwr at
        // input 0 is 0 * log(0) = NaN in R, 0 (the limit) in rStats.js; SSlogis' derivatives in xmid and scal far in
        // the lower tail are 0 in R ((1 + exp(t))^2 overflows for t > 354), the tiny true values in rStats.js
        if (Number.isNaN(e) && c.model === "SSweibull" && input[i] === 0) return expect(a).toBe(0);
        if (e === 0 && c.model === "SSlogis" && Math.abs(a) < 1e-280 && input[i]! < -300) return;
        expect(Math.abs(a - e), `gradient ${i},${j}: ${a} vs ${e}`).toBeLessThanOrEqual(1e-13 * scale);
      });
    });
  });
});
