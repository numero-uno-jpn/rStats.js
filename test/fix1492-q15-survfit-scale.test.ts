// The curves of a Cox model are products of a baseline hazard and exp(x'b), which must not under- or overflow where the
// product does not (experiments/fix1492/Q15; coxph#509 of the random comparison with R).
import { describe, expect, it } from "vitest";
import { coxph, coxphResiduals, crr, predictCrr, survfitCoxph } from "../src/index.js";

const x = [86, 66, 61, 28, 71, 113, 82, 64, 68, 60, 64, 104, 38, 82, 97, 69, 89, 55, 68, 94, 91, 79, 72, 60, 108, 64, 64, 54, 95, 52, 58, 60, 1000081, 94].map((v) => v / 100);
const g = "1111111111110000000000002222222222".split("");
const h = "BBBBBBBBBBBBBBBBAAAAAAAAAAAAAAAAAA".split("");
const status = [0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0];
const time = [545, 1515, 59, 473, 22, 1273, 1063, 1119, 324, 794, 48, 211, 89, 1072, 2437, 602, 24, 669, 507, 2706, 102, 34, 397, 65, 2113, 496, 354, 170, 845, 141, 1942, 1596, 2500, 29];
const start = time.map((t, i) => (i % 3 === 0 ? 0 : t / 2));
const formulas = ["Surv(time, status) ~ x + g + strata(h)", "Surv(time, status) ~ x + g", "Surv(start, time, status) ~ x + g"];

/** The cumulative hazard of a profile by the definition (Efron = Breslow: no tied events), on the log scale */
const byDefinition = (beta: number[], of: number, profile: number[], stratum?: string): Map<number, number> => {
  const score = (i: number): number => beta[0]! * (x[i]! - profile[0]!) + beta[1]! * ((g[i] === "1" ? 1 : 0) - profile[1]!) + beta[2]! * ((g[i] === "2" ? 1 : 0) - profile[2]!);
  const out = new Map<number, number>();
  let sum = 0;
  for (const i of time.map((_, k) => k).filter((k) => stratum === undefined || h[k] === stratum).sort((a, b) => time[a]! - time[b]!)) {
    if (status[i] === 1) {
      const risk = time.flatMap((t, k) => (t >= time[i]! && (stratum === undefined || h[k] === stratum) && (of !== 2 || start[k]! < time[i]!) ? [score(k)] : []));
      const top = Math.max(...risk);
      sum += Math.exp(-top - Math.log(risk.reduce((s, v) => s + Math.exp(v - top), 0)));
    }
    out.set(time[i]!, sum);
  }
  return out;
};

describe.each([0, 1, 2])("survfitCoxph with a point far from the others, formula %d", (of) => {
  const reference = coxph(formulas[of]!, { x, g, h, status, time, start });
  it.each([[0, 1], [1e5, 1], [-3000, 1], [0, 1e-4], [1e5, 1000]])("origin %d, unit %d", (origin, unit) => {
    const d = { x: x.map((v) => (v + origin) * unit), g, h, status, time, start };
    const fit = coxph(formulas[of]!, d);
    expect(fit.loglik[1]).toBeCloseTo(reference.loglik[1]!, 7);
    const newdata = { x: [d.x[0]!, d.x[5]!, d.x[32]!], g: ["1", "0", "2"] };
    const given = survfitCoxph(fit, { newdata }), base = survfitCoxph(reference, { newdata: { x: [x[0]!, x[5]!, x[32]!], g: newdata.g } });
    const profiles = [[x[0]!, 1, 0], [x[5]!, 0, 0], [x[32]!, 0, 1]];
    profiles.forEach((profile, c) => {
      for (const [k, t] of given.time.entries()) {
        const expected = byDefinition(reference.coefficients, of, profile, of === 0 ? given.strata![k]!.replace(/.*=/, "") : undefined).get(t)!;
        expect(Math.abs(given.cumhaz[c]![k]! - expected)).toBeLessThan(1e-5 * Math.max(1e-6, expected));
        expect(given.surv[c]![k]!).toBeCloseTo(Math.exp(-expected), 8);
        expect(given.stdErr[c]![k]!).not.toBeNaN();
        expect(Math.abs(given.stdErr[c]![k]! - base.stdErr[c]![k]!)).toBeLessThan(1e-4 * Math.max(1e-6, base.stdErr[c]![k]!));
      }
    });
    // (at the means of the covariates the hazard is 0 to double precision: R gives 1 as well)
    const mean = survfitCoxph(fit);
    expect(mean.surv[0]!.slice(0, 3)).toEqual([1, 1, 1]);
    for (const v of [mean.surv[0]!, mean.stdErr[0]!, mean.lower[0]!, mean.upper[0]!, mean.cumhaz[0]!]) expect(v.some(Number.isNaN)).toBe(false);
    if (of < 2) {
      const own = coxphResiduals(fit, { type: "martingale" }) as unknown as number[], other = coxphResiduals(reference, { type: "martingale" }) as unknown as number[];
      own.forEach((v, i) => expect(v).toBeCloseTo(other[i]!, 6));
    }
  });
});

it("predictCrr does not depend on the origin either", () => {
  const cause = status.map((s, i) => (s === 0 ? 0 : i % 4 === 0 ? 2 : 1));
  const at = (origin: number): number[][] => {
    const rows = x.map((v, i) => [v + origin, g[i] === "1" ? 1 : 0, g[i] === "2" ? 1 : 0]);
    return predictCrr(crr(time, cause, rows), [rows[0]!, rows[5]!, rows[32]!]) as unknown as number[][];
  };
  const own = at(0);
  for (const origin of [1e5, -3000]) at(origin).forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(own[i]![j]!, 7)));
});
