// netmeta, netsplit and netleague on the ratio scale (1.48.0 B9, rStats Studio's feedback on 1.47.0): netmeta's `sm`,
// format()'s `exponentiate` on netmeta and netsplit, netleague's own `exponentiate`, against netmeta's backtransf
// (test/fixtures/netmetaBacktransf.json, oracle/netmetaBacktransf.R; experiments/w148/b9/03-netmeta-backtransf.txt and
// 03b); and format()'s error for `exponentiate` on a result that does not use it (metareg, metabias, tests, arrays).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { format, toBlocks, print } from "../src/format/index.js";
import { networkOnScale } from "../src/format/families.js";
import { makeCtx } from "../src/format/shape.js";
import { netleague, netmeta, netsplit } from "../src/meta/netmeta.js";
import { metabias, metareg } from "../src/meta/metaextra.js";
import { metagen } from "../src/meta/metagen.js";
import { metacum, metainf } from "../src/meta/metaextra.js";
import { tTest } from "../src/htest/tTest.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const fx = JSON.parse(readFileSync(new URL("./fixtures/netmetaBacktransf.json", import.meta.url), "utf8")) as Any;
const TE = [0.2, 0.4, 0.1, 0.3], seTE = [0.1, 0.12, 0.15, 0.11];
const t1 = ["A", "A", "B", "A"], t2 = ["B", "C", "C", "C"], s = ["s1", "s2", "s3", "s4"];
const fitOR = netmeta(TE, seTE, t1, t2, s, { referenceGroup: "A", sm: "OR" });
const fit0 = netmeta(TE, seTE, t1, t2, s, { referenceGroup: "A" });
const ctx = (exponentiate: "auto" | "always" | "never") => makeCtx({ digits: 4, full: false, explain: false, exponentiate });
/** 1e-14 relative: exp of the same estimates (rStats.js's agree with netmeta's to about 1e-15) */
const close = (a: number, e: number): boolean => (Number.isNaN(e) ? Number.isNaN(a) : Math.abs(a - e) <= 1e-14 * Math.abs(e));
const num = (v: string): number => (v === "NA" || v === "NaN" ? NaN : Number(v));

describe("netmeta's sm (1.48.0)", () => {
  it("is kept in the result and in netsplit's; \"\" when not given, as netmeta", () => {
    expect(fitOR.sm).toBe(fx.sm);
    expect(fit0.sm).toBe(fx.sm_default);
    expect(netsplit(fitOR).sm).toBe("OR");
    // (the fit itself does not change)
    expect(fitOR["TE.random"]).toEqual(fit0["TE.random"]);
    expect(() => netmeta(TE, seTE, t1, t2, s, { sm: 1 as Any })).toThrow(TypeError);
  });
});

describe("format() of netmeta and netsplit with exponentiate (1.48.0)", () => {
  it("the estimates and limits exponentiated as netmeta's print with backtransf (sm OR, auto)", () => {
    const y = networkOnScale(fitOR as Any, ctx("auto"))!;
    expect(y.sm).toBe("OR");
    for (const [k, rows] of Object.entries(fx.exp as Record<string, string[][]>)) {
      const got = (y[k] as Any).values as number[][];
      rows.forEach((r, i) => r.forEach((e, j) => expect(close(got[i]![j]!, num(e)), `${k}[${i}][${j}] ${got[i]![j]} vs ${e}`).toBe(true)));
    }
    // the standard errors and the input contrasts stay on their scale (summary.netmeta's "Original data")
    expect(y["seTE.random"]).toEqual(fitOR["seTE.random"]);
    expect(y.TE).toEqual(fitOR.TE);
    // the text: netmeta's "B 0.8092 [0.6833; 0.9583]" for B versus A
    const text = format(fitOR);
    expect(text).toMatch(/summary measure\s+OR/);
    expect(text).toMatch(/B\s+0\.8092\s/);
    expect(text).toMatch(/B\s+0\.6833\s/);
  });
  it("netsplit: nma, direct, indirect and RoR exponentiated, z and p as they are", () => {
    const sp = netsplit(fitOR);
    const y = networkOnScale(sp as Any, ctx("auto"))!;
    for (const [k, want] of Object.entries(fx.netsplit as Record<string, Any>)) {
      const got = y[k] as Any;
      expect(got.comparison).toEqual(want.comparison);
      // (the indirect estimates, and so the differences, are 1.8e-14 at most from netmeta's on the log scale already:
      // the back-calculation 1 / (1 / v_network - 1 / v_direct), experiments/w148/b9/c06-netsplit-diff.txt; hence 5e-14 here)
      for (const f of ["TE", "lower", "upper"]) (want[f] as string[]).forEach((e, i) => expect(Math.abs(got[f][i] / num(e) - 1), `${k}.${f}[${i}]`).toBeLessThan(5e-14));
      for (const f of ["z", "p"]) (want[f] as string[]).forEach((e, i) => expect(Math.abs(got[f][i] - num(e))).toBeLessThan(1e-12));
      expect(got.seTE).toEqual((sp as Any)[k].seTE);
    }
    expect(format(sp)).toMatch(/summary measure\s+OR/);
  });
  it("never keeps the log scale (labelled lnOR); always exponentiates a fit without sm (exp(TE)); auto without sm does not", () => {
    const never = networkOnScale(fitOR as Any, ctx("never"))!;
    expect(never["TE.random"]).toEqual(fitOR["TE.random"]);
    expect(never.sm).toBe("lnOR");
    const always = networkOnScale(fit0 as Any, ctx("always"))!;
    expect(always.sm).toBe("exp(TE)");
    expect((always["TE.random"] as Any).values[1][0]).toBeCloseTo(Math.exp(-0.21170000000000003), 3);
    const auto = networkOnScale(fit0 as Any, ctx("auto"))!;
    expect(auto["TE.random"]).toEqual(fit0["TE.random"]);
    expect(auto.sm).toBeUndefined();
    // Studio's example (no sm): always and never now differ, and neither is an error
    expect(format(fit0, { exponentiate: "always" })).not.toBe(format(fit0, { exponentiate: "never" }));
    expect(format(fit0, { exponentiate: "never" })).toBe(format(fit0));
    // a ratio measure: auto = always, never differs
    expect(format(fitOR, { exponentiate: "auto" })).toBe(format(fitOR, { exponentiate: "always" }));
    expect(format(fitOR, { exponentiate: "never" })).toMatch(/summary measure\s+lnOR/);
  });
});

describe("netleague's exponentiate (1.48.0)", () => {
  it("the cells as netmeta's netleague with backtransf TRUE and FALSE", () => {
    expect(netleague(fitOR)).toEqual(fx.league.random_bt);
    expect(netleague(fitOR, { exponentiate: "never" })).toEqual(fx.league.random_nobt);
    const rDefaults = { random: false, digits: 4, bracket: "[", separator: "; " } as const;
    expect(netleague(fitOR, rDefaults)).toEqual(fx.league.common_bt);
    expect(netleague(fitOR, { ...rDefaults, exponentiate: "never" })).toEqual(fx.league.common_nobt);
    // without sm, auto keeps the scale (as before 1.48.0) and always exponentiates
    expect(netleague(fit0)).toEqual(fx.league.random_nobt);
    expect(netleague(fit0, { exponentiate: "always" })).toEqual(fx.league.random_bt);
    expect(() => netleague(fitOR, { exponentiate: "yes" as Any })).toThrow(RangeError);
  });
});

describe("format()'s exponentiate on a result that does not use it is an error (1.48.0)", () => {
  const m = metagen([0.3, 0.1, 0.5, 0.2, 0.4], [0.2, 0.15, 0.3, 0.1, 0.25], { sm: "OR" } as Any);
  const unsupported: [string, unknown][] = [
    ["metareg", metareg(m, [[1], [2], [3], [4], [5]])],
    ["metabias", metabias(m)],
    ["netleague (a table of text)", netleague(fitOR)],
    ["tTest", tTest([1, 2, 3, 4], [2, 3, 5, 6])],
    ["a matrix", [[1, 2], [3, 4]]],
    ["a number", 3],
  ];
  it("always and never (and backtransf false) are a RangeError for metareg, metabias, tests and arrays", () => {
    for (const [name, r] of unsupported) {
      for (const ex of ["always", "never"] as const) {
        expect(() => format(r, { exponentiate: ex }), `${name} ${ex}`).toThrow(/'exponentiate' \("\w+"\) applies to meta-analyses/);
        expect(() => toBlocks(r, { exponentiate: ex }), `${name} ${ex}`).toThrow(RangeError);
      }
      expect(() => format(r, { backtransf: false }), `${name} backtransf`).toThrow(RangeError);
      expect(() => print(r, { exponentiate: "never" })).toThrow(RangeError);
      // left out, auto (the default) or backtransf true: as before
      expect(() => format(r)).not.toThrow();
      expect(() => format(r, { exponentiate: "auto" })).not.toThrow();
      expect(() => format(r, { backtransf: true })).not.toThrow();
    }
  });
  it("the meta-analyses take it: meta's result, metacum, metainf, netmeta, netsplit", () => {
    const supported: [string, unknown][] = [["metagen", m], ["metacum", metacum(m)], ["metainf", metainf(m)], ["netmeta", fitOR], ["netsplit", netsplit(fitOR)]];
    for (const [name, r] of supported) for (const ex of ["always", "never"] as const) expect(() => format(r, { exponentiate: ex }), `${name} ${ex}`).not.toThrow();
  });
});
