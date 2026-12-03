// The parametric bootstrap of mixed models (bootMerLmer, bootMerGlmer) and confint's method "boot" against
// oracle/mixedboot.R (x86_64 R: the same random stream, replicate by replicate).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bootInterval, bootMerGlmer, bootMerLmer, type MixedBootOptions, type MixedBootType } from "../src/models/mixedBoot.js";
import { confintGlmer, confintLmer, type MixedConfintOptions } from "../src/models/mixedConfint.js";
import { glmer, glmerInternals, type GlmerResult } from "../src/models/glmer.js";
import { lmer, lmerInternals, type LmerResult } from "../src/models/lmer.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { num } from "./helpers/fixture.js";

interface BootCall {
  opts: { nsim: number; seed: number; "use.u"?: boolean };
  warnings: string[];
  error?: string;
  t0?: string[];
  t?: string[][];
  failures?: number;
}
interface CiCall {
  opts: { nsim: number; seed: number; "boot.type"?: string; level?: number; parm?: string | number[]; signames?: boolean };
  warnings: string[];
  error?: string;
  rowNames?: string[];
  lower?: string[];
  upper?: string[];
}
interface BootCase {
  id: string;
  kind: "lmer" | "glmer";
  formula: string;
  REML?: boolean;
  family?: "binomial" | "poisson" | "Gamma";
  nAGQ?: number;
  data: Record<string, string[]>;
  ref: { theta: string[]; b: string[]; fixef: string[]; sigma: string; eta: string[]; fitted: string[]; stat: string[] };
  boots: BootCall[];
  confints: CiCall[];
}
const fixture = JSON.parse(readFileSync(new URL("./fixtures/mixedBoot.json", import.meta.url), "utf8")) as { cases: BootCase[] };

const FACTORS = new Set(["Batch", "Subject", "herd", "g", "period"]);
function dataOf(c: BootCase): DataFrame {
  return Object.fromEntries(Object.entries(c.data).map(([k, v]) => [k, FACTORS.has(k) ? v : v.map(num)]));
}
function fitOf(c: BootCase): LmerResult | GlmerResult {
  const data = dataOf(c);
  if (c.kind === "lmer") return lmer(c.formula, data, { REML: c.REML! });
  return glmer(c.formula, data, {
    family: c.family!,
    nAGQ: c.nAGQ!,
    ...(c.data.period === undefined ? {} : { levels: { period: ["1", "2", "3", "4"] } }),
  });
}
/** confint's rows: the standard deviations and correlations of each term, sigma (lmer, Gamma), the fixed effects */
function confStatistic(f: LmerResult | GlmerResult, withSigma: boolean): number[] {
  const out: number[] = [];
  for (const vc of f.varCorr) {
    out.push(...vc.sd);
    for (let i = 1; i < vc.sd.length; i++) for (let j = 0; j < i; j++) out.push(vc.corr[i]![j]!);
  }
  if (withSigma) out.push(f.sigma);
  out.push(...f.fixef);
  return out;
}
function bootOptions(o: BootCall["opts"]): MixedBootOptions {
  return { nsim: o.nsim, seed: o.seed, ...(o["use.u"] === undefined ? {} : { useU: o["use.u"] }) };
}
function ciOptions(o: CiCall["opts"]): MixedConfintOptions {
  const out: MixedConfintOptions = { method: "boot", nsim: o.nsim, seed: o.seed };
  if (o["boot.type"] !== undefined) out.bootType = o["boot.type"] as "perc";
  if (o.level !== undefined) out.level = o.level;
  if (o.parm !== undefined) out.parm = o.parm;
  if (o.signames !== undefined) out.signames = o.signames;
  return out;
}
/**
 * R's estimates in place of rStats.js's (the fit's fields and the internals that simulation reads): the simulated
 * responses are then R's, and the replicates differ from R's only by the refits' optima (as oracle/mixedsimulate.R's
 * test does for the simulations themselves).
 */
function useReference(c: BootCase, fit: LmerResult | GlmerResult, withSigma: boolean): void {
  const ref = c.ref;
  const theta = ref.theta.map(num);
  const b = ref.b.map(num);
  const fixef = ref.fixef.map(num);
  const sigma = num(ref.sigma);
  const internals = c.kind === "lmer" ? lmerInternals(fit as LmerResult) : glmerInternals(fit as GlmerResult);
  theta.forEach((v, i) => (internals.theta[i] = v));
  b.forEach((v, i) => (internals.b[i] = v));
  internals.sigma = sigma;
  if (c.kind === "lmer") {
    (internals as ReturnType<typeof lmerInternals>).fixef = fixef;
  } else {
    const g = internals as ReturnType<typeof glmerInternals>;
    g.beta = fixef;
    g.eta = ref.eta.map(num);
    g.mu = ref.fitted.map(num);
  }
  fit.fixef = fixef;
  fit.sigma = sigma;
  fit.fitted = ref.fitted.map(num);
  fit.theta = theta;
  // the statistic's standard deviations and correlations, per term, back into varCorr
  const stat = ref.stat.map(num);
  let k = 0;
  for (const vc of fit.varCorr) {
    const nc = vc.sd.length;
    for (let i = 0; i < nc; i++) vc.sd[i] = stat[k++]!;
    for (let i = 1; i < nc; i++) for (let j = 0; j < i; j++) vc.corr[i]![j] = vc.corr[j]![i] = stat[k++]!;
  }
  expect(confStatistic(fit, withSigma)).toEqual(stat);
}

/** |a − e| relative to max(|e|, 1) (standard deviations and correlations near 0 on an absolute scale) */
function difference(a: number, e: number): number {
  if (Number.isNaN(a) || Number.isNaN(e)) return Number.isNaN(a) && Number.isNaN(e) ? 0 : Infinity;
  return a === e ? 0 : Math.abs(a - e) / Math.max(Math.abs(e), 1);
}

/**
 * Known differences, by case and replicate (0-based), with their reasons. The Gamma case's 4th replicate: lme4's refit
 * fails (bootMer's "some bootstrap runs failed (1/5)"), rStats.js's fits (NEW-mixed-3), so rStats.js has no failure
 * and not R's warning of it. Its 5th replicate, which rStats.js's refit failed to fit before 1.35.0's fix of
 * BUG-mixed-1 (experiments/feat135-mixed-log.md, feat135-fixes-log.md), is compared. The intervals are then of other
 * replicates: not compared (the test of R's own replicates below covers them).
 */
const KNOWN_REPLICATES: Record<string, number[]> = { gamma: [3] };
const KNOWN_INTERVALS = new Set(["gamma"]);
/** The number of failed replicates where it is not R's (NEW-mixed-3), and R's warning of them that is then not given */
const KNOWN_FAILURES: Record<string, { failures: number; warning: RegExp }> = { gamma: { failures: 0, warning: /^some bootstrap runs failed/ } };

const DUMP = process.env.MIXED_BOOT_DUMP === "1";
/**
 * The refits are exact optima (D0542, D0555); lme4's, even with bobyqa's rhoend 1e-12 (the oracle's control), are not:
 * for lmer and for glmer with nAGQ > 1 they agree to 4e-7 relative, for glmer with the Laplace approximation lme4's
 * optimum is off by about 3e-4 relative already for the original data (the t0 of rStats.js's fit). A replicate of
 * another random stream would differ by tens of percent.
 */
function toleranceOf(c: BootCase): number {
  return c.kind === "glmer" && c.nAGQ === 1 ? 1e-3 : 1e-6;
}

describe("bootMerLmer, bootMerGlmer and confint(method = 'boot')", () => {
  for (const c of fixture.cases) {
    it(c.id, () => {
      const fit = fitOf(c);
      const withSigma = c.kind === "lmer" || c.family === "Gamma";
      useReference(c, fit, withSigma);
      const tolerance = toleranceOf(c);
      const mismatches: string[] = [];
      const check = (where: string, a: number, e: number, tol: number): void => {
        const d = difference(a, e);
        if (DUMP || !(d <= tol)) mismatches.push(`${where}: R ${e}, got ${a} (${d.toExponential(2)})`);
      };
      for (const b of c.boots) {
        const stat = (f: LmerResult | GlmerResult): number[] => confStatistic(f, withSigma);
        const got = c.kind === "lmer"
          ? bootMerLmer(fit as LmerResult, stat, bootOptions(b.opts))
          : bootMerGlmer(fit as GlmerResult, stat, bootOptions(b.opts));
        expect(got.failures).toBe(KNOWN_FAILURES[c.id]?.failures ?? b.failures);
        expect(got.t0).toEqual(b.t0!.map(num));
        b.t!.forEach((row, r) => KNOWN_REPLICATES[c.id]?.includes(r) || row.forEach((v, i) => check(`boot ${JSON.stringify(b.opts)} t[${r}][${i}]`, got.t[r]![i]!, num(v), tolerance)));
      }
      for (const ci of c.confints) {
        const got = c.kind === "lmer" ? confintLmer(fit as LmerResult, ciOptions(ci.opts)) : confintGlmer(fit as GlmerResult, ciOptions(ci.opts));
        expect(got.names).toEqual(ci.rowNames);
        const known = KNOWN_FAILURES[c.id]?.warning;
        expect(got.warnings, JSON.stringify(ci.opts)).toEqual([...new Set(ci.warnings)].filter((m) => known === undefined || !known.test(m)));
        if (KNOWN_INTERVALS.has(c.id)) continue;
        ci.lower!.forEach((v, i) => {
          check(`confint ${JSON.stringify(ci.opts)} ${ci.rowNames![i]} lower`, got.lower[i]!, num(v), tolerance);
          check(`confint ${JSON.stringify(ci.opts)} ${ci.rowNames![i]} upper`, got.upper[i]!, num(ci.upper![i]!), tolerance);
        });
      }
      expect(mismatches, mismatches.join("\n")).toEqual([]);
    }, 600_000);
  }
});

describe("the bootstrap intervals from R's own replicates (Davison & Hinkley's formulas, R's warnings)", () => {
  // bootMer and confint with the same nsim and seed draw the same responses and refit them the same way, so R's
  // bootMer replicates are those of R's confint: the intervals must follow from them to rounding.
  for (const c of fixture.cases) {
    it(c.id, () => {
      const names = c.confints[0]!.rowNames!;
      for (const ci of c.confints) {
        const b = c.boots.find((x) => x.opts.nsim === ci.opts.nsim && x.opts.seed === ci.opts.seed && x.opts["use.u"] === undefined)!;
        expect(b, JSON.stringify(ci.opts)).toBeDefined();
        const warnings: string[] = [];
        const level = ci.opts.level ?? 0.95;
        const type = (ci.opts["boot.type"] ?? "perc") as MixedBootType;
        ci.rowNames!.forEach((name, k) => {
          const parm = ci.opts.parm;
          const i = Array.isArray(parm) ? parm[k]! - 1 : parm === undefined ? k : names.indexOf(name);
          let t0 = num(b.t0![i]!);
          let t = b.t!.map((row) => num(row[i]!));
          if (c.family === "Gamma" && /^\.sig\d/.test(name)) {
            // NEW-mixed-2: R's interval of a standard deviation of a Gamma GLMM is that of θσ (sigma the column after
            // the standard deviations)
            const s = c.ref.theta.length;
            t0 *= num(b.t0![s]!);
            t = b.t!.map((row) => num(row[i]!) * num(row[s]!));
          }
          const [lo, hi] = bootInterval(t0, t, level, type, warnings);
          for (const [a, e] of [[lo, num(ci.lower![k]!)], [hi, num(ci.upper![k]!)]] as const) {
            if (Number.isNaN(e)) expect(a).toBeNaN();
            else expect(Math.abs(a - e), `${JSON.stringify(ci.opts)} ${name}`).toBeLessThanOrEqual(1e-13 * Math.max(1, Math.abs(e)));
          }
        });
        // (bootMer's warning of failed refits is not the intervals')
        expect(warnings, JSON.stringify(ci.opts)).toEqual([...new Set(ci.warnings)].filter((w) => !w.startsWith("some bootstrap runs failed")));
      }
    });
  }
});
