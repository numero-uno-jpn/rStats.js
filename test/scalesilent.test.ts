// Regression tests of the two errors the survey of the functions silent near the ends of the range found
// (experiments/scalesilent-log.md): coxme merged times within rounding error as coxph does (R's coxme does not: times
// below about 1e-7 became ties and the fit changed without a warning; experiments/scalesilent-probe5-coxme-ties), and
// tobit's Log(scale) z and p were those of the fit of y / s when the response was rescaled inside (beyond 2^30).
// C1 is case 138 of experiments/fuzz1351-mixed-coxme.R, T1 case 1255 of experiments/fuzz1351-regression-tobit.R, C2
// the counting-process data of the probe (as rStats.js and R read them).
import { describe, expect, it } from "vitest";
import { coxme } from "../src/entries/mixed.js";
import { tobit, tobitSummary } from "../src/entries/regression.js";
import { setWarningHandler } from "../src/index.js";

const C1 = { time: [0.18, 0.156, 0.034, 1.869, 0.798, 0.197, 0.152, 1.031, 0.226], status: [1, 0, 1, 0, 0, 0, 0, 1, 1], x: [4.859, 4.859, 4.859, 4.859, 4.859, 4.859, 4.859, 104.859, 4.859], S: ["s01", "s01", "s01", "s02", "s02", "s02", "s03", "s03", "s03"] };
const C2 = { x: [-0.84, 1.38, -1.26, 0.07, 1.71, -0.6, -0.47, -0.64, -0.29, 0.14, 1.23, -0.8, -1.08, -0.16, -1.07, -0.14, -0.6, -2.18, 0.24, -0.26, 0.9, 0.94, 1.47, 0.71, 0.82, -0.29, 1.42, 1.5, -0.66, -0.85, 0.32, 1.11, 2.22, 1.22, 1.48, 0.95, -1.01, -2, -1.76, -0.14], S: ["1", "1", "1", "1", "1", "2", "2", "2", "2", "2", "3", "3", "3", "3", "3", "4", "4", "4", "4", "4", "5", "5", "5", "5", "5", "6", "6", "6", "6", "6", "7", "7", "7", "7", "7", "8", "8", "8", "8", "8"], start: [1.9, 1.6, 0.4, 0.2, 0.9, 0.1, 1.9, 1.6, 0.6, 1.2, 1.4, 0.7, 0.4, 0.8, 0.6, 1.6, 0.5, 1.3, 0.9, 0.9, 1.9, 1.4, 1.1, 1.8, 1.7, 0.8, 0.6, 1, 0.9, 0.6, 0.4, 1, 1.5, 0.6, 0.9, 0.8, 0.9, 0.2, 1.2, 0.4], stop: [3.4, 1.9, 3.6, 0.7, 1.5, 1.8, 3.8, 5.3, 1.4, 2.5, 6.8, 3.5, 1.5, 2.3, 2.4, 1.7, 0.9, 1.7, 1.4, 2.1, 4.4, 1.6, 1.6, 2.1, 2.8, 1.7, 1.3, 1.5, 2, 3.8, 0.9, 1.9, 3.6, 3.8, 2, 1.2, 1.9, 2.8, 1.9, 1], st: [1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1] };
const C2E = 0, C2O = 7;
const T1 = { y: [0.047, -0.225, -0.033, -0.781, 0.882, -0.25, 0.875, 1.627, 2.041, 1.285, -0.922, 2.753, 0.854, -0.449, 0.965, 3.248, 2.778, 2.211, 2.935, 230.19828000000004, 0.653, 2.231, 0.972, 0.099, -0.025, 1.874, 1.406, 0.861, 0.673, 1.327], x: [-1.167, -0.829, 0.289, -1.142, -0.661, -0.583, 0.437, 1.345, 0.547, 0.528, -0.617, -0.467, 0.128, -0.35, 0.761, 0.585, 1.624, 0.508, 0.564, 1.286, 0.671, 0.721, 1.073, -0.092, 0.82, -0.321, 1.364, 0.939, -0.322, 0.725], g: ["a", "b", "a", "b", "c", "b", "b", "a", "b", "a", "a", "b", "b", "c", "b", "b", "b", "a", "b", "a", "c", "a", "b", "a", "c", "a", "c", "c", "a", "a"] };

const close = (a: number, b: number, tol: number): boolean => Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1);
const fitC1 = (k: number) => coxme("Surv(time, status) ~ x + (1 | S)", { ...C1, time: C1.time.map((t) => t * k) });
const fitC2 = (start: number[], k = 1) => coxme("Surv(start, stop, st) ~ x + (1 | S)", { ...C2, start: start.map((t) => t * k), stop: C2.stop.map((t) => t * k) });

describe("coxme compares times exactly, as R's coxme", () => {
  setWarningHandler(() => undefined);
  it("gives the same fit with the times scaled by 2^-24 and 2^-40 (they were merged into ties below about 1e-7)", () => {
    const base = fitC1(1);
    for (const k of [2 ** -24, 2 ** -40, 2 ** 40]) {
      const f = fitC1(k);
      f.loglik.forEach((v, j) => expect(close(v, base.loglik[j]!, 1e-12), `${k} loglik ${j}`).toBe(true));
      expect(close(f.coefficients[0]!, base.coefficients[0]!, 1e-9), `${k}`).toBe(true);
    }
  });
  it("keeps a start 4 ulp or 1e-9 below another subject's stop apart from it (R's null log-likelihoods)", () => {
    const s0 = C2.start.slice();
    s0[C2O] = C2.stop[C2E]!;
    const s1 = s0.slice();
    s1[C2O] = C2.stop[C2E]! * (1 - 4 * 2 ** -52);
    const s2 = s0.slice();
    s2[C2O] = C2.stop[C2E]! - 1e-9;
    // R 4.6.2, coxme (experiments/scalesilent-probe5-coxme-ties.txt): the null and the integrated log-likelihoods;
    // rStats.js's integrated one is as high or higher (R's inner iterations stop earlier)
    const cases: [number[], number, number, number][] = [[s0, 1, -87.4356672384153, -87.2806149292815], [s1, 1, -87.5410277540731, -87.3792907184436],
      [s2, 1, -87.5410277540731, -87.3792907184436], [s0, 2 ** -40, -87.4356672384153, -87.2806149292815]];
    for (const [start, k, nullR, iplR] of cases) {
      const f = fitC2(start, k);
      expect(close(f.loglik[0]!, nullR, 1e-12), `null ${k}`).toBe(true);
      expect(f.loglik[1]! >= iplR - 1e-9, `integrated ${f.loglik[1]} ${iplR}`).toBe(true);
    }
  });
});

describe("tobit's Log(scale) on a response rescaled inside", () => {
  it("has z = value / se and its p beyond 2^30, the coefficients' rows unchanged", () => {
    setWarningHandler(() => undefined);
    const base = tobitSummary(tobit("y ~ x + g", T1));
    const k = base.names.indexOf("Log(scale)");
    for (const e of [31, 40, -40]) {
      const s = tobitSummary(tobit("y ~ x + g", { y: T1.y.map((v) => v * 2 ** e), x: T1.x.map((v) => v * 2 ** e), g: T1.g }));
      expect(close(s.estimate[k]!, base.estimate[k]! + e * Math.LN2, 1e-12), `${e} value`).toBe(true);
      expect(close(s.z[k]!, s.estimate[k]! / s.se[k]!, 1e-14), `${e} z`).toBe(true);
      expect(close(s.z[k]!, base.z[k]! + (e * Math.LN2) / base.se[k]!, 1e-9), `${e} z moved`).toBe(true);
      for (let j = 0; j < k; j++) {
        expect(close(s.z[j]!, base.z[j]!, 1e-9), `${e} z ${j}`).toBe(true);
        expect(close(s.p[j]!, base.p[j]!, 1e-9), `${e} p ${j}`).toBe(true);
      }
    }
  });
});
