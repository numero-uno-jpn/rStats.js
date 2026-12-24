import { describe, expect, it } from "vitest";
import { survfit } from "../src/index.js";

const time = [2, 3, 5, 6, 7, 9, 3, 4, 6, 8, 10, 11];
const status = [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1];
const w = [1.5, 0.7, 1.2, 0.9, 1.1, 0.6, 1.3, 0.8, 2, 1.4, 0.5, 1.7];
const id = [1, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 9];
const group = [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2];

// The estimator itself, from its definition (Kaplan-Meier, or exp(-H) with H Nelson-Aalen or Fleming-Harrington)
function curve(rows: readonly number[], v: readonly number[], times: readonly number[], stype: 1 | 2, ctype: 1 | 2): number[] {
  return times.map((t) => {
    let S = 1, H = 0;
    for (const u of [...new Set(rows.filter((r) => status[r] === 1 && time[r]! <= t).map((r) => time[r]!))].sort((a, b) => a - b)) {
      const events = rows.filter((r) => status[r] === 1 && time[r] === u);
      const d = events.reduce((a, r) => a + v[r]!, 0);
      const n = rows.filter((r) => time[r]! >= u).reduce((a, r) => a + v[r]!, 0);
      S *= 1 - d / n;
      if (ctype === 1) H += d / n;
      else events.forEach((_, k) => { H += (d / events.length) / (n - (k * d) / events.length); });
    }
    return stype === 1 ? S : Math.exp(-H);
  });
}

// The infinitesimal jackknife: the variance of S is the sum over subjects of (sum over its rows of w_r dS/dw_r)^2
function jackknife(rows: readonly number[], v: readonly number[], subject: readonly number[], times: readonly number[],
  stype: 1 | 2, ctype: 1 | 2): number[] {
  const h = 1e-6;
  const scores = new Map<number, number[]>();
  for (const r of rows) {
    const at = (factor: number) => curve(rows, v.map((x, i) => (i === r ? x * factor : x)), times, stype, ctype);
    const up = at(1 + h), down = at(1 - h);
    const sum = scores.get(subject[r]!) ?? times.map(() => 0);
    up.forEach((x, t) => { sum[t]! += (x - down[t]!) / (2 * h); });
    scores.set(subject[r]!, sum);
  }
  const all = [...scores.values()];
  return times.map((_, t) => Math.sqrt(all.reduce((a, s) => a + s[t]! ** 2, 0)));
}

describe("survfit: the robust standard error of S is the infinitesimal jackknife's", () => {
  for (const stype of [1, 2] as const) for (const ctype of [1, 2] as const) {
    for (const strata of [false, true]) for (const withId of [false, true]) {
      // stype 2 with non-integer weights is not supported: integer weights there
      const weights = stype === 2 ? w.map((v) => Math.ceil(v)) : w;
      it(`stype ${stype}, ctype ${ctype}, strata ${strata}, id ${withId}`, () => {
        const options = { stype, ctype, robust: true, ...(strata ? { group } : {}),
          ...(withId ? { id, start: time.map(() => 0) } : {}) };
        const fit = survfit(time, status, { ...options, weights });
        const subject = withId ? id : time.map((_, i) => i);
        // one jackknife per curve, at the curve's own times
        const expected: number[] = [];
        for (const g of strata ? [1, 2] : [0]) {
          const rows = time.map((_, i) => i).filter((i) => g === 0 || group[i] === g);
          const times = [...new Set(rows.map((r) => time[r]!))].sort((a, b) => a - b);
          expected.push(...jackknife(rows, weights, subject, times, stype, ctype));
        }
        expect(fit.stdErr.length).toBe(expected.length);
        fit.stdErr.forEach((se, t) => {
          if (!(fit.surv[t]! > 0)) return;
          expect(se).toBeCloseTo(expected[t]!, 6);
          // log limits (the default) come from the same standard error: se(log S) = se(S) / S
          const half = 1.959963984540054 * expected[t]! / fit.surv[t]!;
          expect(fit.lower[t]!).toBeCloseTo(fit.surv[t]! * Math.exp(-half), 6);
          expect(fit.upper[t]!).toBeCloseTo(Math.min(1, fit.surv[t]! * Math.exp(half)), 6);
        });
      });
    }
  }
});
