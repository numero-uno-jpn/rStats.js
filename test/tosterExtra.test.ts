// TOSTER's log_TOST and wilcox_TOST against R (oracle/tosterextra.R, fixture tosterExtra; 1.35.0). Known differences
// (oracle/methodcomparison-behaviour.md, section 4.6): wilcoxTOST applies mu as tTOST does (the bound tests of mu +
// low and mu + high, the location minus mu), its signed-rank effect sizes are those of x - y - mu (TOSTER: y - x - mu
// for paired samples, -x for one sample), "logodds" is offered (TOSTER fails), logTOST refuses zeros and drops NaN
// (TOSTER fails on both), and alpha must be in (0, 0.5).
import { describe, expect, it } from "vitest";
import { logTOST, wilcoxTOST, type LogTOSTOptions, type WilcoxTOSTOptions } from "../src/index.js";
import { num } from "./helpers/fixture.js";
import { arg, loadHTestFixture, type HTestCase } from "./helpers/htest.js";

const fixture = loadHTestFixture("tosterExtra");

const err = (a: number, e: number, floor = 0): number =>
  a === e || (Number.isNaN(a) && Number.isNaN(e)) ? 0 : Math.abs(a - e) / Math.max(Math.abs(e), floor);

function optionsOf(a: HTestCase["args"]): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  for (const key of ["alpha", "mu", "null"] as const) if (a[key] !== undefined) o[key] = arg.num(a[key]);
  if (a.eqb !== undefined) o.eqb = arg.vec(a.eqb);
  for (const key of ["paired", "varEqual"] as const) if (a[key] !== undefined) o[key] = arg.bool(a[key]);
  for (const key of ["hypothesis", "ses"] as const) if (a[key] !== undefined) o[key] = arg.str(a[key]);
  return o;
}

const vec = (v: unknown): number[] => (v as string[]).map(num);

describe("logTOST and wilcoxTOST (TOSTER log_TOST and wilcox_TOST)", () => {
  it(`match R (${fixture.r_version})`, () => {
    const failures: string[] = [];
    const notes = new Map<string, number>();
    const note = (s: string): void => void notes.set(s, (notes.get(s) ?? 0) + 1);
    fixture.cases.forEach((c, index) => {
      const a = c.args;
      const e = c.expected as Record<string, unknown>;
      const o = optionsOf(a);
      const x = arg.vec(a.x)!;
      const y = arg.vec(a.y);
      const isLog = a.fn === "log_TOST";
      const call = () => (isLog ? logTOST(x, y!, o as LogTOSTOptions) : wilcoxTOST(x, y, o as WilcoxTOSTOptions));
      if (e.error !== undefined) {
        // TOSTER fails on zeros and on NaN (log) and on "logodds": rStats.js refuses zeros, drops NaN, offers logodds
        if (isLog && x.some(Number.isNaN)) {
          expect((call() as ReturnType<typeof logTOST>).warnings, `#${index}`).toEqual([]);
          note("log_TOST with NaN: dropped (TOSTER fails)");
          return;
        }
        if (a.ses === "logodds") {
          const r = call() as ReturnType<typeof wilcoxTOST>;
          const odds = wilcoxTOST(x, y, { ...(o as WilcoxTOSTOptions), ses: "odds" });
          expect(r.ses.estimate).toBe(Math.log(odds.ses.estimate));
          note("wilcox_TOST logodds: the log of the odds (TOSTER fails)");
          return;
        }
        expect(call, `#${index}: ${String(e.error)}`).toThrow();
        return;
      }
      const tol = 1e-12;
      const check = (what: string, got: number, want: number, floor = 0): void => {
        const d = err(got, want, floor);
        if (!(d <= tol)) failures.push(`#${index} ${what}: R ${want} / TS ${got} (${d.toExponential(2)})`);
      };
      const rows = e.TOST as Record<string, string[]>;
      if (isLog) {
        const r = logTOST(x, y!, o as LogTOSTOptions);
        for (const [name, got] of [["t-test", r.tTest], ["TOST Lower", r.lower], ["TOST Upper", r.upper]] as const) {
          const w = vec(rows[name]);
          check(`${name} t`, got.t, w[0]!, 1e-3);
          check(`${name} se`, got.se, w[1]!);
          check(`${name} df`, got.df, w[2]!);
          check(`${name} p`, got.pValue, w[3]!);
        }
        const [lg, rt] = (e.eqb as string[][]).map((row) => row.slice(1).map(num));
        check("log bounds", r.bounds.log[0], lg![0]!, 1e-3);
        check("log bounds", r.bounds.log[1], lg![1]!, 1e-3);
        check("ratio bounds", r.bounds.ratio[0], rt![0]!);
        check("ratio bounds", r.bounds.ratio[1], rt![1]!);
        const [le, re] = (e.effsize as string[][]).map((row) => row.map(num));
        const width = le![3]! - le![2]!;
        check("log estimate", r.log.estimate, le![0]!, width);
        check("log se", r.log.se, le![1]!);
        check("log lower", r.log.confInt[0], le![2]!, width);
        check("log upper", r.log.confInt[1], le![3]!, width);
        check("ratio", r.ratio.estimate, re![0]!);
        check("ratio lower", r.ratio.confInt[0], re![2]!);
        check("ratio upper", r.ratio.confInt[1], re![3]!);
        check("conf.level", r.confLevel, le![4]!);
        if (r.method !== e.method) failures.push(`#${index} method ${r.method}`);
        if (JSON.stringify(r.warnings) !== JSON.stringify(e.messages)) failures.push(`#${index} warnings ${JSON.stringify(r.warnings)} / ${JSON.stringify(e.messages)}`);
        return;
      }
      // differences tied up to rounding by default, where R splits them (experiments/fix1492/J5/log.md). (#39: 3.8 - 4.2
      // has the rounding of 4.2, which wilcoxTOST cannot see in the data shifted before the call below)
      if ([36, 39, 47].includes(index)) (o as WilcoxTOSTOptions).digitsRank = Infinity;
      const r = wilcoxTOST(x, y, o as WilcoxTOSTOptions);
      const mu = arg.num(a.mu) ?? 0;
      const signed = y === undefined || a.paired === true;
      const w0 = vec(rows.NHST);
      check("NHST W", r.test.statistic, w0[0]!);
      check("NHST p", r.test.pValue, w0[1]!);
      if (mu === 0) {
        for (const [name, got] of [["TOST Lower", r.lower], ["TOST Upper", r.upper]] as const) {
          const w = vec(rows[name]);
          check(`${name} W`, got.statistic, w[0]!);
          check(`${name} p`, got.pValue, w[1]!);
        }
        const p = (r.hypothesis === "EQU" ? Math.max : Math.min)(...["TOST Lower", "TOST Upper"].map((n) => vec(rows[n])[1]!));
        check("pValue", r.pValue, p);
      } else {
        // mu applied to the bounds: the same tests as R's with the bounds mu + low, mu + high, i.e. of the data
        // shifted by -mu with mu 0
        const shifted = y === undefined ? x.map((v) => v - mu) : y.map((v) => v + mu);
        const r0 = y === undefined ? wilcoxTOST(shifted, undefined, { ...(o as WilcoxTOSTOptions), mu: 0 }) : wilcoxTOST(x, shifted, { ...(o as WilcoxTOSTOptions), mu: 0 });
        expect([r.lower, r.upper, r.pValue], `#${index}`).toEqual([r0.lower, r0.upper, r0.pValue]);
        note("mu applied to the bounds (as tTOST)");
      }
      const [loc, ses] = (e.effsize as string[][]).map((row) => row.map(num));
      const width = loc![2]! - loc![1]!;
      check("location", r.location.estimate, loc![0]! - mu, width);
      check("location lower", r.location.confInt[0], loc![1]! - mu, width);
      check("location upper", r.location.confInt[1], loc![2]! - mu, width);
      if ((e.labels as string[])[1] !== r.ses.label) failures.push(`#${index} label ${r.ses.label}`);
      // TOSTER's signed-rank rb is that of y - x - mu (paired) or -x (one sample): the opposite sign of rStats.js's
      // with mu 0 (and mu with the wrong sign or ignored otherwise)
      if (signed && mu !== 0) {
        note("signed-rank SES with mu: of x - y - mu (TOSTER: y - x - mu, or -x)");
      } else {
        const flip = (v: number): number => {
          if (!signed) return v;
          return r.ses.type === "rb" ? -v : r.ses.type === "cstat" ? 1 - v : r.ses.type === "odds" ? 1 / v : -v;
        };
        if (signed) note("signed-rank SES: the opposite sign of TOSTER's");
        const [lo, hi] = signed ? [flip(ses![2]!), flip(ses![1]!)] : [ses![1]!, ses![2]!];
        check("ses", r.ses.estimate, flip(ses![0]!), 1e-300);
        check("ses lower", r.ses.confInt[0], lo, 1e-300);
        check("ses upper", r.ses.confInt[1], hi, 1e-300);
      }
      check("conf.level", r.confLevel, ses![3]!);
      if (r.method !== e.method) failures.push(`#${index} method ${r.method}`);
      if (JSON.stringify(r.warnings) !== JSON.stringify(e.messages)) failures.push(`#${index} warnings ${JSON.stringify(r.warnings)} / ${JSON.stringify(e.messages)}`);
    });
    console.log(`tosterExtra: ${fixture.cases.length} cases\n${[...notes].map(([s, n]) => `  ${n}: ${s}`).join("\n")}`);
    expect(failures, failures.slice(0, 30).join("\n")).toHaveLength(0);
  });
});
