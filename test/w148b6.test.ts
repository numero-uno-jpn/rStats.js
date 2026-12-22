// 1.48.0 B6 against R's metafor 5.2-1 (test/fixtures/w148b6.json from oracle/w148b6.R; experiments/w148/b6): confint type
// "HT", leave1out and cumul of rma.mh and rma.peto, rma.mv's cvvc and dist = "gcd".
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { confintRma, cumulRmaMh, leave1outRmaMh, rma, rmaMh, rmaMv, rmaPeto } from "../src/entries/tests.js";

const O = JSON.parse(readFileSync(new URL("./fixtures/w148b6.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === "NA" || v === null ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const arr = (v: unknown): number[] => ([] as unknown[]).concat(v as unknown[]).flat(3).map(num);
/** max |a - b| / max(floor, |b|), NaN pairs equal */
function rel(a: readonly number[], b: unknown, floor = 1e-300): number {
  const y = arr(b);
  expect(a.length).toBe(y.length);
  return Math.max(0, ...a.map((v, i) => (Number.isNaN(v) && Number.isNaN(y[i]!) ? 0 : Math.abs(v - y[i]!) / Math.max(floor, Math.abs(y[i]!)))));
}

describe("confint type HT", () => {
  const H = O.ht;
  const cases: [string, Parameters<typeof rma>[2], number[], number[]][] = [
    ["DL", { method: "DL" }, H.yi, H.vi], ["REML", { method: "REML" }, H.yi, H.vi], ["HE", { method: "HE" }, H.yi, H.vi],
    ["REML90", { method: "REML", level: 90 }, H.yi, H.vi], ["k4", { method: "DL" }, H.yi.slice(0, 4), H.vi.slice(0, 4)],
    ["small", { method: "DL" }, [0.1, 0.12, 0.09, 0.11, 0.1], [0.01, 0.01, 0.012, 0.011, 0.01]],
  ];
  for (const [name, opt, yi, vi] of cases) {
    it(`the intervals of tau^2, tau, I^2 and H^2: ${name}`, () => {
      const fit = rma(yi, vi, opt);
      const c = confintRma(fit, { type: "HT", ...(name === "REML90" ? { level: 90 } : {}) }).random.rows;
      expect(rel(c.map((r) => r.estimate), H[name].est, 1e-3)).toBeLessThan(1e-9);
      expect(rel(c.map((r) => r["ci.lb"]), H[name].lb, 1e-3)).toBeLessThan(1e-9);
      expect(rel(c.map((r) => r["ci.ub"]), H[name].ub, 1e-3)).toBeLessThan(1e-9);
    });
  }
  it("errors as metafor: moderators, equal effects", () => {
    expect(O.htMods).toMatch(/without moderators/);
    const mods = rma(H.yi, H.vi, { mods: H.yi.map((_: number, i: number) => [i]) });
    expect(() => confintRma(mods, { type: "HT" })).toThrow(/without moderators/);
    expect(O.htEE).toMatch(/random-effects component/);
    expect(() => confintRma(rma(H.yi, H.vi, { method: "EE" }), { type: "HT" })).toThrow(/random-effects component/);
  });
});

describe("leave1out and cumul of rma.mh and rma.peto", () => {
  const S = O.steps, D = O.stepsData;
  const z = D.z, bcg = D.bcg, hart = D.hart;
  const tab = { ai: arr(z.ai), bi: arr(z.bi), ci: arr(z.ci), di: arr(z.di) };
  const bt = { ai: arr(bcg.tpos), bi: arr(bcg.tneg), ci: arr(bcg.cpos), di: arr(bcg.cneg) };
  const ht = { x1i: arr(hart.x1i), t1i: arr(hart.t1i), x2i: arr(hart.x2i), t2i: arr(hart.t2i) };
  const fits: Record<string, ReturnType<typeof rmaMh>> = {
    bcgOR: rmaMh({ measure: "OR", ...bt }), bcgRR: rmaMh({ measure: "RR", ...bt, level: 90 }), zOR: rmaMh({ measure: "OR", ...tab }),
    zORif0: rmaMh({ measure: "OR", ...tab, to: "if0all", drop00: [false, false] }),
    zRD: rmaMh({ measure: "RD", ...tab, slab: "abcdef".split("") }), hartIRR: rmaMh({ measure: "IRR", ...ht }), hartIRD: rmaMh({ measure: "IRD", ...ht }),
    bcgPeto: rmaPeto(bt), zPeto: rmaPeto(tab),
    two: rmaMh({ measure: "OR", ai: tab.ai.slice(0, 2), bi: tab.bi.slice(0, 2), ci: tab.ci.slice(0, 2), di: tab.di.slice(0, 2) }),
  };
  const cols = ["estimate", "se", "zval", "pval", "ci.lb", "ci.ub", "Q", "Qp", "I2", "H2"] as const;
  const check = (got: Record<string, any>, want: Record<string, any>, label: string, hasK: boolean): void => {
    expect(got.slab, label).toEqual(want.rows);
    if (hasK) expect(got.k, label).toEqual(arr(want.k));
    for (const c of cols) expect(rel(got[c], want[c], 1e-12), `${label} ${c}`).toBeLessThan(1e-9);
  };
  for (const name of Object.keys(fits)) {
    it(`leave1out and cumul: ${name}`, () => {
      check(leave1outRmaMh(fits[name]!), S[name].leave1out, `${name} leave1out`, false);
      check(cumulRmaMh(fits[name]!), S[name].cumul, `${name} cumul`, true);
    });
  }
  it("cumul in another order", () => {
    check(cumulRmaMh(fits.bcgOR!, { order: [13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] }), S.bcgORorder.cumul, "bcg reversed", true);
    check(cumulRmaMh(fits.zORif0!, { order: [3, 6, 1, 5, 2, 4] }), S.zORorder.cumul, "z order", true);
    expect(() => cumulRmaMh(fits.zOR!, { order: [0, 1] })).toThrow(/order/);
  });
});

describe("rma.mv cvvc and dist = gcd", () => {
  const K = O.konst, kd = { district: K.district, school: K.school };
  const B = O.berkey, bd = { outcome: B.outcome, trial: B.trial };
  const vvcOf = (f: ReturnType<typeof rmaMv>, name: string, tol = 3e-3): void => {
    const w = O.cvvc[name];
    expect(f.vvcNames, name).toEqual(arr(w.names).length === 0 ? [] : ([] as string[]).concat(w.names));
    expect(rel(f.vvc!.flat(), w.vvc, 1e-12), name).toBeLessThan(tol);
  };
  it("sigma^2 of two levels: REML, ML, one fixed, varcor", () => {
    const yi = arr(K.yi), vi = arr(K.vi), random = "~ 1 | district/school";
    vvcOf(rmaMv(yi, vi, { random, data: kd, cvvc: true }), "konstREML");
    vvcOf(rmaMv(yi, vi, { random, data: kd, cvvc: "varcor" }), "konstVarcor");
    vvcOf(rmaMv(yi, vi, { random, data: kd, method: "ML", cvvc: true }), "konstML");
    vvcOf(rmaMv(yi, vi, { random, data: kd, sigma2: [null, 0.05] as unknown as number[], cvvc: true }), "konstFixed");
    expect(rmaMv(yi, vi, { random, data: kd }).vvc).toBeUndefined();
    expect(() => rmaMv(yi, vi, { random, data: kd, cvvc: "varcov" as "varcor" })).toThrow(/varcov/);
  });
  it("UN, CS and HCS structures", () => {
    const V = B.V as number[][];
    for (const [struct, name] of [["UN", "berkeyUN"], ["CS", "berkeyCS"], ["HCS", "berkeyHCS"]] as const) {
      const f = rmaMv(arr(B.yi), V, { mods: "~ outcome - 1", random: "~ outcome | trial", struct, data: bd, cvvc: true });
      vvcOf(f, name);
    }
  });
  const G = O.gcdData;
  const gd = { one: arr(G.one), lon: arr(G.lon), lat: arr(G.lat) };
  it("dist = gcd: fits and the variance-covariance of the components", () => {
    const yi = arr(G.yi), vi = arr(G.vi);
    // metafor's distances differ from the geodesic by up to 3e-5 (D1586); the estimates follow to 1e-3
    const f = rmaMv(yi, vi, { random: "~ lon + lat | one", struct: "SPEXP", dist: "gcd", data: gd, cvvc: true });
    expect(rel(f.tau2, O.gcd.SPEXP.tau2, 1e-3)).toBeLessThan(1e-3);
    expect(rel(f.rho, O.gcd.SPEXP.rho, 1)).toBeLessThan(1e-3);
    expect(rel(f.vvc!.flat(), O.gcd.SPEXP.vvc, 1e-12)).toBeLessThan(3e-3);
    const g = rmaMv(yi, vi, { random: "~ lon + lat | one", struct: "SPGAU", dist: "gcd", data: gd });
    expect(rel(g.tau2, O.gcd.SPGAU.tau2, 1e-3)).toBeLessThan(1e-3);
    expect(rel(g.rho, O.gcd.SPGAU.rho, 1)).toBeLessThan(1e-3);
    expect(() => rmaMv(yi, vi, { random: "~ lon | one", struct: "SPEXP", dist: "gcd", data: gd })).toThrow(/longitude/);
  });
  it("the geodesic against R's distances (equator exact, others within 3e-5)", () => {
    // two points, SPEXP with the range fixed at 5000 km and tau^2 = 1: the correlation is exp(-d / 5000)
    for (const x of O.gcdPairs) {
      const p = arr(x.p), d = num(x.d);
      const f = rmaMv([0.1, 0.4], [0.05, 0.06], { random: "~ lon + lat | one", struct: "SPEXP", dist: "gcd", rho: 5000, tau2: 1, data: { one: [1, 1], lon: [p[0]!, p[2]!], lat: [p[1]!, p[3]!] } } as never);
      const m = (f as unknown as { mvModel: { innerTerms: { dist: number[]; distScale: number }[] } }).mvModel.innerTerms[0]!;
      const dist = m.dist[1]! * m.distScale;
      expect(Math.abs(dist - d) / d, `${p.join(",")}`).toBeLessThan(p[1] === 0 && p[3] === 0 ? 1e-12 : 4e-5);
    }
  });
});
