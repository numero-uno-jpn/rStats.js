import { expect, it } from "vitest";
import { clm } from "../src/models/clm.js";

it("clm: coefficients at 0 of a scale covariate far from 0 that no double holds come with a warning", () => {
  const z = [0.87, 0.55, 0.92, 0.1, 0.33, 0.71, 0.48, 0.05, 0.64, 0.26, 0.99, 0.4, 0.18, 0.79, 0.58, 0.02, 0.83, 0.36, 0.12, 0.68];
  const y = z.map((v, i) => ["a", "b", "c"][Math.min(2, Math.max(0, Math.round(1 + (0.4 + 2 * v) * Math.sin(5 * i + 1))))]!);
  const at = (c: number) => clm("y ~ x", { x: z.map((v) => v + c), y }, { scale: "~ x" });
  const near = at(0), far = at(1e5);
  expect(near.warnings.join()).not.toMatch(/too large or too small/);
  expect(far.logLik).toBeCloseTo(near.logLik, 6);
  expect(far.coefficients.some((v) => !Number.isFinite(v))).toBe(true);
  expect(far.warnings.join()).toMatch(/centre those covariates/);
});

it("clm: the same warning where they are too small for a number", () => {
  const rows = Array.from({ length: 160 }, (_, i) => ({ z: i % 4, x: ((7 * i) % 40) / 10 - 2, u: ((61 * i) % 160 + 0.5) / 160 }));
  const y = rows.map(({ z, x, u }) => { const v = 0.4 * x + Math.exp(-0.6 * z) * Math.log(u / (1 - u)); return v < -0.7 ? "a" : v < 0.7 ? "b" : "c"; });
  const at = (c: number) => clm("y ~ x", { x: rows.map((r) => r.x), z: rows.map((r) => r.z + c), y }, { scale: "~ z" });
  const near = at(0), year = at(2020);
  expect(near.warnings).toEqual([]);
  expect(year.logLik).toBeCloseTo(near.logLik, 6);
  expect(year.coefficients.slice(0, 3)).toEqual([0, 0, 0]);
  expect(year.warnings.join()).toMatch(/centre those covariates/);
  // (coefficients near 1e-191, whose variances are 0; those near 1e-137 have their standard errors)
  expect(at(700).warnings.join()).toMatch(/centre those covariates/);
  expect(at(500).warnings).toEqual([]);
});
