// metafor's predict, confint and profile of rma.mv fits on covering arrays of their options and the input axes (1.35.1
// P3, the tests area's group C, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Cmvpost.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-Cmvpost.json; experiments/check1351-cmvpost-log.md). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { confintRmaMv, predictRmaMv, profileRmaMv, rmaMv, robustRma, type RmaMvOptions, type RmaMvResult } from "../src/entries/tests.js";
import { checkFuzzPart, checkFuzzParts, nums, type FuzzCall, type FuzzCase, type FuzzPart, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Cmvpost";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const RANDOM: Record<string, RmaMvOptions> = {
  default: { random: ["~ 1 | study", "~ 1 | esid"] },
  inner: { random: "~ inner | study", struct: "CS" },
  two: { random: ["~ inner | study", "~ arm | study"], struct: ["CS", "CS"] },
};
function fitOf(i: Any): { fit: RmaMvResult; yi: number[]; study: number[] } {
  const d = i.data;
  const yi = nums(d.yi);
  const study = nums(d.study);
  const data = { study, esid: nums(d.esid), inner: [d.inner].flat() as string[], arm: [d.arm].flat() as string[], xm: nums(d.xm) };
  const fit = rmaMv(yi, nums(d.vi), { ...RANDOM[i.model as string]!, data, ...(i.mods === true ? { mods: "~ xm" } : {}) });
  return { fit, yi, study };
}
const COMPONENTS = ["sigma2", "tau2", "rho", "gamma2", "phi"] as const;
const components = (o: Any): Any => Object.fromEntries(COMPONENTS.filter((g) => o[g] !== undefined).map((g) => [g, nums(o[g])[0]]));

const CALLS: Record<string, FuzzCall> = {
  "predict.rma.mv": {
    call: (i, o) => {
      const { fit, yi, study } = fitOf(i);
      const opts: Any = {};
      if (o.newmods !== undefined) opts.newmods = nums(o.newmods);
      if (o.tau2Levels !== undefined) opts.tau2Levels = [o.tau2Levels].flat();
      if (o.gamma2Levels !== undefined) opts.gamma2Levels = [o.gamma2Levels].flat();
      if (o.level !== undefined) opts.level = nums(o.level)[0];
      if (o.robust !== undefined) opts.robust = robustRma(fit, study.filter((_, r) => !Number.isNaN(yi[r]!)));
      const p = predictRmaMv(fit, opts);
      return { pred: p.pred, se: p.se, "ci.lb": p["ci.lb"], "ci.ub": p["ci.ub"], "pi.lb": p["pi.lb"], "pi.ub": p["pi.ub"], warnings: p.warnings };
    },
    keepStrings: true,
  },
  "confint.rma.mv": {
    call: (i, o) => {
      const { fit } = fitOf(i);
      const opts: Any = components(o);
      if (o.level !== undefined) opts.level = nums(o.level)[0];
      const c = confintRmaMv(fit, opts);
      // (R's rows: a variance and its square root, "sigma^2.1" and "sigma.1", "tau^2" and "tau"; a correlation alone)
      const SYM: Record<string, string> = { sigma2: "sigma", tau2: "tau", gamma2: "gamma" };
      const rows = c.random.flatMap((r) => {
        const [kind, num] = r.component.split(".") as [string, string | undefined];
        const sym = SYM[kind];
        if (sym === undefined) return [{ name: r.component, v: [r.estimate, r["ci.lb"], r["ci.ub"]] }];
        const suf = num === undefined ? "" : `.${num}`;
        return [{ name: `${sym}^2${suf}`, v: [r.estimate, r["ci.lb"], r["ci.ub"]] }, { name: `${sym}${suf}`, v: r.sqrt! }];
      });
      return { names: rows.map((r) => r.name), random: rows.flatMap((r) => r.v), cols: ["estimate", "ci.lb", "ci.ub"], warnings: c.warnings };
    },
    keepStrings: true,
  },
  "profile.rma.mv": {
    call: (i, o) => {
      const { fit } = fitOf(i);
      const opts: Any = components(o);
      // (without a component R profiles each: the first estimated one is recorded)
      if (Object.keys(opts).length === 0) opts[i.model === "default" ? "sigma2" : "tau2"] = 1;
      opts.steps = o.steps === undefined ? 5 : nums(o.steps)[0];
      if (o.xlim !== undefined) opts.xlim = nums(o.xlim);
      const p = profileRmaMv(fit, opts);
      return { component: p.component, x: p.x, ll: p.ll, warnings: p.warnings };
    },
    keepStrings: true,
  },
};

// ---- the checks of the known differences ----
// (each case's rStats.js result once: the checks below call it again, and confint's refits are slow)
const RESULTS = new WeakMap<FuzzCase, { value?: Any; error?: string }>();
const resultOf = (c: FuzzCase): { value?: Any; error?: string } => {
  let r = RESULTS.get(c);
  if (r === undefined) {
    try {
      r = { value: CALLS[c.fn]!.call(c.input, c.opts) };
    } catch (e) {
      r = { error: String(e) };
    }
    RESULTS.set(c, r);
  }
  return r;
};
const thrown = (c: FuzzCase): string => resultOf(c).error ?? "";
/** The data far from 1: a sampling variance outside [1e-8, 1e8] (the axes pow2, scaleTiny, scaleHuge) or an effect beyond 1e6 (offset) */
const farFromOne = (c: FuzzCase): boolean =>
  nums(c.input.data.vi).some((v) => Number.isFinite(v) && (v < 1e-8 || v > 1e8)) || nums(c.input.data.yi).some((y) => Number.isFinite(y) && Math.abs(y) > 1e6);
/** rStats.js's predictions within 1e-6 of R's and its prediction intervals within 1e-4 */
const piLoose = (c: FuzzCase): boolean => {
  const r = c.r.value as Any;
  if (r === undefined) return false;
  try {
    const mine = resultOf(c).value;
    if (mine === undefined) return false;
    const near = (k: string, tol: number): boolean => nums(r[k]).every((v, i) => Math.abs(mine[k][i] - v) <= tol * Math.max(1, Math.abs(v)));
    return ["pred", "se", "ci.lb", "ci.ub"].every((k) => near(k, 1e-6)) && ["pi.lb", "pi.ub"].every((k) => near(k, 1e-4));
  } catch {
    return false;
  }
};
/** confint's rows, R's and rStats.js's, by name (estimate, lower, upper); the square-root rows left out */
const ciRows = (c: FuzzCase): { name: string; r: number[]; m: number[] }[] | undefined => {
  const r = c.r.value as Any;
  if (r === undefined) return undefined;
  const mine = resultOf(c).value;
  if (mine === undefined) return undefined;
  {
    if (mine.names.length !== r.names.length) return undefined;
    const rv = nums(r.random);
    return (mine.names as string[]).flatMap((name, i) => (/\^2|rho|phi/.test(name) ? [{ name, r: rv.slice(3 * i, 3 * i + 3), m: mine.random.slice(3 * i, 3 * i + 3) as number[] }] : []));
  }
};
const near = (a: number, b: number, tol: number): boolean => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
/** Every estimate within 1e-6 and every bound within 2.5e-4 (twice R's uniroot tolerance, eps^0.25) */
const ciRootTol = (c: FuzzCase): boolean => ciRows(c)?.every((x) => near(x.m[0]!, x.r[0]!, 1e-6) && near(x.m[1]!, x.r[1]!, 2.5e-4) && near(x.m[2]!, x.r[2]!, 2.5e-4)) ?? false;
/** A variance whose R upper bound is max(10, 100 est), the end of its search, below rStats.js's */
const ciCapped = (c: FuzzCase): boolean =>
  ciRows(c)?.some((x) => /\^2/.test(x.name) && near(x.r[2]!, Math.max(10, 100 * x.r[0]!), 1e-9) && x.m[2]! > x.r[2]!) ?? false;
/** A CS correlation whose rStats.js lower bound is -1/(J - 1), J the inner levels of the rows used */
const rhoAtBound = (c: FuzzCase): boolean => {
  const y = nums(c.input.data.yi);
  const J = new Set(([c.input.data.inner].flat() as string[]).filter((_, i) => !Number.isNaN(y[i]!))).size;
  return ciRows(c)?.some((x) => x.name === "rho" && near(x.m[1]!, -1 / (J - 1), 1e-9) && !near(x.r[1]!, x.m[1]!, 2.5e-4)) ?? false;
};
const FNS = ["predict.rma.mv", "confint.rma.mv", "profile.rma.mv"];
const KNOWN: KnownFuzz[] = [
  ...FNS.map((fn): KnownFuzz => ({
    fn,
    when: (c) => /Optimizer \(nlminb\) did not achieve convergence/.test(c.r.error ?? "") && thrown(c) === "",
    reason: "D1340 (NEW-Cmv-1, R's failure): metafor's nlminb stops without convergence on the experiment's data (most far from 1, or constant) at its default tolerance; rStats.js's fit converges (check: R's error)",
  })),
  {
    fn: "predict.rma.mv",
    when: (c) => c.r.warnings.includes("Could not obtain the cluster-robust omnibus Wald test."),
    reason: "D1341 (NEW-Cmv-3, design): a cluster-robust covariance that is singular (residuals 0 or near it: constant or tied effects): metafor warns and its predictions' standard errors are NA; rStats.js gives the (near) zero ones (check: R's warning)",
  },
  ...FNS.map((fn): KnownFuzz => ({
    fn,
    when: (c) => c.r.error === undefined && farFromOne(c),
    reason: "D0733 (NEW-Cmv-2, R's inaccuracy, D0733's kind): data far from 1 (sampling variances near 1e-14 or 1e+-300, effects near 1e8): metafor's fit and its covariance lose digits ('V' appears to be not positive definite, prediction intervals out of range); rStats.js fits the data rescaled (check: the data far from 1)",
  })),
  {
    fn: "confint.rma.mv",
    when: (c) => !farFromOne(c) && ciRootTol(c),
    reason: "D1342 (NEW-Cmv-6, R's tolerance): metafor finds the bounds with uniroot's default tolerance (eps^0.25, about 1.2e-4): they differ from rStats.js's (1e-10) by up to about 1e-4 (check: the estimates within 1e-6, the bounds within 2.5e-4)",
  },
  {
    fn: "confint.rma.mv",
    when: (c) => !farFromOne(c) && ciCapped(c),
    reason: "D1343 (NEW-Cmv-7, R's limit): metafor's search for a variance's upper bound stops at max(10, 100 est) and reports that end when the profile is still above the cut there (no warning); rStats.js widens until it crosses (check: R's bound is that end, rStats.js's beyond it)",
  },
  {
    fn: "confint.rma.mv",
    when: (c) => !farFromOne(c) && rhoAtBound(c),
    reason: "D1344 (NEW-Cmv-5, design): rStats.js keeps a CS correlation at or above -1/(J - 1) (a positive semi-definite G); metafor takes any rho in [-1, 1] while the marginal covariance stays positive definite, so its lower bound can be -1, and near the boundary its search stops elsewhere (case 652: -0.288 where the profile at -0.3 is still above the cut, probe3) (check: rStats.js's lower bound is -1/(J - 1))",
  },
  {
    fn: "confint.rma.mv",
    when: (c) => !farFromOne(c) && c.input.model === "two",
    reason: "D1345 (NEW-Cmv-8, not identified): two inner terms on the same studies: the likelihood is flat in the split between them (probe3, case 662: ll -7.187213237843 for rho from -0.9 to 0.276), so the estimates and the intervals are the optimiser's (check: the two-term model)",
  },
  {
    fn: "confint.rma.mv",
    when: (c) => !farFromOne(c) && (c.axes ?? []).includes("outlier") && c.r.error === undefined,
    reason: "D1345 (NEW-Cmv-10, both: a local maximum; was UNRESOLVED-Cmv-1, explained in 1.35.1 P4, experiments/check1351-cmvpost-log.md): an outlier and a large tau2 (case 655, CS on 4 inner levels): the likelihood rises sharply near CS's bound rho = -1/3, where it exceeds the fit's maximum (by 0.32 at tau2 1000, rho -0.3333); R's and rStats.js's fit are the same local maximum (tau2 727, rho -0.04), and the refits at a fixed tau2 reach that ridge or not (rStats.js's profile: -1.907 at 1399.9, -0.310 at 1600), so the two upper bounds are different crossings (R 1399.9, rStats.js 2288.6) (check: the outlier axis)",
  },
  {
    fn: "profile.rma.mv",
    when: (c) => !farFromOne(c) && c.input.model === "two",
    reason: "D1345 (NEW-Cmv-8, not identified): two inner terms on the same studies: the estimates are the optimiser's (probe3), and the default range of the profile follows the estimate (check: the two-term model)",
  },
  {
    fn: "profile.rma.mv",
    when: (c) => {
      const r = c.r.value as Any, m = resultOf(c).value;
      return !farFromOne(c) && (c.axes ?? []).includes("outlier") && r !== undefined && m !== undefined && nums(r.x).every((x, i) => near(m.x[i], x, 1e-3));
    },
    reason: "D1342 (NEW-Cmv-9, R's tolerance): an outlier and a large variance component: metafor's estimate at nlminb's default tolerance is about 2e-5 off rStats.js's (case 630: 6.16842 for 6.16853), and the profile's default range follows it (check: the outlier axis, the values of the component within 1e-3)",
  },
  {
    fn: "predict.rma.mv",
    when: (c) => !farFromOne(c) && c.input.model === "two" && piLoose(c),
    reason: "D1342 (NEW-Cmv-4, R's tolerance): two inner terms: metafor's variance components at nlminb's default tolerance (the experiment's control) move the prediction intervals by about 1e-6; the predictions and their standard errors agree (check: those within 1e-6, the intervals within 1e-4)",
  },
];

// the comparison by function (profile's refits are the slow part)
const PARTS: FuzzPart[] = Object.keys(CALLS).map((fn) => ({ name: fn, fns: [fn], select: () => true }));
const ownerOf = (k: KnownFuzz): string => k.fn;

describe("fuzz1351-tests-Cmvpost: predict, confint and profile of rma.mv on covering arrays", () => {
  it("splits the comparison into parts that take every case once", () => {
    checkFuzzParts(EXP, CALLS, KNOWN, PARTS, ownerOf);
  });
  for (const fn of Object.keys(CALLS)) {
    it(`${fn} matches R except the known differences`, () => {
      const counts = checkFuzzPart(EXP, CALLS, KNOWN, PARTS, fn, ownerOf);
      expect(counts[fn] ?? 0).toBeGreaterThan(0);
    });
  }
});

export type { FuzzCase };
