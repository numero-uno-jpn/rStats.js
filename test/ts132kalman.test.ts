// 1.32.0: makeArima and the Kalman functions against R (experiments/ts132-kalman5.json, ts132-kalman7.json,
// ts132-log.md 7; Decisions 14-15).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { kalmanForecast, kalmanLike, kalmanRun, kalmanSmooth, makeArima, type StateSpaceModel } from "../src/timeseries/kalman.js";

const load = (f: string): any => JSON.parse(readFileSync(new URL(`../experiments/${f}.json`, import.meta.url), "utf8"));
const K5 = load("ts132-kalman5"), K7 = load("ts132-kalman7");
const close = (a: number[], b0: unknown, tol = 1e-13, what = ""): void => {
  const b = [b0].flat() as number[];
  expect(a.length, what).toBe(b.length);
  a.forEach((v, i) => expect(Math.abs(v - b[i]!), `${what}[${i}] ${v} vs ${b[i]}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b[i]!))));
};
const colMajor = (A: number[][]): number[] => A[0]!.flatMap((_, j) => A.map((r) => r[j]!));
const y = [1.2, 0.8, 1.9, 2.2, 1.7, 2.6, 3.1, 2.8];
const ll = (): StateSpaceModel => ({ T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [1.2], P: [[2]], Pn: [[2]] });

describe("Kalman functions on a hand-made model", () => {
  it("like, run, smooth, forecast, update", () => {
    const l = kalmanLike(y, ll());
    close([l.Lik, l.s2], K7.hand_like);
    close([kalmanLike(y, ll(), { nit: -1 }).Lik, kalmanLike(y, ll(), { nit: -1 }).s2], K7.hand_like_nit_m1);
    const r = kalmanRun(y, ll());
    close(r.values, K7.hand_run.values);
    close(r.resid, K7.hand_run.resid);
    close(r.states.map((s) => s[0]!), K7.hand_run.states);
    const s = kalmanSmooth(y, ll());
    close(s.smooth.map((v) => v[0]!), K7.hand_smooth.smooth, 1e-12);
    close(s.var.map((v) => v[0]![0]!), K7.hand_smooth.var, 1e-12);
    const f = kalmanForecast(3, ll());
    close(f.pred, K7.hand_forecast.pred);
    close(f.var, K7.hand_forecast.var);
    const u = kalmanLike(y, ll(), { update: true });
    close([u.mod!.a[0]!, u.mod!.P[0]![0]!, u.mod!.Pn[0]![0]!], [K7.like_update.mod_a, K7.like_update.mod_P, K7.like_update.mod_Pn]);
    const ym = [...y]; ym[2] = NaN; ym[3] = NaN;
    const sm = kalmanSmooth(ym, ll());
    close(sm.smooth.map((v) => v[0]!), K7.smooth_missing.smooth, 1e-12);
    close(sm.var.map((v) => v[0]![0]!), K7.smooth_missing.var, 1e-12);
    const rm = kalmanRun(ym, ll());
    close(rm.states.map((v) => v[0]!), K7.run_missing.states);
    const m2 = { T: [[1, 1], [0, 1]], Z: [1, 0], h: 0.2, V: [[0.1, 0], [0, 0.01]], a: [1, 0.2], P: [[1, 0], [0, 1]], Pn: [[1, 0], [0, 1]] };
    const f2 = kalmanForecast(4, m2);
    close(f2.pred, K7.state_dim2_forecast.pred);
    close(f2.var, K7.state_dim2_forecast.var);
  });
  it("errors (Decisions 14, 15)", () => {
    expect(() => kalmanLike(y, ll(), { nit: 1 as 0 })).toThrow("'nit' must be -1 or 0");
    expect(() => kalmanLike(y, { ...ll(), Z: [1, 0] })).toThrow("'Z' must have length 1");
    expect(() => kalmanLike(y, { ...ll(), T: [[1, 0]] })).toThrow("'T' must be a 1 x 1 matrix");
    expect(() => kalmanForecast(-1, ll())).toThrow("'nAhead' must be non-negative");
  });
});

describe("makeArima", () => {
  it("as R", () => {
    const cases: [string, number[], number[], number[], object][] = [["mk_ar1", [0.6], [], [], {}], ["mk_ma1", [], [0.4], [], {}], ["mk_arma11", [0.6], [0.3], [], {}],
      ["mk_arma21", [0.5, -0.2], [0.4], [], {}], ["mk_ar1_d1", [0.6], [], [1], {}], ["mk_ar1_d2", [0.6], [], [2, -1], {}], ["mk_white", [], [], [], {}],
      ["mk_white_d1", [], [], [1], {}], ["mk_kappa", [0.6], [0.3], [1], { kappa: 100 }]];
    for (const [key, phi, theta, delta, o] of cases) {
      const m = makeArima(phi, theta, delta, o), e = K5[key];
      if (typeof e === "string") throw new Error(`${key}: ${e}`);
      close(m.Z, e.Z, 0, `${key} Z`);
      close(colMajor(m.T), e.T, 0, `${key} T`);
      close(colMajor(m.V), e.V, 1e-15, `${key} V`);
      close(colMajor(m.Pn), e.Pn, 1e-13, `${key} Pn`);
      close(m.a, e.a, 0, `${key} a`);
    }
    const s = makeArima([0.5, ...new Array<number>(10).fill(0), 0.3, -0.15], [0.4, ...new Array<number>(10).fill(0), 0.2, 0.08], []);
    close(s.Pn.slice(0, 4).map((r, i) => r[i]!), K5.mk_seasonal_like.Pn_diag, 1e-12);
    expect(() => makeArima([1.1], [], [])).toThrow("non-stationary AR part");
    expect(() => makeArima([0.5], [], [], { ssInit: "foo" as "Gardner1980" })).toThrow("unknown 'ssInit'");
  });
});
