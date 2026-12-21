// 1.33.0: medpolish and line against R (experiments/rest133-medpolish-line.json, rest133-log.md 4; Decisions 15-18).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { line, medpolish } from "../src/models/tukeyEda.js";
import { rnorm } from "../src/random/continuous.js";
import { setSeed } from "../src/random/rng.js";

const R = JSON.parse(readFileSync(new URL("../experiments/rest133-medpolish-line.json", import.meta.url), "utf8"));
const num = (v: unknown): number => (v === "NA" || v === "NaN" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : (v as number));
const close = (a: number[], b0: unknown, tol = 1e-12, what = ""): void => {
  const b = ([b0].flat() as unknown[]).map(num);
  expect(a.length, what).toBe(b.length);
  a.forEach((v, i) => (Number.isNaN(b[i]!) ? expect(v, `${what}[${i}]`).toBeNaN() : !Number.isFinite(b[i]!) ? expect(v).toBe(b[i]) : expect(Math.abs(v - b[i]!), `${what}[${i}] ${v} vs ${b[i]}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b[i]!)))));
};
const colMajor = (z: number[][]): number[] => z[0]!.flatMap((_, j) => z.map((r) => r[j]!));
const byCol = (v: number[], nr: number, nc: number): number[][] => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => v[j * nr + i]!));
const deaths = [[14, 15, 14], [7, 4, 7], [8, 2, 10], [15, 9, 10], [0, 2, 0]];

describe("medpolish", () => {
  const check = (m: ReturnType<typeof medpolish>, e: any, what: string): void => {
    close([m.overall], e.overall, 1e-12, what);
    close(m.row, e.row, 1e-12, what);
    close(m.col, e.col, 1e-12, what);
    close(colMajor(m.residuals), e.residuals, 1e-12, what);
    expect(m.warnings, what).toEqual([e.warnings].flat());
  };
  it("medpolish: R's fixtures", () => {
    check(medpolish(deaths), R.deaths, "deaths");
    check(medpolish(deaths, { eps: 0.5 }), R.deaths_eps_big, "eps big");
    check(medpolish(deaths, { eps: 0 }), R.deaths_eps_zero, "eps 0");
    check(medpolish(deaths, { maxiter: 1 }), R.deaths_maxiter1, "maxiter 1");
    check(medpolish(deaths, { maxiter: 2 }), R.deaths_maxiter2, "maxiter 2");
    const xn = deaths.map((r) => [...r]); xn[1]![1] = NaN;
    check(medpolish(xn, { naRm: true }), R.na_true, "na");
    check(medpolish(byCol([1, NaN, NaN, 4, 5, 6], 2, 3), { naRm: true }), R.na_checker, "checker");
    check(medpolish(byCol([1, 9, 2, 8, 3, 7, 12, 1, 5, 6, 2, 11, 4, 10, 3, 13, 0, 6], 3, 6)), R.slow, "slow");
    check(medpolish(byCol([1, 2, 3, 4, 5, 6, 7, 8], 2, 4)), R.ties_even, "ties");
    check(medpolish(byCol([1, 2, 3, 4, 5, 6, 7, 8], 4, 2)), R.ties_even_rows4, "ties4");
    check(medpolish([[5]]), R.one_by_one, "1x1");
    check(medpolish([[1, 5, 2, 8]]), R.one_row, "row");
    check(medpolish([[1, 2, 4].map((a) => 0 + a), [1, 2, 4].map((a) => 10 + a), [1, 2, 4].map((a) => 20 + a), [1, 2, 4].map((a) => 30 + a)].length ? byCol([1, 2, 4, 11, 12, 14, 21, 22, 24, 31, 32, 34], 3, 4) : []), R.additive_exact, "additive");
    check(medpolish(deaths.map((r) => r.map((v) => v * 1e8))), R.scale_1e8, "scale");
    check(medpolish(deaths.map((r) => r.map((v) => v + 1e10))), R.shift_1e10, "shift");
    check(medpolish(byCol(Array.from({ length: 12 }, (_, i) => i + 1), 3, 4)), R.integer, "integer");
    setSeed(11);
    const big = byCol(rnorm(60, { mean: 10, sd: 3 }).map((v) => Math.round(v * 10) / 10), 6, 10);
    check(medpolish(big), R.big, "big");
    check(medpolish(big, { maxiter: 3, eps: 1e-12 }), R.big_maxiter, "big maxiter");
  });
  it("Decisions 15, 16", () => {
    const m0 = medpolish(deaths, { maxiter: 0 });
    expect([m0.overall, m0.converged, m0.warnings]).toEqual([0, false, ["medpolish() did not converge in 0 iterations"]]);
    const xn = deaths.map((r) => [...r]); xn[1]![1] = NaN;
    expect(() => medpolish(xn)).toThrow("missing or infinite values in 'x' (use naRm: true)");
    // R prints "1: 19" and "Final: 19": the second iteration converges
    expect(medpolish(deaths).trace).toEqual([19, 19]);
  });
});

describe("line", () => {
  const cars = { speed: [4, 4, 7, 7, 8, 9, 10, 10, 10, 11, 11, 12, 12, 12, 12, 13, 13, 13, 13, 14, 14, 14, 14, 15, 15, 15, 16, 16, 17, 17, 17, 18, 18, 18, 18, 19, 19, 19, 20, 20, 20, 20, 20, 22, 23, 24, 24, 24, 24, 25],
    dist: [2, 10, 4, 22, 16, 10, 18, 26, 34, 17, 28, 14, 20, 24, 28, 26, 34, 34, 46, 26, 36, 60, 80, 20, 26, 54, 32, 40, 32, 40, 50, 42, 56, 76, 84, 36, 46, 68, 32, 48, 52, 56, 64, 66, 54, 70, 92, 93, 120, 85] };
  it("line: R's fixtures", () => {
    const c = line(cars.speed, cars.dist);
    close(c.coefficients, R.line_cars.coef);
    close(c.fitted, R.line_cars.fitted);
    for (let i = 1; i <= 5; i++) close(line(cars.speed, cars.dist, { iter: i }).coefficients, R.line_cars_iter[i - 1], 1e-12, `iter ${i}`);
    close(line(cars.speed, cars.dist, { iter: 100 }).coefficients, R.line_iter_big.coef, 1e-10);
    const AS = { x: [-4, -3, -2, -1, 0, 1, 2, 3, 12], y: [0, 0, 0, 0, 0, 0, -15, 15, 3] };
    for (let i = 1; i <= 10; i++) close(line(AS.x, AS.y, { iter: i }).coefficients, R.line_AS[i - 1], 1e-12, `AS ${i}`);
    const yy = [2, 5, 3, 8, 7, 12, 9, 15, 14, 20, 18, 25, 22, 30];
    for (let n = 2; n <= 14; n++) close(line(Array.from({ length: n }, (_, i) => i + 1), yy.slice(0, n)).coefficients, R[`line_n${n}`].coef, 1e-12, `n${n}`);
    const sq = (k: number): number[] => Array.from({ length: k }, (_, i) => i ** 2);
    const cube = (k: number): number[] => Array.from({ length: k }, (_, i) => (i + 1) ** 3);
    for (let n = 6; n <= 13; n++) {
      if (R[`line_sq_n${n}`]?.coef) close(line(Array.from({ length: n }, (_, i) => i + 1), sq(n)).coefficients, R[`line_sq_n${n}`].coef, 1e-12, `sq${n}`);
      close(line(Array.from({ length: n }, (_, i) => i + 1), cube(n)).coefficients, R[`line_cube_n${n}`].coef, 1e-12, `cube${n}`);
    }
    const xu = [7, 2, 9, 4, 1, 12, 5, 3, 8, 10, 6, 11];
    const yu = [5, 1, 8, 3, 2, 11, 4, 2, 7, 9, 5, 10].map((v, i) => v + [0.2, -0.1, 0.3, 0.1, -0.2, 0.4, 0, -0.3, 0.1, 0.2, -0.1, 0][i]!);
    close(line(xu, yu).coefficients, R.line_unsorted.coef);
    close(line([1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4], [1, 2, 3, 2, 4, 3, 5, 4, 6, 6, 5, 8]).coefficients, R.line_ties.coef);
    close(line([1, 1, 1, 1, 1, 1, 1, 2, 3, 4], [1, 2, 3, 4, 5, 6, 7, 9, 8, 12]).coefficients, R.line_ties_heavy.coef);
    close(line(Array.from({ length: 9 }, (_, i) => i + 1), new Array<number>(9).fill(4)).coefficients, R.line_all_same_y.coef);
    const inf = line(Array.from({ length: 12 }, (_, i) => i + 1), [2, 5, Infinity, 8, 7, 12, 9, 15, 14, 20, 18, 25]);
    close(inf.coefficients, R.line_inf.coef);
    close(inf.residuals, R.line_inf.residuals);
    close(line([1, 2, 3, 4, 5, NaN, 7, 8, 9, 10, 11, 12], [2, 5, 3, 8, 7, 12, 9, 15, 14, 20, 18, 25]).fitted, R.line_na_x.fitted);
    close(line([2, 5, 3, 8, 7, 12, 9, 15, 14]).coefficients, R.line_one_arg);
    close(line(cars.speed.map((v) => v * 1e8), cars.dist).coefficients, R.line_scale_1e8.coef);
  });
  it("errors (Decisions 18)", () => {
    expect(() => line([1], [2])).toThrow("insufficient observations");
    expect(() => line([1, 2, 3], [1, 2])).toThrow("'x' and 'y' lengths differ");
    expect(() => line([1, 2, 3], [1, 2, 3], { iter: 0 })).toThrow("'iter' must be a positive integer");
    expect(() => line([1, 2, 3], [1, 2, 3], { iter: 2.5 })).toThrow("'iter' must be a positive integer");
  });
});
