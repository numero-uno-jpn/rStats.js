// R's rules that change with the sample size, at n - 1, n and n + 1 of each boundary (experiments/sizeedge-*.R, run
// by oracle/sizeedge.R into test/fixtures/sizeedge.json; experiments/edgeall-log.md): the method (exact or not), the
// statistic, the p-value, the estimate and the confidence interval agree with R's on both sides of every boundary.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ansariTest, corTest, ksTest, pnorm, setWarningHandler, shapiroTest, wilcoxTest } from "../src/index.js";
import { coxme } from "../src/entries/mixed.js";
import { rlm } from "../src/entries/regression.js";
import { smoothSpline } from "../src/entries/smoothing.js";
import { autoArima } from "../src/entries/timeseries.js";
import { experimentR } from "./helpers/experimentFixture.js";

type Case = { fn: string; input: Record<string, string[]>; opts: Record<string, unknown>; r: Record<string, unknown> };
const num = (v: unknown): number => (v === "NA" ? NaN : Number(v));
const nums = (v: unknown): number[] => (v === undefined ? [] : [v].flat().map(num));

/** The output of an experiment (SIZEEDGE_FROM_EXPERIMENTS=1: experiments/<name>.json, before the oracle has run) */
function cases(name: string): Case[] {
  if (process.env.SIZEEDGE_FROM_EXPERIMENTS) return (JSON.parse(readFileSync(new URL(`../experiments/${name}.json`, import.meta.url), "utf8")) as { cases: Case[] }).cases;
  return (experimentR(name) as { cases: Case[] }).cases;
}

type Result = { method?: string; statistic?: number; pValue?: number; confInt?: readonly number[]; estimate?: number | readonly number[] };
function call(c: Case): Result {
  const x = nums(c.input.x), y = c.input.y === undefined ? undefined : nums(c.input.y);
  switch (c.fn) {
    case "wilcox.test":
      return wilcoxTest(x, ...(y === undefined ? [] : [y]) as [], { ...(c.opts.mu === undefined ? {} : { mu: num(c.opts.mu) }), confInt: c.opts["conf.int"] === true }) as Result;
    case "ansari.test":
      return ansariTest(x, y!) as Result;
    case "cor.test":
      return corTest(x, y!, { method: c.opts.method as "kendall" }) as Result;
    case "ks.test":
      return (c.opts.y === "pnorm" ? ksTest(x, (q: number) => pnorm(q) as number) : ksTest(x, y!)) as Result;
    case "shapiro.test":
      return shapiroTest(x) as Result;
    default:
      throw new Error(`no call for ${c.fn}`);
  }
}

const close = (a: number, b: number, tol: number): boolean => a === b || (Number.isNaN(a) && Number.isNaN(b)) || Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1e-300);

function problems(c: Case): string[] {
  let r: Result;
  try {
    r = call(c);
  } catch (e) {
    return c.r.error === undefined ? [`throws ${(e as Error).message}; R ${String(c.r.method)}`] : String((e as Error).message) === c.r.error ? [] : [`error ${(e as Error).message}; R ${String(c.r.error)}`];
  }
  if (c.r.error !== undefined) return [`returns; R errors ${String(c.r.error)}`];
  const out: string[] = [];
  if (r.method !== c.r.method) out.push(`method "${r.method}"; R "${String(c.r.method)}"`);
  const cmp = (name: string, mine: unknown, theirs: unknown): void => {
    const a = nums(mine), b = nums(theirs);
    if (a.length !== b.length || a.some((v, i) => !close(v, b[i]!, 1e-9))) out.push(`${name} ${a.join(",")}; R ${b.join(",")}`);
  };
  cmp("statistic", r.statistic, c.r.statistic);
  // R's known inaccuracies in p (rStats.js equals the exact value there, checked in experiments/edgeall-log.md):
  // D0108, Kendall's exact upper tail taken as 1 - the lower one (4e-8 relative at p = 4e-8); D1002, the asymptotic
  // Kolmogorov-Smirnov p-value (R's limiting distribution 6e-8 relative off at sqrt(n) D = 0.77)
  const pTol = c.fn === "cor.test" && c.opts.method === "kendall" ? 1e-6 : c.fn === "ks.test" && /Asymptotic/.test(String(c.r.method)) ? 2e-4 : 1e-9;
  if (!close(num(r.pValue), num(nums(c.r.p)[0]), pTol)) out.push(`p ${r.pValue}; R ${nums(c.r.p)[0]}`);
  if (c.r.conf !== undefined) cmp("conf", r.confInt, c.r.conf);
  if (c.r.estimate !== undefined) cmp("estimate", r.estimate, c.r.estimate);
  return out;
}

describe("sizeedge-tests: the tests at the sizes where R changes its method", () => {
  it("agree with R on both sides of every boundary", () => {
    setWarningHandler(() => undefined);
    const bad = cases("sizeedge-tests").flatMap((c, i) => problems(c).map((p) => `#${i} ${c.fn} ${Object.values(c.input).map((v) => v.length).join("x")} ${JSON.stringify(c.opts)}: ${p}`));
    expect(bad).toEqual([]);
  });
});

// ---- models: smooth.spline's knots, auto.arima's approximation, coxme's groups, rlm's candidates
type Fields = Record<string, unknown>;
function model(c: Case): Fields {
  const x = nums(c.input.x), y = nums(c.input.y);
  switch (c.fn) {
    case "smooth.spline": {
      const f = smoothSpline(x, y);
      return { df: f.df, lambda: f.lambda, nk: f.fit.nk, y: f.y, crit: f.cvCrit };
    }
    case "auto.arima": {
      const f = autoArima(y);
      return { arma: f.arma, coef: f.coef, aic: f.aic, aicc: f.aicc };
    }
    case "coxme": {
      const d = { time: nums(c.input.time), status: nums(c.input.status), x, g: nums(c.input.g) };
      const f = coxme(String(c.opts.formula), d);
      return { coef: f.coefficients, theta: f.varCorr[0]!.variance, loglik: f.loglik };
    }
    case "rlm": {
      const f = rlm("y ~ x", { x, y }, { method: "MM" });
      return { coef: Object.values(f.coefficients), s: f.scale };
    }
    default:
      throw new Error(`no call for ${c.fn}`);
  }
}
/**
 * How each function is compared:
 * - smooth.spline: rStats.js follows R's search for spar with R's tolerance (1e-4), so the values are R's default
 *   fit's (1e-6); from 3199 values the two searches part within that tolerance, and then rStats.js's GCV criterion is
 *   to be no worse than R's (experiments/edgeall-log.md, 1).
 * - auto.arima: the order exactly, the coefficients and criteria to 1e-5 (the optimiser's tolerance).
 * - coxme: with the sparse approximation (50 groups or more) R's inner Newton steps stop before the maximum of the
 *   penalized partial likelihood and its IPL is flat in the variance (experiments/edgeall-coxme-probe2): rStats.js's
 *   IPL is to be at least that of R refitted to 1e-14 ("tight"), the first loglik (no random effects) R's.
 * - rlm: D0531, rStats.js's deterministic S start (MASS samples 1000 subsets at random above choose(n, p) = 5000 and
 *   solves the S scale to 1e-4): coefficients and scale to 1e-4 of R refitted to acc 1e-12.
 */
function modelProblems(c: Case): string[] {
  let r: Fields;
  try {
    r = model(c);
  } catch (e) {
    return [`throws ${(e as Error).message}`];
  }
  if (c.r.error !== undefined) return [`returns; R errors ${String(c.r.error)}`];
  const out: string[] = [];
  const want = (k: string, given: unknown, tol: number): void => {
    const a = nums(r[k]), b = nums(given);
    if (a.length !== b.length || a.some((t, i) => !close(t, b[i]!, tol))) out.push(`${k} ${a.slice(0, 6).join(",")}; R ${b.slice(0, 6).join(",")}`);
  };
  const tight = (c.r.tight ?? {}) as Record<string, unknown>;
  switch (c.fn) {
    case "smooth.spline": {
      want("nk", c.r.nk, 0);
      if (nums(c.input.x).length < 3199) {
        for (const k of ["df", "lambda"]) want(k, c.r[k], 1e-6);
        // the fitted values to 1e-6 of their largest (some are near 0)
        const a = nums(r.y), b = nums(c.r.y), top = Math.max(...b.map(Math.abs));
        if (a.length !== b.length || a.some((t, i) => Math.abs(t - b[i]!) > 1e-6 * top)) out.push("y differs");
      } else if (num(r.crit) > num(nums(c.r.crit)[0]) * (1 + 1e-7)) out.push(`GCV ${String(r.crit)} worse than R's ${nums(c.r.crit)[0]}`);
      break;
    }
    case "auto.arima":
      want("arma", c.r.arma, 0);
      for (const k of ["coef", "aic", "aicc"]) want(k, c.r[k], 1e-5);
      break;
    case "coxme": {
      const ll = nums(r.loglik), rl = nums(tight.loglik);
      if (!close(ll[0]!, rl[0]!, 1e-12)) out.push(`null loglik ${ll[0]}; R ${rl[0]}`);
      if (ll[1]! < rl[1]! - 1e-9 * Math.abs(rl[1]!)) out.push(`IPL ${ll[1]} below R's ${rl[1]}`);
      break;
    }
    case "rlm":
      want("coef", tight.coef, 1e-4);
      want("s", tight.s, 1e-4);
      break;
    default:
      out.push(`no comparison for ${c.fn}`);
  }
  return out;
}

describe("sizeedge-models: smooth.spline, auto.arima, coxme and rlm at the sizes where a rule changes", () => {
  it("agree with R on both sides of every boundary", () => {
    setWarningHandler(() => undefined);
    const bad = cases("sizeedge-models").flatMap((c, i) => modelProblems(c).map((p) => `#${i} ${c.fn} n ${Object.values(c.input)[0]!.length}: ${p}`));
    expect(bad).toEqual([]);
  });
});
