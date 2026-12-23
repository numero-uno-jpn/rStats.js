// The empty string is a missing value in a column of weights, as in the other columns (1.49.2): the row is left out.
import { describe, expect, it } from "vitest";
import { coxme } from "../src/models/coxme.js";
import { coxph } from "../src/models/coxph.js";
import { survreg } from "../src/models/survreg.js";

const time = [5, 8, 2, 9, 4, 7, 3, 6, 10, 1, 12, 11];
const status = [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1];
const x = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1];
const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"];
const w = [1, 2, 1, 1, 2, 1, 1, 1, 2, 1, 1, 2];

describe("weights given by the name of a column that holds \"\"", () => {
  for (const missing of ["", null, NaN]) {
    it(`${JSON.stringify(missing)}: coxph, survreg and coxme leave the row out`, () => {
      const d = { time, status, x, g, w: w.map((v, i) => (i === 4 ? missing : v)) } as never;
      const cut = <T>(v: readonly T[]): T[] => v.filter((_, i) => i !== 4);
      const e = { time: cut(time), status: cut(status), x: cut(x), g: cut(g), w: cut(w) };
      expect(coxph("Surv(time, status) ~ x", d, { weights: "w" }).coefficients).toEqual(coxph("Surv(time, status) ~ x", e, { weights: "w" }).coefficients);
      expect(survreg("Surv(time, status) ~ x", d, { weights: "w" }).coefficients).toEqual(survreg("Surv(time, status) ~ x", e, { weights: "w" }).coefficients);
      const f = "Surv(time, status) ~ x + (1 | g)";
      expect(coxme(f, d, { weights: "w", vfixed: [0.5] }).coefficients).toEqual(coxme(f, e, { weights: "w", vfixed: [0.5] }).coefficients);
    });
  }
});
