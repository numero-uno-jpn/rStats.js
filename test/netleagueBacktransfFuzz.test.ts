// netleague's exponentiate (1.48.0 B9) on the 70 netleague cases of the covering array fuzz1351-tests-Cnet (all its
// axes: scale to 1e+-300, ties, constant, NA, small n, offset, outlier, the options random, digits, bracket and
// separator) with sm "OR", against netmeta's netleague with backtransf = TRUE (test/fixtures/netleagueBacktransf.json,
// oracle/netleagueBacktransf.R; the experiment experiments/w148/b9/04-netleague-backtransf.R). The known differences are
// those of the array on the log scale (fuzz1351-tests-Cnet.test.ts), and the overflow of exp.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { netleague, netmeta } from "../src/meta/netmeta.js";
import { fuzzCases, nums } from "./helpers/fuzz.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const fx = JSON.parse(readFileSync(new URL("./fixtures/netleagueBacktransf.json", import.meta.url), "utf8")) as { cases: Any[] };
const strs = (v: unknown): string[] => [v].flat(Infinity) as string[];
const cases = fuzzCases("fuzz1351-tests-Cnet").filter((c) => c.fn === "netleague");

/** rStats.js's table of a case (the options as fuzz1351-tests-Cnet.test.ts maps them), or its error */
function mine(c: Any): { table?: string[]; error?: string } {
  const i = c.input, o = Array.isArray(c.opts) ? {} : c.opts;
  const opts: Any = { digits: 4, bracket: "[", separator: "; ", exponentiate: "auto" };
  if (o.random !== undefined) opts.random = [o.random].flat()[0] === true || [o.random].flat()[0] === "TRUE";
  if (o.digits !== undefined) opts.digits = nums(o.digits)[0];
  if (o.bracket !== undefined) opts.bracket = [o.bracket].flat()[0];
  if (o.separator !== undefined) opts.separator = "; ";
  try {
    const f = netmeta(nums(i.TE), nums(i.seTE), strs(i.treat1), strs(i.treat2), strs(i.studlab), { sm: "OR" });
    return { table: netleague(f, opts).flat() };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
/** Data far from 1, as fuzz1351-tests-Cnet.test.ts's farFromOne (standard errors near 1e-7 or beyond 1e+-150, effects near 1e8) */
const farFromOne = (c: Any): boolean =>
  nums(c.input.seTE).some((t) => Number.isFinite(t) && (t < 1e-5 || t > 1e5)) || nums(c.input.TE).some((t) => Number.isFinite(t) && Math.abs(t) > 1e6);
const zeroSign = (t: string): string => t.replace(/-(0\.?0*)(?![0-9])/g, "$1");
/** The same text once each number is compared to 1e-12 relative */
const sameNumbers = (a: string, b: string): boolean => {
  const re = /-?\d+(?:\.\d+)?(?:e[+-]\d+)?/g;
  const na = a.match(re) ?? [], nb = b.match(re) ?? [];
  return a.replace(re, "#") === b.replace(re, "#") && na.length === nb.length &&
    na.every((x, i) => Math.abs(Number(x) - Number(nb[i])) <= 1e-12 * Math.abs(Number(nb[i])));
};

describe("netleague with exponentiate on the covering array (1.48.0)", () => {
  it("matches netmeta's backtransf except the known differences", () => {
    expect(fx.cases.length).toBe(cases.length);
    const counts: Record<string, number> = {};
    const bad: string[] = [];
    cases.forEach((c, k) => {
      const r = fx.cases[k]!, m = mine(c);
      const kind = (s: string): void => void (counts[s] = (counts[s] ?? 0) + 1);
      if (r.error !== undefined) {
        // D0809 (as the array on the log scale): R's systems singular for data far from 1; rStats.js fits them
        if (/singular/.test(r.error) && farFromOne(c)) return kind("D0809 R singular");
        if (m.error !== undefined) return kind("both errors");
        return void bad.push(`${k}: R ${r.error}, rStats.js a table`);
      }
      if (m.error !== undefined) {
        // D0401: a fractional digits is an error in rStats.js
        if (/'digits' must be a whole number/.test(m.error)) return kind("D0401 digits");
        return void bad.push(`${k}: rStats.js ${m.error}`);
      }
      const want = strs(r.table), got = m.table!;
      if (JSON.stringify(want) === JSON.stringify(got)) return kind("equal");
      // D1349: the sign of an estimate that rounds to 0
      if (got.length === want.length && got.every((t, i) => zeroSign(t) === zeroSign(want[i]!))) return kind("D1349 sign of 0");
      // D0809: data far from 1, R's fit depends on the scale
      if (farFromOne(c)) return kind("D0809 far from 1");
      // D1566: a large exp printed with digits beyond a double's (778012582900832896.0000 for 778012582900816384.0000,
      // case 68: the estimates' last bits, 1e-15 apart on the log scale, magnified by exp); the numbers agree to 1e-12
      if (got.length === want.length && got.every((t, i) => sameNumbers(t, want[i]!))) return kind("D1566 last digits of a large exp");
      bad.push(`${k}: ${JSON.stringify(got.slice(0, 4))} vs ${JSON.stringify(want.slice(0, 4))}`);
    });
    expect(bad).toEqual([]);
    expect(counts.equal ?? 0).toBeGreaterThan(10);
    // (the counts of each kind, for the log: experiments/w148/b9/log.md)
    expect(Object.keys(counts).length).toBeGreaterThan(0);
  });
});
