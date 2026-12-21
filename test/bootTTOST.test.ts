// TOSTER's boot_t_TOST against R (oracle/boottost.R, fixture bootTTOST; 1.35.0). See oracle/methodcomparison-behaviour.md,
// section 4.6, and experiments/feat135-boottost-log.md. The same seed gives the same resamples as R, so the replicates,
// the intervals and the t tests are compared directly. The p-values: rStats.js studentizes each resample by its own
// standard error (Efron and Tibshirani's algorithm 16.2), TOSTER by the variance about a shifted mean; rStats.js's are
// compared with the fixture's `own.et` (the same resamples drawn again in R and counted by the oracle's own code), and
// TOSTER's statistic (the internal "toster" choice of bootTTOSTCore) with TOSTER's p-values. Known differences: mu is
// subtracted everywhere (as tTOST: TOSTER tests the bounds on the difference itself and gives the SMD of the
// difference plus mu); glass and rmCorrection are applied (TOSTER's boot_t_TOST ignores them).
import { describe, expect, it } from "vitest";
import { bootTTOST, setSeed, type BootTTOSTOptions } from "../src/index.js";
import { bootTTOSTCore } from "../src/htest/tostExtra.js";
import { num } from "./helpers/fixture.js";
import { arg, loadHTestFixture, type HTestCase } from "./helpers/htest.js";

const fixture = loadHTestFixture("bootTTOST");

function optionsOf(a: HTestCase["args"]): BootTTOSTOptions {
  const o: Record<string, unknown> = {};
  for (const key of ["alpha", "mu", "lowEqbound", "highEqbound", "R"] as const) if (a[key] !== undefined) o[key] = arg.num(a[key]);
  if (a.eqb !== undefined) o.eqb = arg.vec(a.eqb);
  for (const key of ["paired", "varEqual", "biasCorrection", "rmCorrection"] as const) if (a[key] !== undefined) o[key] = arg.bool(a[key]);
  for (const key of ["hypothesis", "eqboundType", "glass", "bootCi"] as const) if (a[key] !== undefined) o[key] = arg.str(a[key]);
  return o as BootTTOSTOptions;
}

const vec = (v: unknown): number[] => (v as string[]).map(num);

describe("bootTTOST (TOSTER boot_t_TOST)", () => {
  it(`matches R (${fixture.r_version})`, () => {
    const failures: string[] = [];
    const notes = new Map<string, number>();
    const note = (s: string): void => void notes.set(s, (notes.get(s) ?? 0) + 1);
    fixture.cases.forEach((c, index) => {
      const a = c.args;
      const e = c.expected as Record<string, unknown>;
      const o = optionsOf(a);
      const x = arg.vec(a.x)!;
      const y = arg.vec(a.y);
      const seed = arg.num(a.seed)!;
      const run = (statistic?: "toster") => {
        setSeed(seed);
        return statistic === undefined ? bootTTOST(x, y, o) : bootTTOSTCore(x, y, o, statistic);
      };
      if (e.error !== undefined) {
        expect(() => run(), `#${index}: ${String(e.error)}`).toThrow();
        return;
      }
      const mu = o.mu ?? 0;
      const r = run();
      const rt = run("toster");
      // the scale of the effect, for the absolute part of the tolerance of replicates and limits near 0
      const scale = Math.max(...[...x, ...(y ?? [])].filter(Number.isFinite).map(Math.abs));
      const check = (what: string, got: number, want: number, floor = 0, tol = 1e-12): void => {
        const d = got === want ? 0 : Math.abs(got - want) / Math.max(Math.abs(want), floor);
        if (!(d <= tol)) failures.push(`#${index} ${what}: R ${want} / TS ${got} (${d.toExponential(2)})`);
      };
      const rows = e.TOST as Record<string, string[]>;
      const own = e.own as { toster: string[]; et: string[] };
      const pR = ["t-test", "TOST Lower", "TOST Upper"].map((n) => vec(rows[n])[3]!);
      if (x.some(Number.isNaN)) note("NaN dropped, as TOSTER");
      // the fixture's own count of TOSTER's statistic reproduces TOSTER's p-values
      if (JSON.stringify(vec(own.toster)) !== JSON.stringify(pR)) failures.push(`#${index} own.toster ${JSON.stringify(own.toster)} / ${JSON.stringify(pR)}`);
      // rStats.js's p-values: the studentized statistic, counted in R by the oracle
      const et = vec(own.et);
      const pTS = [r.tTest.pValue, r.lower.pValue, r.upper.pValue];
      if (JSON.stringify(pTS) !== JSON.stringify(et)) failures.push(`#${index} p ${JSON.stringify(pTS)} / own.et ${JSON.stringify(et)}`);
      if (r.pValue !== (r.hypothesis === "EQU" ? Math.max(pTS[1]!, pTS[2]!) : Math.min(pTS[1]!, pTS[2]!))) failures.push(`#${index} pValue`);
      // TOSTER's statistic: its p-values (the bounds with mu 0 only: TOSTER does not move them by mu)
      check("toster p two-sided", rt.tTest.pValue, pR[0]!, 1);
      if (mu === 0) {
        check("toster p lower", rt.lower.pValue, pR[1]!, 1);
        check("toster p upper", rt.upper.pValue, pR[2]!, 1);
      } else note("mu: TOSTER's bound tests are of the difference itself (not compared)");
      // the t tests
      const t0 = vec(rows["t-test"]);
      check("t0", r.tTest.t, t0[0]!, 1e-3);
      for (const [name, got] of [["t-test", r.tTest], ["TOST Lower", r.lower], ["TOST Upper", r.upper]] as const) {
        const w = vec(rows[name]);
        if (mu === 0) check(`${name} t`, got.t, w[0]!, 1e-3);
        check(`${name} se`, got.se, w[1]!);
        check(`${name} df`, got.df, w[2]!);
      }
      // the replicates and the intervals of the raw effect (d - mu in both)
      const raw = vec((e.boot as Record<string, unknown>).raw);
      if (r.boot.raw.length !== raw.length) failures.push(`#${index} R`);
      r.boot.raw.forEach((v, i) => check(`boot.raw[${i}]`, v, raw[i]!, scale, 1e-13));
      const [re, se] = (e.effsize as string[][]).map((row) => row.map(num));
      const width = re![3]! - re![2]!;
      check("raw estimate", r.raw.estimate, re![0]!, width);
      check("raw se", r.raw.se, re![1]!, 0, 1e-11);
      check("raw lower", r.raw.confInt[0], re![2]!, width, 1e-11);
      check("raw upper", r.raw.confInt[1], re![3]!, width, 1e-11);
      check("conf.level", r.confLevel, re![4]!);
      if (r.method !== e.method) failures.push(`#${index} method ${r.method} / ${String(e.method)}`);
      if (r.hypothesis !== (String(e.hypothesis).includes("Minimal") ? "MET" : "EQU")) failures.push(`#${index} hypothesis`);
      // TOSTER's boot_t_TOST ignores glass and rm_correction (its SMD stays g(av) or g(z)); rStats.js applies them as
      // tTOST (checked there)
      const smdAsR = a.glass === undefined && a.rmCorrection !== true;
      if (!smdAsR) note("glass or rmCorrection: TOSTER ignores them (the SMD not compared)");
      if (smdAsR && (e.labels as string[])[1] !== r.smd.label) failures.push(`#${index} label ${r.smd.label}`);
      // the bounds
      const [qRaw, qSmd] = (e.eqb as string[][]).map((row) => row.slice(1).map(num));
      if (mu === 0) {
        check("bounds raw low", r.bounds.raw[0], qRaw![0]!, 1);
        check("bounds raw high", r.bounds.raw[1], qRaw![1]!, 1);
        if (smdAsR) check("bounds smd low", r.bounds.smd[0], qSmd![0]!, 1);
        if (smdAsR) check("bounds smd high", r.bounds.smd[1], qSmd![1]!, 1);
      }
      // the standardised difference: TOSTER's is of the difference plus mu
      if (mu === 0 && smdAsR) {
        const smd = vec((e.boot as Record<string, unknown>).SMD);
        r.boot.smd.forEach((v, i) => check(`boot.smd[${i}]`, v, smd[i]!, 1, 1e-12));
        const sw = se![3]! - se![2]!;
        check("smd estimate", r.smd.estimate, se![0]!, sw);
        check("smd se", r.smd.se, se![1]!, 0, 1e-11);
        check("smd lower", r.smd.confInt[0], se![2]!, sw, 1e-11);
        check("smd upper", r.smd.confInt[1], se![3]!, sw, 1e-11);
      } else if (mu !== 0) note("mu: the SMD of the difference minus mu (TOSTER: plus mu)");
      // TOSTER's notes; the extreme order statistics are the boot package's warning (R's warnings)
      const ours = r.warnings.filter((w) => w !== "extreme order statistics used as endpoints");
      if (JSON.stringify(ours) !== JSON.stringify(e.messages)) failures.push(`#${index} notes ${JSON.stringify(ours)} / ${JSON.stringify(e.messages)}`);
      const extremeR = (e.warnings as string[]).some((w) => w.includes("extreme order statistics"));
      if (extremeR !== r.warnings.includes("extreme order statistics used as endpoints")) failures.push(`#${index} extreme warning ${JSON.stringify(e.warnings)}`);
    });
    console.log(`bootTTOST: ${fixture.cases.length} cases\n${[...notes].map(([s, n]) => `  ${n}: ${s}`).join("\n")}`);
    expect(failures, failures.slice(0, 30).join("\n")).toHaveLength(0);
  });

  it("is invariant to a shift of the data and the bounds (TOSTER's statistic is not)", () => {
    const x = [5.1, 4.9, 5.6, 5.8, 6.0, 5.4, 5.2, 6.1];
    const ps = [0, 10, -5.5, 1e6].map((c) => {
      setSeed(12);
      const r = bootTTOST(x.map((v) => v + c), undefined, { eqb: [5 + c, 6 + c], R: 50 });
      return [r.tTest.pValue, r.lower.pValue, r.upper.pValue];
    });
    // (the two-sided test is of mu = 0, which moves with the data: compare the bound tests)
    for (const p of ps.slice(1)) expect(p.slice(1)).toEqual(ps[0]!.slice(1));
    const cases = fixture.cases.filter((c) => arg.num(c.args.seed) === 12);
    const pTOSTER = cases.map((c) => vec((c.expected as unknown as { TOST: Record<string, string[]> }).TOST["TOST Lower"])[3]);
    expect(new Set(pTOSTER).size).toBeGreaterThan(1);
  });
});
