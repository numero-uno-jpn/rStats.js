// K5 (experiments/fix1492/K/findings.md): predictions after a fit on a covariate with a far origin (dates) are those of
// the same fit at the origin: the model is the same.
import { describe, expect, it } from "vitest";
import { coxph } from "../src/models/coxph.js";
import { crr, predictCrr } from "../src/models/competingRisks.js";
import { survfit } from "../src/models/survival.js";

let state = 5;
const random = (): number => (state = (state * 16807) % 2147483647) / 2147483647;

const n = 60, c: number[] = [], z: number[] = [], time: number[] = [], status: number[] = [], g: string[] = [];
for (let i = 0; i < n; i++) {
  c.push(Math.round(100 * random()) / 100);
  z.push(i % 2);
  g.push("ab"[i % 3 === 0 ? 1 : 0]!);
  time.push(Math.ceil(-Math.log(random()) * 20 * Math.exp(-2 * c[i]! + z[i]! * c[i]!)));
  status.push(random() < 0.8 ? 1 : 0);
}

const close = (got: number[][], want: number[][], digits: number) => {
  expect(got.length).toBe(want.length);
  got.forEach((row, a) => row.forEach((v, b) => expect(v).toBeCloseTo(want[a]![b]!, digits)));
};

describe("survfit of a Cox model after a move of the covariate", () => {
  // (the default profile of a fit with an interaction, the means of the columns, is no subject of the data and moves with
  // the origin by its definition, as R's: only curves for new data are compared)
  for (const formula of ["Surv(time, status) ~ c * z", "Surv(time, status) ~ c * z + strata(g)"]) {
    it(formula, () => {
      const curve = (k: number) => survfit(coxph(formula, { time, status, z, g, c: c.map((v) => v + k) }),
        { newdata: { c: [0.7 + k, 0.2 + k], z: [1, 0] } });
      const want = curve(0), got = curve(45000);
      close(got.surv, want.surv, 6);
      close(got.stdErr, want.stdErr, 5);
      close(got.lower.map((r) => r.map((v) => (Number.isNaN(v) ? -1 : v))), want.lower.map((r) => r.map((v) => (Number.isNaN(v) ? -1 : v))), 5);
    });
  }
});

describe("predictCrr after a move of the covariate", () => {
  it("x + 45000", () => {
    const event = status.map((v, i) => (v === 0 ? 0 : i % 4 === 0 ? 2 : 1));
    const curve = (k: number) => predictCrr(crr(time, event, c.map((v) => [v + k])), [[0.7 + k], [0.2 + k]]);
    const want = curve(0);
    close(curve(45000), want, 7);
    close(curve(-45000), want, 7);
  });
});
