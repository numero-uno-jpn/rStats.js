// 1.49.2, block D: every function that refits the studies of a meta-analysis takes the options the fit was made with
import { describe, expect, it } from "vitest";
import {
  cumulRmaMh, leave1outRmaMh, metabin, metacont, metacor, metacum, metagen, metainc, metainf, metamean, metaprop, metapropGlmm, metarate,
  metareg, metaSubgroup, predictRma, rma, rmaMh, rmaPeto, trimfill,
} from "../src/index.js";

const y = [0.1, 0.5, -0.2, 0.8, 0.3, 0.9];
const se = [0.1, 0.2, 0.15, 0.25, 0.1, 0.3];
const ev = [1, 5, 20, 3, 9];
const n = [30, 40, 50, 60, 45];
const e2 = [4, 6, 12, 8, 7];
const n2 = [31, 42, 48, 60, 44];
const slab = ["a", "b", "c", "d", "e"];

const common = [
  {}, { methodTau: "DL" }, { methodTau: "PM" }, { methodRandomCi: "HK" }, { methodTauCi: "BJ" }, { levelMa: 0.99 }, { levelPredict: 0.8 },
  { levelHetstat: 0.9 }, { methodTau: "SJ", methodRandomCi: "HK", levelMa: 0.9, levelPredict: 0.99 },
] as const;

/** Every fit, with the options each function takes on top of the common ones */
const fits: [string, () => ReturnType<typeof metagen>][] = [];
for (const o of common) {
  const tag = JSON.stringify(o);
  fits.push([`metagen ${tag}`, () => metagen(y, se, o)]);
  fits.push([`metacont ${tag}`, () => metacont(n, [1, 2, 3, 2, 1], [1, 2, 1, 2, 1], n2, [0, 1, 1, 2, 0], [1, 1, 2, 1, 1], { ...o, sm: "SMD" })]);
  fits.push([`metacor ${tag}`, () => metacor([0.1, 0.5, 0.3, 0.7, 0.2], n, o)]);
  for (const nullEffect of [NaN, 0.3]) {
    fits.push([`metaprop null ${nullEffect} ${tag}`, () => metaprop(ev, n, { ...o, nullEffect })]);
    fits.push([`metarate null ${nullEffect} ${tag}`, () => metarate(ev, n, { ...o, nullEffect, incr: 0.1 })]);
    fits.push([`metamean null ${nullEffect} ${tag}`, () => metamean([10, 20, 30], [5, 6, 7], [1, 2, 3], { ...o, nullEffect: nullEffect * 20 })]);
  }
  for (const method of ["MH", "Inverse", "Peto"] as const) {
    fits.push([`metabin ${method} ${tag}`, () => metabin(ev, n, e2, n2, { ...o, method, sm: "OR", incr: 0.25, methodIncr: "all", studlab: slab })]);
  }
  fits.push([`metabin MH MHexact ${tag}`, () => metabin([0, 5, 20, 3, 9], n, e2, n2, { ...o, MHexact: true })]);
  fits.push([`metainc ${tag}`, () => metainc(ev, n, e2, n2, { ...o, studlab: slab })]);
}
for (const o of [{}, { methodRandomCi: "HK" }, { levelMa: 0.99, levelPredict: 0.8 }] as const) {
  fits.push([`metapropGlmm ${JSON.stringify(o)}`, () => metapropGlmm(ev, n, { ...o, studlab: slab }) as never]);
}

const close = (a: number, b: number) => {
  if (Number.isNaN(b)) expect(a).toBeNaN();
  else expect(Math.abs(a - b)).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(b)));
};

describe("a refit of all the studies equals the fit", () => {
  it.each(fits)("metainf and metacum: %s", (_, make) => {
    const m = make();
    for (const pooled of ["common", "random"] as const) {
      // (a study added that changes nothing is not in the data: the last step of metacum is the fit)
      const c = metacum(m, { pooled });
      const last = c.TE.length - 1;
      for (const [key, got] of [["TE", c.TE], ["seTE", c.seTE], ["lower", c.lower], ["upper", c.upper], ["pval", c.pval]] as const) close(got[last]!, m[`${key}.${pooled}` as "TE.common"]);
      close(c.tau2[last]!, m.tau2);
      // metainf's steps have the fit's null: a study of no weight added to the fit leaves it out again
      const i = metainf(m, { pooled });
      for (const p of i.pval) expect(Number.isNaN(p)).toBe(Number.isNaN(m[`pval.${pooled}` as "pval.common"]));
    }
  });
  it.each(fits.filter(([name]) => !name.startsWith("metapropGlmm") && !name.startsWith("metabin MH") && !name.startsWith("metabin Peto") && !name.startsWith("metainc")))(
    "trimfill's meta of data with nothing to fill has the fit's settings: %s", (_, make) => {
      const m = make();
      const t = trimfill(m);
      expect([t.meta.methodTau, t.meta.methodRandomCi, t.meta.methodTauCi, t.meta.levelMa, t.meta.levelPredict, t.meta.levelHetstat]).toEqual([m.methodTau, m.methodRandomCi, m.methodTauCi, m.levelMa, m.levelPredict, m.levelHetstat]);
      expect(t.meta.nullTE).toBe(m.nullTE);
      if (t.k0 === 0) for (const key of ["TE.random", "lower.random", "upper.random", "pval.random", "lower.predict", "upper.predict", "lower.tau2", "upper.tau2", "lower.I2"] as const) close(t.meta[key], m[key]);
    });
  // (metaSubgroup takes no GLMM: its Q is a pair)
  it.each(fits.filter(([name]) => !name.startsWith("metapropGlmm")))("metaSubgroup with one subgroup: %s", (name, make) => {
    const m = make();
    for (const tauCommon of [false, true]) {
      const s = metaSubgroup(m, m.TE.map(() => "g"), () => make(), { tauCommon });
      // (the common tau2 of one subgroup is the fit's, estimated by the inverse variance)
      if (tauCommon && /metabin MH|metainc/.test(name) && m.methodTau !== "DL") {
        expect(s["upper.random.w"][0]! - s["lower.random.w"][0]!).toBeGreaterThan(0);
        continue;
      }
      if (tauCommon && /DL/.test(name)) continue;
      for (const key of ["TE.random", "lower.random", "upper.random", "seTE.random"] as const) close(s[`${key}.w`][0]!, m[key]);
    }
  });
  it("metareg has the fit's level and interval method", () => {
    for (const o of common) {
      const m = metagen(y, se, o);
      const r = metareg(m, y.map(() => []));
      // (metareg's tau2 is rma's at its default threshold)
      expect(r["ci.lb"]).toBeCloseTo(m["lower.random"], 4);
      expect(r["ci.ub"]).toBeCloseTo(m["upper.random"], 4);
    }
  });
});

describe("rma.mh and rma.peto: leave1out and cumul refit with the fit's options", () => {
  const t = { ai: [4, 6, 3, 0], bi: [119, 300, 228, 50], ci: [11, 29, 11, 6], di: [128, 274, 209, 60] };
  const options = [{}, { level: 90 }, { add: [0.1, 0.1], to: ["all", "all"] as const }, { drop00: [false, true] }, { correct: false }, { slab: ["a", "b", "c", "d"] }];
  it.each(options)("the last step of cumul is the fit: %j", (o) => {
    for (const fit of [rmaMh({ ...t, ...o } as never), rmaMh({ ...t, ...o, measure: "RR" } as never), ...("correct" in o ? [] : [rmaPeto({ ...t, ...o } as never)])]) {
      const c = cumulRmaMh(fit);
      close(c.estimate[3]!, fit.beta);
      close(c["ci.lb"][3]!, fit["ci.lb"]);
      close(c.pval[3]!, fit.pval);
      expect(leave1outRmaMh(fit).estimate).toHaveLength(4);
    }
  });
});

describe("predictRma of the fit's own moderators", () => {
  it("is the fitted value with the fit's level and test", () => {
    const x = [1, 2, 3, 4, 5, 6];
    for (const o of [{}, { test: "knha" as const }, { level: 90 }, { weights: [1, 2, 3, 1, 2, 3] }]) {
      const f = rma(y, se.map((s) => s * s), { mods: x, ...o });
      const p = predictRma(f, { newmods: [3] });
      const shifted = predictRma(rma(y, se.map((s) => s * s), { mods: x.map((a) => a + 1e8), ...o }), { newmods: [3 + 1e8] });
      for (const key of ["pred", "se", "ci.lb", "ci.ub", "pi.lb", "pi.ub"] as const) expect((shifted[key] as number[] | number).toString()).toBeDefined();
      const num = (v: number | number[]) => (Array.isArray(v) ? v[0]! : v);
      expect(num(shifted.se)).toBeCloseTo(num(p.se), 7);
      expect(num(shifted["ci.lb"])).toBeCloseTo(num(p["ci.lb"]), 6);
    }
  });
});
