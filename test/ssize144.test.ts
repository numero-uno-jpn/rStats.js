// 1.44.0's sample sizes and powers against R (oracle/ssize144.R; specification oracle/ssize144-behaviour.md):
// TrialSize's two-sample comparison trials and McNemar.Test, WebPower's wp.rmanova and wp.correlation, and the
// selection design (no R function: a brute force over every outcome in base R). Then the errors, the warning of a true
// difference on the null side, and the edge cases (scale, extreme ratios and levels, the limits of the survival
// variance, the bounds of r, rho0 and nscor, large designs).
import { afterEach, describe, expect, it } from "vitest";
import {
  coxEquality,
  coxEquivalence,
  coxNis,
  mcnemarSampleSize,
  selectionDesign,
  setWarningHandler,
  twoSampleMeanEquality,
  twoSampleMeanEquivalence,
  twoSampleMeanNis,
  twoSampleProportionEquality,
  twoSampleProportionEquivalence,
  twoSampleProportionNis,
  twoSampleSurvivalEquality,
  twoSampleSurvivalEquivalence,
  twoSampleSurvivalNis,
  wpCorrelation,
  wpRmanova,
} from "../src/index.js";
import { num, relativeError } from "./helpers/fixture.js";
import { loadHTestFixture, type HTestCase } from "./helpers/htest.js";
import { noteTime } from "./helpers/timing.js";

const fixture = loadHTestFixture("ssize144");
const NULL_SIDE = "the true difference is on the null side: no sample size reaches the power";

const TRIAL_SIZE: Record<string, (...a: number[]) => number> = {
  "TwoSampleProportion.Equality": (...a) => twoSampleProportionEquality(...(a as [number, number, number, number, number])),
  "TwoSampleProportion.Equivalence": (...a) =>
    twoSampleProportionEquivalence(...(a as [number, number, number, number, number, number, number])),
  "TwoSampleProportion.NIS": (...a) => twoSampleProportionNis(...(a as [number, number, number, number, number, number, number])),
  "TwoSampleMean.Equality": (...a) => twoSampleMeanEquality(...(a as [number, number, number, number, number])),
  "TwoSampleMean.Equivalence": (...a) => twoSampleMeanEquivalence(...(a as [number, number, number, number, number, number])),
  "TwoSampleMean.NIS": (...a) => twoSampleMeanNis(...(a as [number, number, number, number, number, number])),
  "TwoSampleSurvival.Equality": (...a) =>
    twoSampleSurvivalEquality(...(a as [number, number, number, number, number, number, number, number])),
  "TwoSampleSurvival.Equivalence": (...a) =>
    twoSampleSurvivalEquivalence(...(a as [number, number, number, number, number, number, number, number, number])),
  "TwoSampleSurvival.NIS": (...a) =>
    twoSampleSurvivalNis(...(a as [number, number, number, number, number, number, number, number, number])),
  "Cox.Equality": (...a) => coxEquality(...(a as [number, number, number, number, number])),
  "Cox.Equivalence": (...a) => coxEquivalence(...(a as [number, number, number, number, number, number])),
  "Cox.NIS": (...a) => coxNis(...(a as [number, number, number, number, number, number])),
  "McNemar.Test": (...a) => mcnemarSampleSize(...(a as [number, number, number, number])),
};

/** The warnings passed to the handler while f runs */
function warningsOf<T>(f: () => T): { value: T; warnings: string[] } {
  const seen: string[] = [];
  const previous = setWarningHandler((m) => seen.push(m));
  try {
    return { value: f(), warnings: seen };
  } finally {
    setWarningHandler(previous);
  }
}

const str = (v: unknown): string => v as string;
const casesOf = (pred: (fn: string) => boolean): [HTestCase, number][] =>
  fixture.cases.map((c, i) => [c, i] as [HTestCase, number]).filter(([c]) => pred(str(c.args.fn)));
const optional = (v: unknown): number | null => (str(v) === "NULL" ? null : num(str(v)));

/**
 * Where R's own value is inaccurate (the reference `correct` is the formula of the specification in base R, with the
 * survival event probability's closed form checked against numerical integration in the oracle): R's 1 − exp(−γT0)
 * loses the digits of a small γT0, and (λ − γ) near 0 loses those of the difference. The tolerance against R there is
 * 1e-15 / |γ T0| or 1e-15 / |(λ − γ) T0| relative (the size of R's cancellation), at least 1e-12.
 */
function toleranceAgainstR(c: HTestCase): number {
  if (!str(c.args.fn).startsWith("TwoSampleSurvival")) return 1e-12;
  const [g, T0, l1, l2] = ["gamma", "taccrual", "lam1", "lam2"].map((k) => num(str(c.args[k]))) as [number, number, number, number];
  const small = Math.min(Math.abs(g * T0), Math.abs((l1 - g) * T0), Math.abs((l2 - g) * T0));
  return Math.max(1e-12, 1e-15 / small);
}

describe("TrialSize (oracle/ssize144.R)", () => {
  const cases = casesOf((fn) => fn in TRIAL_SIZE);

  it(`matches R or, where rStats.js departs from R, the corrected formula (${fixture.r_version})`, () => {
    const failures: string[] = [];
    const counts = { r: 0, departure: 0, nullSide: 0 };
    for (const [c, i] of cases) {
      const fn = str(c.args.fn);
      const args = Object.entries(c.args)
        .filter(([k]) => k !== "fn")
        .map(([, v]) => num(str(v)));
      const { value, warnings } = warningsOf(() => TRIAL_SIZE[fn]!(...args));
      const e = c.expected;
      const r = num(str(e.value));
      const correct = num(str(e.correct));
      const departure = str(e.departure);
      // against the formula, always
      if (!(relativeError(value, correct) <= 1e-12)) failures.push(`#${i} ${fn}(${args}): ${value} vs the formula ${correct}`);
      if (departure === "") {
        counts.r++;
        if (!(relativeError(value, r) <= toleranceAgainstR(c))) failures.push(`#${i} ${fn}(${args}): ${value} vs R ${r}`);
      } else {
        counts.departure++;
        // R's value differs where rStats.js departs from it (the upper-tail quantile may round to R's value)
        if (departure !== "upperTail" && relativeError(r, correct) <= 1e-12) failures.push(`#${i} ${fn}: R's value is the formula's (${departure})`);
      }
      const expectWarning = e.nullSide as unknown as boolean;
      if (expectWarning) counts.nullSide++;
      const want = expectWarning ? [NULL_SIDE] : [];
      if (JSON.stringify(warnings) !== JSON.stringify(want)) failures.push(`#${i} ${fn}(${args}): warnings ${JSON.stringify(warnings)}`);
      // R gives no warning of its own
      if ((e.warnings as string[]).length !== 0) failures.push(`#${i} ${fn}: R warned ${String(e.warnings)}`);
      // the closed form of the survival event probability against R's integrate
      if (e.integralCheck !== undefined && !(num(str(e.integralCheck)) <= 1e-9)) failures.push(`#${i}: integral check ${str(e.integralCheck)}`);
    }
    console.log(`TrialSize: ${cases.length} cases (${counts.r} against R, ${counts.departure} departures, ${counts.nullSide} on the null side)`);
    expect(failures.slice(0, 30)).toEqual([]);
    expect(cases.length).toBeGreaterThan(1000);
  });
});

describe("wp.rmanova (oracle/ssize144.R)", () => {
  const cases = casesOf((fn) => fn === "wp.rmanova");

  it(`matches R (${fixture.r_version})`, () => {
    const failures: string[] = [];
    let degenerate = 0;
    for (const [c, i] of cases) {
      const a = c.args;
      const type = num(str(a.type)) as 0 | 1 | 2;
      const options = {
        n: optional(a.n),
        ng: num(str(a.ng)),
        nm: num(str(a.nm)),
        f: optional(a.f),
        nscor: num(str(a.nscor)),
        alpha: num(str(a.alpha)),
        power: optional(a.power),
        type,
      };
      const e = c.expected;
      // R's NaN with a warning from qf where the design has no test (one group for the between effect or the
      // interaction): an error here
      if (e.error !== undefined || Number.isNaN(num(str(e.power)))) {
        degenerate++;
        if (!throws(() => wpRmanova(options))) failures.push(`#${i}: no error for ${JSON.stringify(options)}`);
        continue;
      }
      const res = wpRmanova(options);
      for (const k of ["note", "method"] as const) if (res[k] !== e[k]) failures.push(`#${i}: ${k} ${res[k]} vs ${str(e[k])}`);
      if (res.url !== "http://psychstat.org/rmanova") failures.push(`#${i}: url ${res.url}`);
      for (const k of ["ng", "nm", "nscor", "alpha"] as const) if (res[k] !== num(str(e[k]))) failures.push(`#${i}: ${k}`);
      if (options.power === null) {
        // R's noncentral pf is accurate to about 1e-9; the reference is a Poisson mixture of central tails
        if (!(relativeError(res.power, num(str(e.accurate))) <= 1e-12)) failures.push(`#${i}: power ${res.power} vs accurate ${str(e.accurate)}`);
        if (!(Math.abs(res.power - num(str(e.power))) <= 2e-9)) failures.push(`#${i}: power ${res.power} vs R ${str(e.power)}`);
      } else {
        // WebPower's root carries uniroot's tolerance; ours is solved to the doubles: the power comes back
        const solved = options.n === null ? "n" : "f";
        if (!(relativeError(res[solved], num(str(e[solved]))) <= 1e-4)) failures.push(`#${i}: ${solved} ${res[solved]} vs R ${str(e[solved])}`);
        const back = wpRmanova({ ...options, [solved]: res[solved], power: null }).power;
        if (!(Math.abs(back - options.power!) <= 1e-12)) failures.push(`#${i}: the power at the solved ${solved} is ${back}`);
      }
    }
    console.log(`wp.rmanova: ${cases.length} cases (${degenerate} degenerate designs, errors here)`);
    expect(failures.slice(0, 30)).toEqual([]);
  });
});

describe("wp.correlation (oracle/ssize144.R)", () => {
  const cases = casesOf((fn) => fn === "wp.correlation");

  it(`matches R (${fixture.r_version})`, () => {
    const failures: string[] = [];
    let errors = 0;
    for (const [c, i] of cases) {
      const a = c.args;
      const options = {
        n: optional(a.n),
        r: optional(a.r),
        power: optional(a.power),
        p: num(str(a.p)),
        rho0: num(str(a.rho0)),
        alpha: optional(a.alpha),
        alternative: str(a.alternative),
      };
      const e = c.expected;
      // recorded difference (1.49.2, review htest-4 P1): two-sided with rho0 != 0 WebPower takes |r| as with rho0 = 0;
      // its value is that of the positive r here
      if (options.alternative === "two.sided" && options.rho0 !== 0 && options.r !== null && options.r < 0) options.r = -options.r;
      // R's error (n < 4), and n ≤ 3 + p (R's 0 or NaN): an error here (Choice 6); |r| = 1 is compared with R's limit
      // (the owner's decision of 2026-12-11)
      if (e.error !== undefined || Math.abs(options.r ?? 0) > 1 || (options.n !== null && options.n <= 3 + options.p)) {
        errors++;
        if (!throws(() => wpCorrelation(options))) failures.push(`#${i}: no error for ${JSON.stringify(options)}`);
        continue;
      }
      const res = wpCorrelation(options);
      for (const k of ["alternative", "method"] as const) if (res[k] !== e[k]) failures.push(`#${i}: ${k} ${res[k]} vs ${str(e[k])}`);
      if (res.url !== "http://psychstat.org/correlation") failures.push(`#${i}: url ${res.url}`);
      const solved = (["n", "r", "power", "alpha"] as const).find((k) => options[k] === null)!;
      for (const k of ["n", "r", "power", "alpha"] as const) {
        const want = num(str(e[k]));
        // WebPower's solved value carries uniroot's absolute tolerance (eps^0.25 = 1.22e-4): 1e-4 relative, or 1.3e-4
        // absolute for a root near 0 (a correlation or a level of 1e-4: 20 % relative there)
        const ok = k === solved ? relativeError(res[k], want) <= 1e-4 || Math.abs(res[k] - want) <= 1.3e-4 : relativeError(res[k], want) <= 1e-12;
        if (!ok) failures.push(`#${i}: ${k} ${res[k]} vs R ${str(e[k])}`);
      }
      if (solved === "power") {
        if (!(relativeError(res.power, num(str(e.formula))) <= 1e-12)) failures.push(`#${i}: power vs the formula ${str(e.formula)}`);
      } else {
        const back = wpCorrelation({ ...options, [solved]: res[solved], power: null }).power;
        if (!(Math.abs(back - options.power!) <= 1e-12)) failures.push(`#${i}: the power at the solved ${solved} is ${back}`);
      }
    }
    console.log(`wp.correlation: ${cases.length} cases (${errors} errors here)`);
    expect(failures.slice(0, 30)).toEqual([]);
  });
});

describe("selectionDesign (oracle/ssize144.R: a brute force over every outcome)", () => {
  const cases = casesOf((fn) => fn === "selection");

  it("matches the brute force", () => {
    const failures: string[] = [];
    for (const [c, i] of cases) {
      const a = c.args;
      const base = { p: num(str(a.p)), D: num(str(a.D)), k: num(str(a.k)) };
      const e = c.expected;
      if (a.n !== undefined) {
        const res = selectionDesign({ ...base, n: num(str(a.n)) });
        if (!(relativeError(res.probability, num(str(e.probability))) <= 1e-12))
          failures.push(`#${i}: ${res.probability} vs ${str(e.probability)}`);
      } else {
        const res = selectionDesign(a.probability === undefined ? base : { ...base, probability: num(str(a.probability)) });
        if (res.n !== num(str(e.n))) failures.push(`#${i}: n ${res.n} vs ${str(e.n)}`);
        if (!(relativeError(res.probability, num(str(e.probability))) <= 1e-12))
          failures.push(`#${i}: ${res.probability} vs ${str(e.probability)}`);
      }
    }
    console.log(`selection design: ${cases.length} cases`);
    expect(failures).toEqual([]);
    expect(cases.length).toBeGreaterThan(50);
  });
});

function throws(f: () => unknown): boolean {
  try {
    f();
    return false;
  } catch (e) {
    return e instanceof RangeError;
  }
}

describe("errors", () => {
  it("TrialSize: levels, probabilities, ratios and lengths out of range, and NaN", () => {
    const bad: [() => unknown, RegExp][] = [
      [() => twoSampleProportionEquality(0, 0.2, 0.5, 0.6, 1), /'alpha' must be strictly between 0 and 1/],
      [() => twoSampleProportionEquality(0.05, 1, 0.5, 0.6, 1), /'beta' must be strictly between 0 and 1/],
      [() => twoSampleProportionEquality(NaN, 0.2, 0.5, 0.6, 1), /'alpha'/],
      [() => twoSampleProportionEquality(0.05, 0.2, 1.1, 0.6, 1), /'p1' must be a probability/],
      [() => twoSampleProportionEquality(0.05, 0.2, 0.5, NaN, 1), /'p2' must be a probability/],
      [() => twoSampleProportionEquality(0.05, 0.2, 0.5, 0.6, 0), /'k' must be positive/],
      [() => twoSampleProportionNis(0.05, 0.2, 0.5, 0.6, 1, NaN, 0.1), /'delta' must be a finite number/],
      [() => twoSampleProportionEquivalence(0.05, 0.2, 0.5, 0.6, 1, 0.1, Infinity), /'margin' must be a finite number/],
      [() => twoSampleMeanEquality(0.05, 0.2, 0, 1, 0.5), /'sigma' must be positive/],
      [() => twoSampleMeanEquality(0.05, 0.2, 1, Infinity, 0.5), /'k' must be positive and finite/],
      [() => twoSampleMeanNis(0.05, 0.2, 1, 1, 0.5, NaN), /'margin'/],
      [() => twoSampleSurvivalEquality(0.05, 0.2, 0, 2, 1, 3, 1, 0.5), /'lam1' must be positive/],
      [() => twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 3, 0, 0.5), /'taccrual' must be positive/],
      [() => twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 3, 4, 0.5), /'taccrual' must not exceed 'ttotal'/],
      [() => twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 3, 1, NaN), /'gamma' must be a finite number/],
      [() => twoSampleSurvivalNis(0.05, 0.2, 1, 2, 1, 3, 1, 0.5, NaN), /'margin'/],
      [() => coxEquality(0.05, 0.2, Math.log(2), 1, 0.8), /'p1' must be strictly between 0 and 1/],
      [() => coxEquality(0.05, 0.2, Math.log(2), 0.5, 0), /'d' must be a probability in \(0, 1\]/],
      [() => coxNis(0.05, 0.2, NaN, 0.5, 0.8, 0), /'loghr'/],
      [() => mcnemarSampleSize(0.05, 0.2, 0, 0.3), /'psai' must be positive/],
      [() => mcnemarSampleSize(0.05, 0.2, 2, 0), /'paid' must be a probability in \(0, 1\]/],
      [() => mcnemarSampleSize(0.05, 0.2, 2, 1.5), /'paid'/],
    ];
    for (const [f, message] of bad) expect(f).toThrow(message);
  });

  it("wpRmanova: degenerate designs and the unknown", () => {
    const base = { n: 30, ng: 3, nm: 4, f: 0.25 };
    expect(() => wpRmanova({ ...base, ng: 1 })).toThrow(/the between-effect test needs at least 2 groups/);
    expect(() => wpRmanova({ ...base, ng: 1, type: 2 })).toThrow(/the interaction test needs at least 2 groups/);
    expect(() => wpRmanova({ ...base, nm: 1, type: 1 })).toThrow(/at least 2 measurements/);
    expect(() => wpRmanova({ ...base, n: 3 })).toThrow(/'n' must exceed the number of groups/);
    expect(() => wpRmanova({ ...base, nscor: 0.3 })).toThrow(/'nscor' must be in \[1\/\(nm - 1\), 1\]/);
    expect(() => wpRmanova({ ...base, nscor: 1.01 })).toThrow(/'nscor'/);
    expect(() => wpRmanova({ ...base, ng: 2.5 })).toThrow(/'ng'/);
    expect(() => wpRmanova({ ...base, f: -0.1 })).toThrow(/'f' must be non-negative/);
    expect(() => wpRmanova({ ...base, alpha: 1 })).toThrow(/'alpha'/);
    expect(() => wpRmanova({ ...base, power: 0.8 })).toThrow(/exactly one of 'n', 'f' and 'power'/);
    expect(() => wpRmanova({ ng: 3, nm: 4, f: 0.25 })).toThrow(/exactly one/);
    expect(() => wpRmanova({ ...base, type: 3 as never })).toThrow(/'type'/);
    expect(() => wpRmanova({ ng: 3, nm: 4, f: 0, power: 0.8 })).toThrow(/'f' is 0/);
    expect(() => wpRmanova({ n: 30, ng: 3, nm: 4, power: 0.01 })).toThrow(/at or below alpha/);
  });

  it("wpCorrelation: |r| and |rho0| at 1, n at most 3 + p, the unknown", () => {
    expect(() => wpCorrelation({ n: 50, r: 1.01 })).toThrow(/'r' must be between -1 and 1/);
    // |r| = 1: the limit of the power, as R (experiments/ssize144-log.md: R's 1 on the side of r, 0 on the other)
    const at = (r: number, alternative: "two.sided" | "greater" | "less") => wpCorrelation({ n: 20, r, alternative }).power;
    expect([at(1, "two.sided"), at(1, "greater"), at(1, "less")]).toEqual([1, 1, 0]);
    expect([at(-1, "two.sided"), at(-1, "greater"), at(-1, "less")]).toEqual([1, 0, 1]);
    expect(wpCorrelation({ n: 20, r: 1, rho0: 0.3 }).power).toBe(1);
    expect(() => wpCorrelation({ n: 50, r: 0.3, rho0: -1 })).toThrow(/'rho0'/);
    expect(() => wpCorrelation({ n: 5, r: 0.3, p: 2 })).toThrow(/'n' must be at least 4 and exceed 3 \+ p/);
    expect(() => wpCorrelation({ n: 3.5, r: 0.3 })).toThrow(/'n' must be at least 4/);
    expect(() => wpCorrelation({ n: 50, r: 0.3, p: 1.5 })).toThrow(/'p'/);
    expect(() => wpCorrelation({ n: 50, r: 0.3, power: 0.8 })).toThrow(/exactly one of 'n', 'r', 'power' and 'alpha'/);
    expect(() => wpCorrelation({ r: 0.3 })).toThrow(/exactly one/);
    expect(() => wpCorrelation({ n: 50, r: 0.3, alternative: "both" })).toThrow(/'arg' should be one of/);
    expect(() => wpCorrelation({ r: 0, power: 0.8 })).toThrow(/no sample size in \(4 \+ p, 1e7\) gives the power 0.8/);
    expect(() => wpCorrelation({ r: 1e-6, power: 0.8 })).toThrow(/no sample size/);
  });

  it("selectionDesign: rates, arms, n and the target", () => {
    expect(() => selectionDesign({ p: 0.2, D: 0, k: 2 })).toThrow(/'D' must be positive/);
    expect(() => selectionDesign({ p: 0.8, D: 0.3, k: 2 })).toThrow(/'p \+ D' must not exceed 1/);
    expect(() => selectionDesign({ p: -0.1, D: 0.3, k: 2 })).toThrow(/'p'/);
    expect(() => selectionDesign({ p: 0.2, D: 0.2, k: 1 })).toThrow(/'k'/);
    expect(() => selectionDesign({ p: 0.2, D: 0.2, k: 2.5 })).toThrow(/'k'/);
    expect(() => selectionDesign({ p: 0.2, D: 0.2, k: 2, n: 0 })).toThrow(/'n' must be a positive integer/);
    expect(() => selectionDesign({ p: 0.2, D: 0.2, k: 2, n: 10, probability: 0.9 })).toThrow(/either 'n' or/);
    expect(() => selectionDesign({ p: 0.2, D: 0.2, k: 2, probability: 1.5 })).toThrow(/'probability'/);
    expect(() => selectionDesign({ p: 0.2, D: 0.01, k: 3, nMax: 50 })).toThrow(/does not reach 0.9 with at most 50 patients/);
  });
});

describe("the warning of a true difference on the null side (Choice 5)", () => {
  afterEach(() => setWarningHandler(null));

  it("is passed to the handler with the function's name, and the value is R's", () => {
    const seen: string[] = [];
    setWarningHandler((m, s) => seen.push(`${s}: ${m}`));
    // R: TwoSampleMean.NIS(0.05, 0.2, 0.1, 1, 0.05, 0) = 49.460457856158108 (the mirrored feasible call's value)
    expect(twoSampleMeanNis(0.05, 0.2, 0.1, 1, 0.05, 0)).toBeCloseTo(49.460457856158108, 10);
    // R: Cox.Equivalence(0.05, 0.2, log(2), 0.5, 0.8, 0.5) = 1147.7893106457998
    expect(relativeError(coxEquivalence(0.05, 0.2, Math.log(2), 0.5, 0.8, 0.5), 1147.7893106457998)).toBeLessThan(1e-12);
    expect(seen).toEqual([`twoSampleMeanNis: ${NULL_SIDE}`, `coxEquivalence: ${NULL_SIDE}`]);
    seen.length = 0;
    twoSampleMeanNis(0.05, 0.2, 0.1, 1, -0.05, 0);
    coxEquivalence(0.05, 0.2, 0.1, 0.5, 0.8, 0.5);
    expect(seen).toEqual([]);
  });
});

describe("edge cases", () => {
  const rel = (a: number, b: number): number => relativeError(a, b);

  it("scale: the means and the hazards keep the size over 300 orders of magnitude", () => {
    const n = twoSampleMeanEquality(0.05, 0.2, 1, 1, 0.1);
    expect(rel(twoSampleMeanEquality(0.05, 0.2, 1e-200, 1, 1e-201), n)).toBeLessThan(1e-14);
    expect(rel(twoSampleMeanEquality(0.05, 0.2, 1e200, 1, 1e199), n)).toBeLessThan(1e-14);
    expect(rel(twoSampleMeanNis(0.05, 0.2, 1e-200, 1, -1e-201, 1e-201), twoSampleMeanNis(0.05, 0.2, 1, 1, -0.1, 0.1))).toBeLessThan(1e-14);
    const s = twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 3, 1, 0.5);
    for (const c of [1e-150, 1e-10, 1e10, 1e150]) {
      expect(rel(twoSampleSurvivalEquality(0.05, 0.2, c, 2 * c, 1, 3 / c, 1 / c, 0.5 * c), s)).toBeLessThan(1e-12);
    }
    const cox = coxEquality(0.05, 0.2, 1e-150, 0.5, 0.8);
    expect(Number.isFinite(cox) && cox > 1e300).toBe(true);
    // McNemar: psai over the doubles' range; psai and 1/psai give the same size (the discordant cells swapped)
    expect(rel(mcnemarSampleSize(0.05, 0.2, 1e300, 0.3), mcnemarSampleSize(0.05, 0.2, 1e-300, 0.3))).toBeLessThan(1e-14);
    expect(rel(mcnemarSampleSize(0.05, 0.2, 4, 0.3), mcnemarSampleSize(0.05, 0.2, 0.25, 0.3))).toBeLessThan(1e-14);
  });

  it("extreme ratios and levels", () => {
    for (const k of [1e-10, 1e10]) {
      expect(Number.isFinite(twoSampleProportionEquality(0.05, 0.2, 0.3, 0.5, k))).toBe(true);
      expect(Number.isFinite(twoSampleSurvivalEquality(0.05, 0.2, 1, 2, k, 3, 1, 0.5))).toBe(true);
    }
    // alpha far in the tail: the upper-tail quantile (R's qnorm(1 - alpha) is qnorm(1) = Inf below 1.1e-16)
    expect(twoSampleMeanEquality(1e-300, 0.2, 1, 1, 0.5)).toBeGreaterThan(twoSampleMeanEquality(1e-200, 0.2, 1, 1, 0.5));
    expect(Number.isFinite(twoSampleMeanEquality(1e-300, 1e-300, 1, 1, 0.5))).toBe(true);
    // continuity of the quantile at the switch (1e-8)
    expect(rel(twoSampleMeanEquality(1e-8 * (1 - 1e-12), 0.2, 1, 1, 0.5), twoSampleMeanEquality(1e-8, 0.2, 1, 1, 0.5))).toBeLessThan(1e-9);
    // alpha and beta near 1, where the power asked for does not exceed the level: an error (R squares a negative sum;
    // the owner's decision of 2026-12-11)
    const level = /the power \(1 - beta\) must exceed the level/;
    expect(() => coxEquality(1 - 1e-16, 1 - 1e-16, 0.5, 0.5, 0.8)).toThrow(level);
    expect(() => twoSampleMeanNis(0.9, 0.95, 1, 1, -0.5, 0)).toThrow(level);
    expect(() => twoSampleProportionEquivalence(0.9, 0.95, 0.5, 0.5, 1, 0, 0.1)).toThrow(level);
    expect(() => mcnemarSampleSize(0.95, 0.95, 2, 0.3)).toThrow(level);
    expect(Number.isFinite(twoSampleMeanNis(0.5, 0.45, 1, 1, -0.5, 0))).toBe(true); // 1 - beta = 0.55 > alpha = 0.5
  });

  it("the survival variance near gamma = 0 and gamma = lambda (the limits; R NaN at both)", () => {
    const f = (g: number): number => twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 3, 1, g);
    for (const g of [1e-300, -1e-300, 1e-16, -1e-12, 1e-9]) expect(rel(f(g), f(0))).toBeLessThan(1e-8);
    for (const lam of [1, 2]) {
      for (const e of [1e-15, -1e-15, 1e-10, -1e-10]) expect(rel(f(lam * (1 + e)), f(lam))).toBeLessThan(1e-8);
    }
    // large |gamma|: entries crowded at the start (gamma > 0) or the end (gamma < 0) of the accrual
    expect(Number.isFinite(f(800))).toBe(true);
    expect(Number.isFinite(f(-800))).toBe(true);
    expect(rel(f(800), twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 3, 1e-9, 0.5))).toBeLessThan(1e-3);
  });

  // Found by the covering arrays (stage 3, experiments/fuzz1351-ssize-trial.R; experiments/ssize144-log.md): the exact
  // values below from the formula evaluated with 120 decimal digits (Python's decimal) at the same quantiles
  it("the survival variance with entries growing to the end of the accrual (gamma T0 <= -1): to the last digits", () => {
    // (the form 1 + a b lost about |γ T0| ε / P: 2.9e-7 relative at γ T0 = −1000 with λT = 1e-4)
    const f = (l1: number, l2: number, T: number, T0: number, g: number): number => twoSampleSurvivalEquality(0.05, 0.2, l1, l2, 1, T, T0, g);
    expect(rel(f(1e-4 / 3, 1.7e-4 / 3, 3, 3, -1000 / 3), 432489353.79503572)).toBeLessThan(1e-15);
    expect(rel(f(1e-4 / 3, 1.7e-4 / 3, 3, 1.5, -500 / 1.5), 863283.23457812867)).toBeLessThan(1e-15);
    expect(rel(f(0.5, 0.8, 3, 1, -50), 103.94946760434684)).toBeLessThan(1e-15);
    expect(rel(f(0.5, 0.8, 3, 1, -1), 96.727593936138518)).toBeLessThan(1e-15);
    // continuous across the switch at γ T0 = −1
    expect(rel(f(0.5, 0.8, 3, 1, -1 + 1e-12), f(0.5, 0.8, 3, 1, -1))).toBeLessThan(1e-11);
  });

  it("the survival variance for a small event probability and every gamma above −1/T0: to a few ulp", () => {
    // (the form 1 + a b lost about ε / P: 3.8e-8 relative at λT = 1e-8, 4.5e-10 at 1e-6, 5e-12 at 1e-4; now the sum
    // (1 − E) + E P0 with a second divided difference of e^(−x): within 2.2 ulp on a grid of 900 points of λT from 1e-8
    // to 60, γT0 from −1 to 1e5 and near λT0, T0/T from 1e-6 to 1 (experiments/ssize144-log.md, 2026-12-12). The exact
    // values from the closed form with 150 decimal digits at the same quantiles; l2 = 1.7 l1 so that l2 − l1 is exact)
    const T = 3;
    const f = (lT: number, frac: number, g: (l1: number, l2: number, T0: number) => number): number => {
      const [l1, T0] = [lT / T, T * frac];
      return twoSampleSurvivalEquality(0.05, 0.2, l1, 1.7 * l1, 1, T, T0, g(l1, 1.7 * l1, T0));
    };
    const cases: [number, number, number][] = [
      [f(1e-8, 1, (_a, _b, T0) => -0.5 / T0), 9432578228.5454521, 1e-15],
      [f(1e-6, 0.5, (_a, _b, T0) => 1e-6 / T0), 57665267.970132321, 1e-15],
      [f(1e-4, 1, (_a, _b, T0) => 30 / T0), 447433.90838449117, 1e-15],
      [f(0.01, 1e-3, (l1) => l1), 4358.2905786603696, 1e-15],
      [f(1, 1e-6, (_a, _b, T0) => 1e5 / T0), 81.979766100606327, 1e-15],
      [f(60, 0.5, () => 0), 62.31049421758771, 1e-15],
      [f(1e-6, 1, (_l1, l2) => l2), 86497875.329517618, 1e-15],
    ];
    for (const [got, want, tol] of cases) expect(rel(got, want)).toBeLessThan(tol);
    // the same sizes at any scale of the hazards (the lengths divided by it)
    for (const c of [1e-150, 1e150]) {
      expect(rel(twoSampleSurvivalEquality(0.05, 0.2, (1e-8 / T) * c, (1.7e-8 / T) * c, 1, T / c, T / c, (-0.5 / T) * c), 9432578228.5454521)).toBeLessThan(1e-14);
    }
  });

  it("McNemar with psai far from 1 and paid near 1: to the last digits", () => {
    // ((c − √π)(c + √π) lost the digits of c − 1: 2e-12 relative at psai = 1e10, paid = 1)
    expect(rel(mcnemarSampleSize(0.05, 0.2, 1e10, 1), 3.841524804406316)).toBeLessThan(1e-15);
    expect(rel(mcnemarSampleSize(5e-9, 1e-12, 1e10, 1), 34.19106740141599)).toBeLessThan(1e-14);
    expect(rel(mcnemarSampleSize(0.05, 0.2, 1e-10, 1), mcnemarSampleSize(0.05, 0.2, 1e10, 1))).toBeLessThan(1e-9);
  });

  it("a power not above the level is an error also where the size is Infinity (p1 = p2, psai = 1)", () => {
    const level = /the power \(1 - beta\) must exceed the level/;
    expect(() => twoSampleProportionEquality(0.9, 0.95, 0.3, 0.3, 1)).toThrow(level);
    expect(() => twoSampleProportionEquality(0.9, 0.95, 0, 0, 1)).toThrow(level);
    expect(() => mcnemarSampleSize(0.95, 0.95, 1, 0.3)).toThrow(level);
    expect(twoSampleProportionEquality(0.05, 0.2, 0.3, 0.3, 1)).toBe(Infinity);
    expect(mcnemarSampleSize(0.05, 0.2, 1, 0.3)).toBe(Infinity);
  });

  it("wpCorrelation: r and rho0 near ±1, huge n", () => {
    expect(wpCorrelation({ n: 30, r: 1 - 1e-12 }).power).toBeCloseTo(1, 12);
    expect(wpCorrelation({ n: 30, r: -(1 - 1e-12), alternative: "less" }).power).toBeCloseTo(1, 12);
    const p = wpCorrelation({ n: 30, r: 0.5, rho0: 1 - 1e-12, alternative: "greater" }).power;
    expect(p >= 0 && p < 1e-6).toBe(true);
    expect(wpCorrelation({ n: 1e7, r: 0.01 }).power).toBeCloseTo(1, 12);
    // the root at the upper end of n (1e7)
    const solved = wpCorrelation({ r: 0.001, power: 0.8 }).n;
    expect(solved > 7e6 && solved < 1e7).toBe(true);
  });

  it("wpRmanova: nscor at its bounds, huge and small n", () => {
    const lo = wpRmanova({ n: 40, ng: 2, nm: 5, f: 0.25, nscor: 1 / 4, type: 1 }).power;
    expect(lo > 0.05 && lo < 1).toBe(true);
    expect(wpRmanova({ n: 1e12, ng: 3, nm: 4, f: 0.1 }).power).toBe(1);
    const small = wpRmanova({ n: 3 + 1e-6, ng: 3, nm: 4, f: 0.5 }).power;
    expect(small >= 0 && small < 0.1).toBe(true);
    // a tiny effect needs n beyond 1e7: found by widening the interval
    const n = wpRmanova({ ng: 3, nm: 4, f: 1e-4, power: 0.8 }).n;
    expect(n > 1e8).toBe(true);
    expect(wpRmanova({ n, ng: 3, nm: 4, f: 1e-4 }).power).toBeCloseTo(0.8, 10);
  });

  it("selectionDesign: up to 6 arms and large n, fast", () => {
    const t = performance.now();
    const d = selectionDesign({ p: 0.2, D: 0.05, k: 6 });
    expect(d.probability).toBeGreaterThanOrEqual(0.9);
    expect(selectionDesign({ p: 0.2, D: 0.05, k: 6, n: d.n - 1 }).probability).toBeLessThan(0.9);
    expect(selectionDesign({ p: 0.2, D: 0.01, k: 6, n: 10000 }).probability).toBeGreaterThan(0.5);
    // no response in any arm is possible: the all-zero tie is broken at random (probability 1/k of it)
    expect(selectionDesign({ p: 0, D: 1e-9, k: 4, n: 1 }).probability).toBeCloseTo(0.25, 8);
    // the best arm responds always and the others never: selected surely
    expect(selectionDesign({ p: 0, D: 1, k: 6, n: 1 }).probability).toBe(1);
    // a best rate of 1 given as a sum that rounds just above 1
    expect(selectionDesign({ p: 0.2, D: 0.8 + Number.EPSILON, k: 3, n: 5 }).probability).toBeGreaterThan(0.99);
    noteTime(performance.now() - t, 2000);
  });
});

// The independent review before 1.44.0's release (2026-12-12)
describe("the review's findings", () => {
  it("mcnemarSampleSize checks the level on z(1 − α/2) + z(1 − β) whatever psai", () => {
    expect(() => mcnemarSampleSize(0.95, 0.6, 100, 1)).toThrow(/must exceed the level/);
    expect(() => mcnemarSampleSize(0.95, 0.6, 1.0001, 1)).toThrow(/must exceed the level/);
  });
  it("selectionDesign: more than 1001 arms (the binomial coefficients in logs), and n below 2^24", () => {
    const at = (k: number) => selectionDesign({ p: 0.2, D: 0.15, k, n: 20 }).probability;
    const p1000 = at(1000);
    const p1001 = at(1001);
    const p1100 = at(1100);
    expect(p1000).toBeGreaterThan(0.05);
    expect(Number.isFinite(p1100)).toBe(true);
    // the two forms meet at the switch: 1001 arms (logs) just below 1000 arms (the plain sum)
    expect(p1001).toBeLessThan(p1000);
    expect(p1001 / p1000).toBeGreaterThan(0.99);
    expect(p1100).toBeLessThan(p1001);
    expect(() => selectionDesign({ p: 0.2, D: 0.15, k: 3, n: 2 ** 24 })).toThrow(/below 2\^24/);
    expect(() => selectionDesign({ p: 0.2, D: 0.15, k: 3, nMax: 2 ** 24 })).toThrow(/below 2\^24/);
  });
  it("survival: gamma × taccrual beyond the doubles gives the limit 1 − e^(−λT) of every entry at the start", () => {
    const huge = twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 20, 10, 1e308);
    const large = twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 20, 10, 1e306);
    expect(Number.isFinite(huge)).toBe(true);
    expect(Math.abs(huge - large) / large).toBeLessThan(1e-14);
  });
});
