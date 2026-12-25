// 1.35.0 against R's metafor 5.2.1 (R 4.6.2): the remaining parts of metafor: rma's estimators PMM, GENQ and GENQM
// with user weights; vcalc's time2 and rvars; robust's CR2; rma.glmm's RR, RD, PLN and PR and escalc's PLN and PR (test/fixtures/metafor135.json from oracle/metafor135.R; the behaviour in
// experiments/feat135-metafor-log.md and oracle/meta127-behaviour.md, "1.35.0").
//
// Tolerances: the closed forms (GENQ, the weighted coefficients, the sandwich) to 1e-12; the root searches (PMM,
// GENQM, the intervals) were run in R with control tol 1e-12 or 1e-13, so to 1e-9 (R's uniroot stops within its
// tolerance of the root; rStats.js solves to 1e-14).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { confintRma, escalc, predictRma, regtest, rma, rmaGlmm, rmaMv, robustRma, vcalc, type RmaResult } from "../src/entries/tests.js";
import { baujatPlotData, forestPlotData } from "../src/entries/plot.js";
import { lm, pt, qchisq, vcovCL } from "../src/index.js";
import { genqParts, genqRoots, pWeightedChisq } from "../src/meta/genq.js";
import { symmetricEigen } from "../src/random/mvrnorm.js";
import { noteTime } from "./helpers/timing.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/metafor135.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const arr = (v: unknown): number[] => ([] as unknown[]).concat(v as unknown[]).flat(3).map(num);
/** max |a - b| / max(floor, |b|), NaN pairs equal */
function rel(a: number | readonly number[], b: unknown, floor = 1e-300): number {
  const x = ([] as number[]).concat(a as number[]), y = arr(b);
  expect(x.length).toBe(y.length);
  return Math.max(0, ...x.map((v, i) => (Number.isNaN(v) && Number.isNaN(y[i]!) ? 0 : Math.abs(v - y[i]!) / Math.max(floor, Math.abs(y[i]!)))));
}
const B = fx.est1.bcg;
const yi: number[] = B.yi, vi: number[] = B.vi, n: number[] = B.n, ablat: number[] = B.ablat;
const mods = { rows: ablat.map((x) => [x]) };
const beta = (f: RmaResult): number[] => f.beta.rows.map((r) => r[0]!);
/** P(Q_a <= q_obs | tau2) of a weighted fit, from the eigenvalues of S^(1/2) P_a S^(1/2) */
function genqCdfAt(f: RmaResult, t2: number): number {
  const { q, P, rank } = genqParts(f.yi, f.mods, f.weights!);
  const s = f.vi.map((v) => Math.sqrt(v + t2));
  const lam = symmetricEigen(P.map((r, i) => r.map((z, j) => s[i]! * z * s[j]!))).values.sort((a, b) => b - a).slice(0, rank);
  return pWeightedChisq(q, lam);
}

/** The fit's fields against R's (`info()` of the experiments); se.tau2 unless `seTau2` is false (metafor's formula since 1.35.0, D0667). */
function check(name: string, f: RmaResult, r: any, tol: number, opts: { seTau2?: boolean; floor?: number } = {}): void {
  expect(r.error, `${name}: R's result is not an error`).toBeUndefined();
  const fl = opts.floor ?? 1e-300;
  expect(rel(beta(f), r.beta, fl), `${name} beta`).toBeLessThan(tol);
  for (const k of ["se", "ci.lb", "ci.ub"] as const) if (r[k] !== undefined) expect(rel(f[k] as number, r[k], fl), `${name} ${k}`).toBeLessThan(tol);
  if (r.zval !== undefined) expect(rel(f.zval as number, r.zval, 1), `${name} zval`).toBeLessThan(tol);
  if (r.pval !== undefined) expect(rel(f.pval as number, r.pval, 1e-300), `${name} pval`).toBeLessThan(tol * 10);
  expect(rel(f.tau2, r.tau2, 1e-300), `${name} tau2`).toBeLessThan(tol);
  if (opts.seTau2 !== false && r["se.tau2"] !== null) expect(rel(f["se.tau2"], r["se.tau2"], fl), `${name} se.tau2`).toBeLessThan(tol);
  for (const k of ["QE", "QM", "I2", "H2"] as const) if (r[k] !== undefined && r[k] !== null) expect(rel(f[k], r[k], 1), `${name} ${k}`).toBeLessThan(tol);
  if (r.R2 !== undefined && r.R2 !== null) expect(rel(f.R2!, r.R2, 1), `${name} R2`).toBeLessThan(tol);
  if (r.k !== undefined) expect(f.k).toBe(r.k);
}

describe("rma: PMM, GENQ and GENQM, user weights (experiments 1-3)", () => {
  const E1 = fx.est1, E2 = fx.est2, E3 = fx.est3;
  it("PMM, GENQ and GENQM on bcg, with and without a moderator", () => {
    check("PMMtight", rma(yi, vi, { method: "PMM" }), E1.PMMtight, 1e-9, {});
    check("PMMw", rma(yi, vi, { method: "PMM", weights: n }), E1.PMMw, 1e-9, {});
    // (est1's PMMmods is the fit without weights: the name was reused in the script; experiment 3 has the weighted one)
    check("PMMmods", rma(yi, vi, { method: "PMM", mods }), E1.PMMmods, 1e-9, {});
    check("pmmModsW", rma(yi, vi, { method: "PMM", mods: "~ ablat", data: { ablat }, weights: n }), E3.pmmModsW, 1e-9, {});
    check("GENQw", rma(yi, vi, { method: "GENQ", weights: n }), E1.GENQw, 1e-12);
    check("GENQmods", rma(yi, vi, { method: "GENQ", weights: n, mods }), E1.GENQmods, 1e-12);
    check("GENQMw", rma(yi, vi, { method: "GENQM", weights: n }), E1.GENQMw, 1e-9);
    check("GENQMmods", rma(yi, vi, { method: "GENQM", weights: n, mods }), E1.GENQMmods, 1e-9);
    check("genqmModsW", rma(yi, vi, { method: "GENQM", weights: n, mods }), E3.genqmModsW, 1e-9);
    // GENQ with the weights 1/vi is DL, with 1 HE (the coefficients with those weights)
    check("GENQdl", rma(yi, vi, { method: "GENQ", weights: vi.map((v) => 1 / v) }), E1.GENQdl, 1e-12);
    check("GENQhe", rma(yi, vi, { method: "GENQ", weights: vi.map(() => 1) }), E1.GENQhe, 1e-12);
    check("GENQMdl", rma(yi, vi, { method: "GENQM", weights: vi.map((v) => 1 / v) }), E1.GENQMdl, 1e-9);
    expect(rel(rma(yi, vi, { method: "GENQ", weights: vi.map((v) => 1 / v) }).tau2, E1.DL.tau2)).toBeLessThan(1e-13);
  });
  it("user weights with the other estimators and the tests", () => {
    check("REMLw", rma(yi, vi, { weights: n }), E1.REMLw, 1e-12);
    check("DLw", rma(yi, vi, { method: "DL", weights: n }), E1.DLw, 1e-12);
    check("EEw", rma(yi, vi, { method: "EE", weights: n }), E1.EEw, 1e-12);
    check("PMw", rma(yi, vi, { method: "PM", weights: n }), E1.PMw, 1e-9, {});
    check("remlModsW", rma(yi, vi, { mods, weights: n }), E3.remlModsW, 1e-9);
    check("pmModsW", rma(yi, vi, { method: "PM", mods, weights: n }), E3.pmModsW, 1e-9, {});
    check("knhaW", rma(yi, vi, { method: "GENQ", weights: n, mods, test: "knha" }), E2.knhaW, 1e-11);
    check("tW", rma(yi, vi, { method: "GENQ", weights: n, mods, test: "t" }), E2.tW, 1e-12);
    check("knhaPMM", rma(yi, vi, { method: "PMM", test: "knha" }), E2.knhaPMM, 1e-9, {});
    check("knhaREMLw", rma(yi, vi, { weights: n, test: "knha" }), E2.knhaREMLw, 1e-9);
    // a weight 0: the estimate takes no part (R's fit equals the fit without the study)
    check("w0", rma(yi, vi, { method: "GENQ", weights: [0, ...n.slice(1)] }), { ...E2.w0, k: 13 }, 1e-12);
    const p = predictRma(rma(yi, vi, { method: "GENQ", weights: n, mods }), { newmods: [10, 40] });
    for (const k of ["pred", "se", "ci.lb", "ci.ub", "pi.lb", "pi.ub"] as const) expect(rel(p[k] as number[], E2.predW[k]), k).toBeLessThan(1e-12);
  });
  it("the boundaries: tau2 0, two and three studies, one study, ties", () => {
    const S = E2.small, M = E2.mid;
    check("smallPMM", rma(S.yi, S.vi, { method: "PMM" }), E2.smallPMM, 1e-12, {});
    check("smallGENQ", rma(S.yi, S.vi, { method: "GENQ", weights: S.vi.map((v: number) => 1 / v) }), E2.smallGENQ, 1e-12);
    check("smallGENQM", rma(S.yi, S.vi, { method: "GENQM", weights: S.vi.map((v: number) => 1 / v) }), E2.smallGENQM, 1e-12);
    check("midPMM", rma(M.yi, M.vi, { method: "PMM" }), E2.midPMM, 1e-9, {});
    check("midGENQ", rma(M.yi, M.vi, { method: "GENQ", weights: M.vi.map(() => 1) }), E2.midGENQ, 1e-12);
    check("midGENQM", rma(M.yi, M.vi, { method: "GENQM", weights: M.vi.map(() => 1) }), E2.midGENQM, 1e-9);
    check("two", rma([0.1, 0.5], [0.01, 0.02], { method: "PMM" }), E2.two, 1e-9, {});
    check("twoGENQM", rma([0.1, 0.5], [0.01, 0.02], { method: "GENQM", weights: [1, 2] }), E2.twoGENQM, 1e-9);
    check("three", rma([0.1, 0.5, 0.9], [0.01, 0.02, 0.015], { mods: [1, 2, 4], method: "GENQM", weights: [1, 2, 1] }), E2.three, 1e-9);
    check("one", rma([0.1], [0.01], { method: "PMM" }), E2.one, 1e-12);
    check("oneG", rma([0.1], [0.01], { method: "GENQ", weights: [2] }), E2.oneG, 1e-12);
    const tv = [0.01, 0.02, 0.03, 0.01, 0.02, 0.03];
    check("ties", rma(tv.map(() => 0.3), tv, { method: "GENQM", weights: [1, 2, 3, 4, 5, 6] }), E3.ties, 1e-12);
    check("tiesPMM", rma(tv.map(() => 0.3), tv, { method: "PMM" }), E3.tiesPMM, 1e-12, {});
    // one or two positive weights: GENQM's Q_a has 0 (tau2 0, se NaN as R's NA) or 1 df
    check("wOneLeft", rma(yi, vi, { method: "GENQM", weights: [1, ...Array(12).fill(0)] }), E3.wOneLeft, 1e-12);
    // two positive weights: Q_a = lambda chi2_1 with lambda = (a1 a2 / (a1 + a2)) (v1 + v2 + 2 tau2), so GENQM solves
    // lambda qchisq(0.5, 1) = Q_a in closed form: 0.272 (R: 0, D1056; R's GENQ is 0 there, Q_a below its mean)
    const two = rma(yi, vi, { method: "GENQM", weights: [1, 2, ...Array(11).fill(0)] });
    const b2 = (yi[0]! + 2 * yi[1]!) / 3, q2 = (yi[0]! - b2) ** 2 + 2 * (yi[1]! - b2) ** 2;
    expect(rel(two.tau2, ((q2 / qchisq(0.5, 1)) * 1.5 - vi[0]! - vi[1]!) / 2)).toBeLessThan(1e-12);
    expect(E3.wTwoLeft.tau2).toBe(0);
    check("wTwoLeft GENQ", rma(yi, vi, { method: "GENQ", weights: [1, 2, ...Array(11).fill(0)] }), E3.wTwoLeft, 1e-12, {});
  });
  it("R's errors", () => {
    expect(() => rma(yi, vi, { method: "GENQ" })).toThrow("Must specify the 'weights' argument when method='GENQ'.");
    expect(() => rma(yi, vi, { method: "GENQM" })).toThrow("Must specify the 'weights' argument when method='GENQM'.");
    expect(E1.GENQ.error).toContain("Must specify the 'weights' argument when method='GENQ'.");
    expect(() => rma(yi, vi, { method: "GENQ", weights: [-1, ...n.slice(1)] })).toThrow("Negative weights are not allowed.");
    expect(E2.wneg.error).toContain("Negative weights are not allowed.");
    expect(() => rma(yi, vi, { method: "GENQ", weights: n.slice(1) })).toThrow("Length of 'yi' and 'weights' are not the same.");
    expect(E2.wShort.error).toContain("Length of 'yi' and 'weights' are not the same.");
    expect(() => rma(yi, vi, { method: "GENQ", weights: n.map(() => 0) })).toThrow("Model matrix is not full rank.");
    expect(E3.wAllZero.error).toContain("singular");
    // NaN: an error, as in yi and vi (R leaves the study out: est2's wNA)
    expect(() => rma(yi, vi, { method: "GENQ", weights: [NaN, ...n.slice(1)] })).toThrow("NA/NaN/Inf");
  });
  it("confint: the generalized Q interval (default for GENQ and GENQM), QP and PL with weights", () => {
    const C = E3.ci;
    const ci = (f: RmaResult, o: Parameters<typeof confintRma>[1] = {}) => confintRma(f, o);
    const chk = (name: string, r: ReturnType<typeof confintRma>, tol = 1e-9): void => {
      const R = C[name];
      expect(R.error, name).toBeUndefined();
      const ours = r.random.rows.flatMap((x) => [x.estimate, x["ci.lb"], x["ci.ub"]]);
      // R's matrix is column-major in the JSON (rows of [estimate, ci.lb, ci.ub])
      expect(rel(ours, R.random, 1e-300), name).toBeLessThan(tol);
      expect(r["ci.null"], `${name} ci.null`).toBe(R["ci.null"]);
    };
    const fq = rma(yi, vi, { method: "GENQ", weights: n });
    // the generalized Q interval: rStats.js's bounds are the roots (P(Q_a <= q_obs) = 0.975 and 0.025 to 1e-12, checked
    // with an independent Imhof integral in the log); R's differ by up to 1e-3 relative also with control tol 1e-13
    // (D1055: R's cdf or root search is less accurate in the tails; its GENQM estimate, the median, agrees to
    // 1e-12)
    const genq = (name: string, r: ReturnType<typeof confintRma>, rtol: number): void => {
      const R = C[name];
      expect(rel(r.random.rows.flatMap((x) => [x.estimate, x["ci.lb"], x["ci.ub"]]), R.random, 1e-300), name).toBeLessThan(rtol);
      expect(r["ci.null"]).toBe(R["ci.null"]);
    };
    genq("genq", ci(fq), 2e-3);
    genq("genqm", ci(rma(yi, vi, { method: "GENQM", weights: n })), 2e-3);
    genq("genqMods", ci(rma(yi, vi, { method: "GENQ", weights: n, mods })), 2e-3);
    genq("genqMods90", ci(rma(yi, vi, { method: "GENQ", weights: n, mods }), { level: 90 }), 2e-3);
    for (const [f, lv] of [[fq, 95], [rma(yi, vi, { method: "GENQ", weights: n, mods }), 90]] as const) {
      const r = ci(f, { level: lv }).random.rows[0]!;
      const [lo, hi] = genqRoots(f.yi, f.vi, f.mods, f.weights!, [1 - (1 - lv / 100) / 2, (1 - lv / 100) / 2]);
      expect([r["ci.lb"], r["ci.ub"]]).toEqual([lo, hi]);
      for (const [t, target] of [[lo!, 1 - (1 - lv / 100) / 2], [hi!, (1 - lv / 100) / 2]] as const) expect(Math.abs(genqCdfAt(f, t) - target)).toBeLessThan(1e-12);
    }
    chk("genqQP", ci(fq, { type: "QP" }));
    chk("genqPL", ci(fq, { type: "PL" }), 1e-7);
    chk("pmm", ci(rma(yi, vi, { method: "PMM" })));
    chk("pmmMods", ci(rma(yi, vi, { method: "PMM", mods })));
    chk("pmmPL", ci(rma(yi, vi, { method: "PMM" }), { type: "PL" }), 1e-7);
    chk("remlW", ci(rma(yi, vi, { weights: n })));
    chk("remlWPL", ci(rma(yi, vi, { weights: n }), { type: "PL" }), 1e-7);
    chk("mlWPL", ci(rma(yi, vi, { method: "ML", weights: n }), { type: "PL" }), 1e-7);
    chk("dlWPL", ci(rma(yi, vi, { method: "DL", weights: n }), { type: "PL" }), 1e-7);
    for (const f of [rma(yi, vi), rma(yi, vi, { weights: n })]) expect(() => ci(f, { type: "GENQ" })).toThrow('Model must be fitted with method="GENQ" or method="GENQM" to use this option.');
    expect(C.remlGENQ.error).toBe('Model must be fitted with method="GENQ" or method="GENQM" to use this option.');
    expect(C.remlWGENQ.error).toBe(C.remlGENQ.error);
  });
  it("the functions taking a weighted fit: robust, the forest weights, baujat, regtest", () => {
    const rb = (name: string, r: ReturnType<typeof robustRma>): void => {
      const R = E3[name];
      for (const k of ["beta", "se", "zval", "pval", "ci.lb", "ci.ub"] as const) expect(rel(r[k], R[k], 1e-300), `${name} ${k}`).toBeLessThan(1e-9);
      expect(rel(r.QM, R.QM, 1e-300)).toBeLessThan(1e-9);
    };
    const cl7 = Array.from({ length: 13 }, (_, i) => (i % 7) + 1), cl5 = Array.from({ length: 13 }, (_, i) => (i % 5) + 1);
    rb("robust", robustRma(rma(yi, vi, { method: "GENQ", weights: n, mods }), cl7));
    rb("robustNoAdj", robustRma(rma(yi, vi, { method: "GENQM", weights: n }), cl5, { adjust: false }));
    const w = forestPlotData(rma(yi, vi, { method: "GENQ", weights: n })).layers.studies.map((s) => s.weight);
    expect(rel(w, E3.weightsPct, 1)).toBeLessThan(1e-13);
    const bj = baujatPlotData(rma(yi, vi, { method: "GENQ", weights: n }));
    expect(rel(bj.layers.studies.map((s) => s.x), E3.baujat.x, 1e-6)).toBeLessThan(1e-11);
    expect(rel(bj.layers.studies.map((s) => s.y), E3.baujat.y, 1e-6)).toBeLessThan(1e-9);
    const rt = regtest(rma(yi, vi, { method: "GENQ", weights: n }));
    expect(rel(rt.zval, E3.regtest.zval)).toBeLessThan(1e-12);
    expect(rel(rt.pval, E3.regtest.pval)).toBeLessThan(1e-12);
    const rp = regtest(rma(yi, vi, { method: "PMM" }));
    expect(rel(rp.zval, E3.regtestPMM.zval)).toBeLessThan(1e-9);
  });
  it("scales, shifts and many studies (R fails at 1e+-150 / 1e+-300: invariance there)", () => {
    const up = (c: number, d: number, o: Parameters<typeof rma>[2]) => rma(yi.map((y) => y * c), vi.map((v) => v * d), o);
    const base = rma(yi, vi, { method: "GENQM", weights: n }), bq = rma(yi, vi, { method: "GENQ", weights: n }), bp = rma(yi, vi, { method: "PMM" });
    for (const [c, d] of [[1e150, 1e300], [1e-150, 1e-300]] as const) {
      for (const [f, b] of [[up(c, d, { method: "GENQM", weights: n }), base], [up(c, d, { method: "GENQ", weights: n }), bq], [up(c, d, { method: "PMM" }), bp]] as const) {
        expect(rel(beta(f)[0]! / c, beta(b)[0]!)).toBeLessThan(1e-12);
        expect(rel(f.tau2 / d, b.tau2)).toBeLessThan(1e-9);
        expect(rel((f.se as number) / c, b.se as number)).toBeLessThan(1e-9);
        expect(rel(f["se.tau2"] / d, b["se.tau2"])).toBeLessThan(1e-9);
      }
    }
    // R where it is right: the scaled-up GENQ and GENQM (tau2 and beta; R's se.tau2 is NA there)
    check("scaleUp", up(1e150, 1e300, { method: "GENQM", weights: n }), { ...E3.scaleUp, "se.tau2": null }, 1e-9);
    check("genqUp", up(1e150, 1e300, { method: "GENQ", weights: n }), { ...E3.genqUp, "se.tau2": null }, 1e-12);
    check("genqDown", up(1e-150, 1e-300, { method: "GENQ", weights: n }), { ...E3.genqDown, "se.tau2": null }, 1e-12);
    // weights scaled by 1e+-200: the same fit (R's se.tau2 NA)
    check("wBig", rma(yi, vi, { method: "GENQM", weights: n.map((x) => x * 1e200) }), { ...E3.wBig, "se.tau2": null }, 1e-9);
    check("wSmall", rma(yi, vi, { method: "GENQM", weights: n.map((x) => x * 1e-200) }), { ...E3.wSmall, "se.tau2": null }, 1e-9);
    expect(rel(rma(yi, vi, { method: "GENQM", weights: n.map((x) => x * 1e200) })["se.tau2"], E1.GENQMw["se.tau2"])).toBeLessThan(1e-9);
    check("shift", rma(yi.map((y) => y + 1e8), vi, { method: "GENQ", weights: n }), E3.shift, 1e-8);
    check("modBig", rma(yi, vi, { method: "GENQ", weights: n, mods: { rows: ablat.map((x) => [x * 1e150]) } }), E3.modBig, 1e-12);
    // ablat + 1e8: R's "Model matrix not of full rank"; rStats.js fits (the same tau2 and slope as without the shift)
    const sh = rma(yi, vi, { method: "GENQM", weights: n, mods: { rows: ablat.map((x) => [x + 1e8]) } });
    expect(E3.modShift.error).toContain("not of full rank");
    expect(rel(sh.tau2, E3.genqmModsW.tau2)).toBeLessThan(1e-8);
    expect(rel(beta(sh)[1]!, E3.genqmModsW.beta[1])).toBeLessThan(1e-8);
    const Mn = E3.many;
    check("manyPMM", rma(Mn.yi, Mn.vi, { method: "PMM" }), E3.manyPMM, 1e-9, {});
  });
  it("where R's distribution of Q_a fails: a weight 0 or 1e-9, k = 200 (D1056), and R's GENQ intervals (D1055; experiment 4)", () => {
    const E4 = fx.est4;
    // two studies with Q_a between the median and the mean at tau2 = 0: GENQM 0.0097 and GENQ 0 (as R)
    expect(rel(rma([0.1, 0.25], [0.01, 0.02], { method: "GENQM", weights: [1, 2] }).tau2, E4.two[0])).toBeLessThan(1e-9);
    expect(rma([0.1, 0.25], [0.01, 0.02], { method: "GENQ", weights: [1, 2] }).tau2).toBe(E4.two[1]);
    // a third study with weight 0 takes no part (R: 0), with weight 1e-9 nearly none (R: 0)
    expect(arr(E4.twoZero)).toEqual([0]);
    expect(arr(E4.three)).toEqual([0]);
    expect(rel(rma([0.1, 0.25, 0.3], [0.01, 0.02, 0.03], { method: "GENQM", weights: [1, 2, 0] }).tau2, E4.two[0])).toBeLessThan(1e-9);
    expect(rel(rma([0.1, 0.25, 0.3], [0.01, 0.02, 0.03], { method: "GENQM", weights: [1, 2, 1e-9] }).tau2, E4.two[0])).toBeLessThan(1e-3);
    // the first k of the 200 studies: GENQM and GENQ as R; R's GENQ interval within 1e-2 (D1055), rStats.js's
    // the roots
    const Mn = fx.est3.many;
    for (const m of [25, 50, 100, 150]) {
      const y = Mn.yi.slice(0, m), v = Mn.vi.slice(0, m), w = Mn.w.slice(0, m), R = E4[`k${m}`];
      expect(rel(rma(y, v, { method: "GENQM", weights: w }).tau2, R.genqm), `k${m} GENQM`).toBeLessThan(1e-9);
      const q = rma(y, v, { method: "GENQ", weights: w });
      expect(rel(q.tau2, R.genq), `k${m} GENQ`).toBeLessThan(1e-12);
      const c = confintRma(q).random.rows[0]!;
      expect(rel([c["ci.lb"], c["ci.ub"]], R.ci.slice(1), 1e-300), `k${m} interval`).toBeLessThan(1e-2);
      if (c["ci.lb"] > 0) expect(Math.abs(genqCdfAt(q, c["ci.lb"]) - 0.975)).toBeLessThan(1e-12);
      expect(Math.abs(genqCdfAt(q, c["ci.ub"]) - 0.025)).toBeLessThan(1e-12);
    }
    // k = 200: R's GENQM is 0 and its interval empty although GENQ is 0.049; rStats.js's GENQM solves P(Q_a <= q) = 1/2
    const g = rma(Mn.yi, Mn.vi, { method: "GENQM", weights: Mn.w });
    expect(fx.est3.manyGENQM.tau2).toBe(0);
    expect(fx.est3.manyCI["ci.null"]).toBe(true);
    expect(g.tau2).toBeGreaterThan(0.04);
    expect(Math.abs(genqCdfAt(g, g.tau2) - 0.5)).toBeLessThan(1e-12);
  }, 20000);
});

describe("vcalc: time2 and rvars (experiment 5)", () => {
  const E = fx.vcalc1, vi: number[] = E.vi, cl = [1, 1, 1, 2, 2, 2];
  const same = (name: string, r: ReturnType<typeof vcalc>, tol = 1e-15): void => {
    expect(E[name].value.error, name).toBeUndefined();
    expect(rel(r.V.flat(), E[name].value, 1), name).toBeLessThan(tol);
    expect(r.warnings, `${name} warnings`).toEqual([E[name].warnings].flat());
  };
  const ones = [1, 1, 1, 1, 1, 1];
  it("time2: within- and between-subjects contrasts, weights, obs", () => {
    same("within", vcalc(vi, { cluster: cl, grp1: ones, grp2: ones, time1: [2, 3, 4, 2, 3, 4], time2: ones, phi: 0.8 }));
    same("withinW", vcalc(vi, { cluster: cl, grp1: ones, grp2: ones, time1: [2, 3, 4, 2, 3, 4], time2: ones, w1: [10, 20, 30, 10, 20, 30], w2: [15, 15, 15, 40, 40, 40], phi: 0.8 }));
    same("chain", vcalc(vi, { cluster: cl, grp1: ones, grp2: ones, time1: [2, 3, 4, 2, 3, 4], time2: [1, 2, 3, 1, 2, 3], phi: 0.6 }));
    same("between", vcalc(vi, { cluster: cl, grp1: [2, 3, 4, 2, 3, 4], grp2: ones, time1: ones, time2: ones, phi: 0.8 }));
    same("betweenNoT", vcalc(vi, { cluster: cl, grp1: [2, 3, 4, 2, 3, 4], grp2: ones }));
    same("mixed", vcalc(vi, { cluster: cl, grp1: [2, 2, 3, 2, 2, 1], grp2: [1, 1, 1, 1, 2, 1], time1: [2, 3, 2, 1, 2, 3], time2: [1, 1, 1, 1, 1, 2], w1: [10, 12, 14, 20, 22, 24], w2: [11, 13, 15, 21, 23, 25], phi: 0.7 }));
    same("withObs", vcalc(vi, { cluster: cl, obs: [1, 2, 1, 1, 2, 3], rho: 0.5, grp1: ones, grp2: ones, time1: [2, 2, 3, 2, 2, 3], time2: ones, phi: 0.8 }));
    expect(() => vcalc(vi, { cluster: cl, time1: [2, 3, 4, 2, 3, 4], time2: ones, phi: 0.8 })).toThrow(E.noGrp.value.error);
    expect(() => vcalc(vi, { cluster: cl, grp1: ones, grp2: ones, time2: ones, phi: 0.8 })).toThrow(E.noT1.value.error);
    expect(() => vcalc(vi, { cluster: cl, grp1: ones, grp2: ones, time1: [2, 3, 4, 2, 3, 4], time2: ones })).toThrow(E.noPhi.value.error);
  });
  it("rvars", () => {
    const B = E.berkey;
    same("rvBerkey", vcalc(B.v1i.map(() => 1), { cluster: B.author, rvars: [B.v1i, B.v2i] }));
    const D = E.rvData, rv = [D.r1, D.r2, D.r3, D.r4];
    same("rv", vcalc(D.vi, { cluster: D.study, rvars: rv }));
    same("rvIgnored", vcalc(D.vi, { cluster: D.study, rvars: rv, obs: [1, 2, 1, 1, 2, 3, 4], rho: 0.1 }));
    expect(() => vcalc(D.vi, { cluster: D.study, subgroup: [1, 1, 1, 1, 1, 2, 2], rvars: rv })).toThrow(E.rvSub.value.error);
    expect(() => vcalc(D.vi, { cluster: D.study, rvars: rv.slice(0, 3) })).toThrow(E.rvShort.value.error);
    const with7 = (c: number, r1: number, r2: number) => [D.r1.map((z: number, i: number) => (i === c ? r1 : z)), D.r2.map((z: number | null, i: number) => (i === c ? r2 : z)), D.r3, D.r4];
    same("rvNotPD", vcalc(D.vi, { cluster: D.study, rvars: with7(6, 0.99, -0.9) }));
    same("rvOut", vcalc(D.vi, { cluster: D.study, rvars: with7(1, 1.5, 1) }));
    const na = vcalc(D.vi, { cluster: D.study, rvars: with7(1, NaN, 1) });
    same("rvNA", na);
    // rows of a cluster not consecutive: an error (R pairs rows of different clusters: rvOrder)
    expect(() => vcalc([0.1, 0.3, 0.2, 0.1, 0.2, 0.3, 0.4], { cluster: [1, 2, 1, 3, 3, 3, 3], rvars: rv.map((c) => [c[0], c[2], c[1], ...c.slice(3)]) })).toThrow("must be consecutive");
    expect(E.rvOrder.value[0][1]).toBeGreaterThan(0);
  });
});

describe("robust with clubSandwich: CR2, Satterthwaite and HTZ (experiments 6 and 7)", () => {
  // clubSandwich is not in the oracle image (R's error: E6.bangertCS); the CR2 matrix is compared with sandwich's
  // vcovCL(type = "HC2") with its default cluster adjustment, Bell and McCaffrey's estimator of the whitened model,
  // which is Pustejovsky and Tipton's CR2 where the variances are equal within each cluster (and for clusters of one
  // estimate). The degrees of freedom are checked against their closed forms.
  const E6 = fx.cr1, E7 = fx.cr2, Bd = E6.bangert, Q = E6.eq;
  it("the CR2 matrix against sandwich's HC2", () => {
    expect(E6.bangertCS.value.error).toBe("Please install the 'clubSandwich' package to make use of its methods.");
    const rb = robustRma(rma(Bd.yi, Bd.vi), Bd.id, { clubSandwich: true });
    expect(rel(rb.vb.flat(), E7.hc2)).toBeLessThan(1e-12);
    expect(rel(rb.vb.flat(), E7.clDefault)).toBeLessThan(1e-12);
    expect(rb.vcov).toBe("CR2");
    const re = robustRma(rma(Q.yi, Q.vi, { mods: Q.x, method: "EE" }), Q.cl, { clubSandwich: true });
    expect(rel(re.vb.flat(), E7.eqDefault)).toBeLessThan(1e-12);
    const ro = robustRma(rma(Q.yi, Q.vi.map(() => 1), { mods: Q.x, method: "EE" }), Q.cl, { clubSandwich: true });
    expect(rel(ro.vb.flat(), E7.olsDefault)).toBeLessThan(1e-12);
    // the CR1 of the same fits as R's robust
    expect(rel(robustRma(rma(Q.yi, Q.vi, { mods: Q.x }), Q.cl).vb.flat(), E6.eqREML.value.cr1, 1e-300)).toBeLessThan(1e-9);
  });
  it("Satterthwaite's degrees of freedom and the HTZ test", () => {
    // balanced clusters, equal variances, the mean: nu = J - 1 exactly (Bell and McCaffrey 2002)
    const y = Q.yi.slice(0, 12), cl4 = [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4];
    const r = robustRma(rma(y, y.map(() => 0.04), { method: "EE" }), cl4, { clubSandwich: true });
    expect(Math.abs(r.ddf[0]! - 3)).toBeLessThan(1e-12);
    // one coefficient tested: the HTZ test is the squared t test on Satterthwaite's df
    expect(r.QMdf[1]).toBeCloseTo(r.ddf[0]!, 12);
    expect(rel(r.QM, r.zval[0]! ** 2)).toBeLessThan(1e-12);
    const rl = robustRma(rma(Bd.yi, Bd.vi), Bd.id, { clubSandwich: true });
    expect(rel(rl.pval[0]!, 2 * pt(-Math.abs(rl.zval[0]!), rl.ddf[0]!))).toBeLessThan(1e-12);
    // a cluster-level two-group comparison, balanced: the slope's df (J0 - 1) + (J1 - 1) = 2
    const g = robustRma(rma(y, y.map(() => 0.04), { method: "EE", mods: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1] }), cl4, { clubSandwich: true });
    expect(Math.abs(g.ddf[1]! - 2)).toBeLessThan(1e-12);
    expect(Math.abs(g.ddf[0]! - 1)).toBeLessThan(1e-12);
  });
});

describe("CR2 against clubSandwich's procedure as an outside reader described it (experiments/feat135-cr2-log.md)", () => {
  // clubSandwich is in no image. The reader's account (experiments/metafor135-chatgpt-answer.md, item 5) and the paper
  // (Pustejovsky and Tipton 2018, eqs. 6-8, 11 and 13) are checked by an independent implementation of the reader's
  // A_j and by identities: the CR2 matrix is exactly unbiased under the working model (criterion 6), and the degrees
  // of freedom are the normal-theory moments of the quadratic forms d'V d, recovered from robustRma itself by
  // polarisation (V is a quadratic form in y that ignores X beta). R's values: experiment cr2x1 (experiments/feat135-cr2-1.R).
  const E = fx.cr2x1, cl: number[] = E.cl, x: number[] = E.x, y: number[] = E.y, U = E.uneq, Eq = E.eq;
  const v: number[] = U.v, N = y.length, cs = { clubSandwich: true };
  const mm = (A: number[][], B: number[][]): number[][] => A.map((r) => B[0]!.map((_, j) => r.reduce((s, z, l) => s + z * B[l]![j]!, 0)));
  const tr = (A: number[][]): number[][] => A[0]!.map((_, j) => A.map((r) => r[j]!));
  /** S^pw of a symmetric positive semi-definite S (pw < 0: of its Moore-Penrose inverse); the eigenvectors are columns */
  const sympow = (S: number[][], pw: number): number[][] => {
    const { values, vectors } = symmetricEigen(S), top = Math.max(...values);
    return S.map((_, a) => S.map((_, b) => values.reduce((s, l, q) => s + vectors[a]![q]! * (l > 1e-12 * top ? l ** pw : 0) * vectors[b]![q]!, 0)));
  };
  const unit = (k: number, s = 1): number[] => y.map((_, i) => (i === k ? s : 0));
  it("the reader's A_j (Theta_j = diag(v_i + tau2) = L_j L_j', G_j = L_j (I - H_jj) Theta_j L_j', A_j = L_j' G_j^(-1/2) L_j) is rStats.js's", () => {
    for (const method of ["EE", "REML"] as const) {
      const f = rma(y, v, { mods: x, method }), th = v.map((z) => z + f.tau2), w = th.map((z) => 1 / z);
      const X = x.map((t) => [1, t]);
      const M = sympow(mm(tr(X), X.map((r, i) => r.map((z) => z * w[i]!))), -1);
      const b = mm(M, mm(tr(X), y.map((t, i) => [t * w[i]!])));
      const e = y.map((t, i) => t - X[i]![0]! * b[0]![0]! - X[i]![1]! * b[1]![0]!);
      const V = [[0, 0], [0, 0]];
      for (const c of new Set(cl)) {
        const rows = cl.flatMap((z, i) => (z === c ? [i] : []));
        const diag = (g: (i: number) => number) => rows.map((i) => rows.map((j) => (i === j ? g(i) : 0)));
        const L = diag((i) => Math.sqrt(th[i]!)), Th = diag((i) => th[i]!);
        const IH = rows.map((i) => rows.map((j) => (i === j ? 1 : 0) - mm([X[i]!], M)[0]!.reduce((s, z, a) => s + z * X[j]![a]!, 0) * w[j]!));
        const A = mm(mm(tr(L), sympow(mm(mm(mm(L, IH), Th), tr(L)), -0.5)), L);
        const u = mm(M, mm(tr(rows.map((i) => X[i]!.map((z) => z * w[i]!))), mm(A, rows.map((i) => [e[i]!]))));
        for (let a = 0; a < 2; a++) for (let d = 0; d < 2; d++) V[a]![d]! += u[a]![0]! * u[d]![0]!;
      }
      expect(rel(robustRma(f, cl, cs).vb.flat(), V.flat()), method).toBeLessThan(1e-13);
    }
  });
  it("unbiased under the working model, as criterion (6) requires; sandwich's HC2 of the weighted lm is not", () => {
    // E[V] = sum_k V(sqrt(v_k) e_k) = (X'WX)^-1 = the fit's vb (inverse-variance weights)
    const sum = (fit: (yy: number[]) => Parameters<typeof robustRma>[0], vv: number[]) => {
      const S = [0, 0, 0, 0];
      for (let k = 0; k < N; k++) robustRma(fit(unit(k, Math.sqrt(vv[k]!))), cl, cs).vb.flat().forEach((z, i) => (S[i]! += z));
      return S;
    };
    expect(rel(sum((yy) => rma(yy, v, { mods: x, method: "EE" }), v), U.target)).toBeLessThan(1e-12);
    expect(rel(sum((yy) => rma(yy, Eq.v, { mods: x, method: "EE" }), Eq.v), Eq.target)).toBeLessThan(1e-12);
    // sandwich's vcovCL(type = "HC2") is rStats.js's CR2 where the variances are equal within the clusters, and is then
    // unbiased; with unequal variances its expectation misses (X'WX)^-1 (1.5e-4) and its value differs from CR2 (1.1 %)
    expect(rel(robustRma(rma(y, Eq.v, { mods: x, method: "EE" }), cl, cs).vb.flat(), Eq.value)).toBeLessThan(1e-12);
    expect(rel(arr(Eq.expected), Eq.target)).toBeLessThan(1e-13);
    expect(rel(arr(U.expected), U.target)).toBeGreaterThan(1e-4);
    expect(rel(robustRma(rma(y, v, { mods: x, method: "EE" }), cl, cs).vb.flat(), U.value)).toBeGreaterThan(5e-3);
    // unbiasedness does not pick A_j alone: rStats.js's vcovCL HC2 (the whitened model's symmetric adjustment, D0525)
    // is unbiased too and 0.44 % from this CR2; the reader's symmetric A_j (the test above) is robust's
    const cl2 = (yy: number[]) => vcovCL(lm(x.map((t) => [t]), yy, { weights: v.map((z) => 1 / z) }), { cluster: cl, type: "HC2" }).vcov.flat();
    const S2 = [0, 0, 0, 0];
    for (let k = 0; k < N; k++) cl2(unit(k, Math.sqrt(v[k]!))).forEach((z, i) => (S2[i]! += z));
    expect(rel(S2, U.target)).toBeLessThan(1e-12);
    expect(rel(cl2(y), robustRma(rma(y, v, { mods: x, method: "EE" }), cl, cs).vb.flat())).toBeGreaterThan(1e-3);
    // user weights (not inverse-variance): E[V] = M X'W Theta W X M, M = (X'WX)^-1, from the full rows of I - H
    const uw = v.map((_, i) => 1 + (i % 4)), X = x.map((t) => [1, t]);
    const M = sympow(mm(tr(X), X.map((r, i) => r.map((z) => z * uw[i]!))), -1);
    const XWTWX = mm(tr(X), X.map((r, i) => r.map((z) => z * uw[i]! * uw[i]! * v[i]!)));
    expect(rel(sum((yy) => rma(yy, v, { mods: x, method: "EE", weights: uw }), v), mm(mm(M, XWTWX), M).flat())).toBeLessThan(1e-12);
  });
  it("rma.mv's non-diagonal working model: unbiased with the upper Cholesky factor D_j (Phi_j = D_j'D_j, eqs. 7-8)", () => {
    // Phi = diag(v) + sigma2 Z Z' (sigma2 fixed, so that the fit does not depend on y); E[V] = sum_k V(F e_k), F F' = Phi
    const s2 = 0.02, data = { cl };
    const fit = (yy: number[]) => rmaMv(yy, v, { mods: x, random: "~ 1 | cl", data, sigma2: s2 });
    const Phi = v.map((vi, i) => v.map((_, j) => (i === j ? vi : 0) + (cl[i] === cl[j] ? s2 : 0)));
    const F = Phi.map(() => new Array<number>(N).fill(0));
    for (let j = 0; j < N; j++) for (let i = j; i < N; i++) {
      let s = Phi[i]![j]!;
      for (let q = 0; q < j; q++) s -= F[i]![q]! * F[j]![q]!;
      F[i]![j] = i === j ? Math.sqrt(s) : s / F[j]![j]!;
    }
    const S = [0, 0, 0, 0];
    for (let k = 0; k < N; k++) robustRma(fit(F.map((r) => r[k]!)), cl, cs).vb.flat().forEach((z, i) => (S[i]! += z));
    expect(rel(S, fit(y).vb.flat())).toBeLessThan(1e-11);
  });
  it("Satterthwaite's nu (eq. 11) and the HTZ eta (eq. 13): the normal-theory moments of the quadratic forms", () => {
    // two slopes (x and a second covariate), inverse-variance weights; V(y)_ab = y'Q_ab y, Q_ab by polarisation
    const z = y.map((_, i) => (i * 7) % 5), mods = { rows: x.map((t, i) => [t, z[i]!]) };
    const vb = (yy: number[]) => robustRma(rma(yy, v, { mods, method: "EE" }), cl, cs).vb;
    const one = y.map((_, k) => vb(unit(k)));
    const Q = [1, 2].map((a) => [1, 2].map((b) => v.map((_, k) => v.map((_, l) => (k === l ? one[k]![a]![b]! : 0)))));
    for (let k = 0; k < N; k++) for (let l = k + 1; l < N; l++) {
      const p = vb(y.map((_, i) => (i === k || i === l ? 1 : 0)));
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) Q[a]![b]![k]![l] = Q[a]![b]![l]![k] = (p[a + 1]![b + 1]! - one[k]![a + 1]![b + 1]! - one[l]![a + 1]![b + 1]!) / 2;
    }
    // E[y'Qy] = tr(Q Phi), Var(y'Qy) = 2 tr(Q Phi Q Phi), Phi = diag(v)
    const mean = (q: number[][]) => q.reduce((s, r, k) => s + r[k]! * v[k]!, 0);
    const vr = (q: number[][]) => 2 * q.reduce((s, r, k) => s + r.reduce((t, c, l) => t + c * c * v[k]! * v[l]!, 0), 0);
    const r = robustRma(rma(y, v, { mods, method: "EE" }), cl, cs);
    for (const a of [0, 1]) expect(rel(r.ddf[a + 1]!, (2 * mean(Q[a]![a]!) ** 2) / vr(Q[a]![a]!))).toBeLessThan(1e-10);
    // eta: Omega = G^(-1/2) C V C' G^(-1/2), G = E[C V C'], total variance matched with that of W_q(eta, I/eta)
    const G = [0, 1].map((a) => [0, 1].map((b) => mean(Q[a]![b]!))), Gh = sympow(G, -0.5);
    let total = 0;
    for (let s = 0; s < 2; s++) for (let t = 0; t < 2; t++) {
      const qt = v.map((_, k) => v.map((_, l) => [0, 1].reduce((acc, a) => acc + [0, 1].reduce((bcc, b) => bcc + Gh[s]![a]! * Q[a]![b]![k]![l]! * Gh[b]![t]!, 0), 0)));
      total += vr(qt);
    }
    expect(r.QMdf[0]).toBe(2);
    expect(rel(r.QMdf[1], 6 / total - 1)).toBeLessThan(1e-10);
  });
});

describe("rma.glmm: the experimental measures RR, RD, PLN and PR; escalc's PLN and PR (experiments 8 to 10)", () => {
  const G1 = fx.glmm1, G2 = fx.glmm2, G3 = fx.glmm3, B = G2.bcg, tb = { ai: B.ai, bi: B.bi, ci: B.ci, di: B.di };
  const xi: number[] = B.ai, ni: number[] = B.ai.map((a: number, i: number) => a + B.bi[i]);
  const EXP = "The use of this 'measure' is experimental - treat results with caution.";
  /** as test/meta127.test.ts: R's glmer and glm stop near the optimum, the tolerance that of the case */
  const chk = (name: string, f: ReturnType<typeof rmaGlmm>, r: any, tol: number, tolSe = tol): void => {
    expect(r.error, name).toBeUndefined();
    expect(rel(f.beta, r.beta, 1e-2), `${name} beta`).toBeLessThan(tol);
    expect(rel(f.se, r.se, 1e-2), `${name} se`).toBeLessThan(tolSe);
    expect(Math.abs(f.tau2 - num(r.tau2)) / Math.max(1e-3, num(r.tau2)), `${name} tau2`).toBeLessThan(tol * 10);
    if (r.sigma2 !== null) expect(rel(f.sigma2, r.sigma2, 1e-3), `${name} sigma2`).toBeLessThan(tol * 10);
    expect(rel(f["QE.LRT"], r["QE.LRT"], 1), `${name} LRT`).toBeLessThan(tol);
    expect(rel(f["QE.Wld"], r["QE.Wld"], 1), `${name} Wld`).toBeLessThan(tol * 100);
    const s = f["fit.stats"];
    expect(rel([s.ll, s.dev, s.AIC, s.BIC, s.AICc], r.fitstats, 1), `${name} fit.stats`).toBeLessThan(tol * 10);
    expect(rel(f.yi, r.yi, 1e-3), `${name} yi`).toBeLessThan(1e-12);
    expect(f.k).toBe(num(r.k));
    expect(f.warnings[0]).toBe(EXP);
  };
  it("RR and RD (UM.FS, UM.RS), PLN and PR", () => {
    // R's UM.FS ML fit stops with max|grad| 0.0046 (lme4's warning): 2e-4 from the optimum (Choice 1 of 1.27.0)
    chk("RRUM.FSML", rmaGlmm({ measure: "RR", ...tb }), G2["RRUM.FSML"], 5e-4);
    chk("RRUM.FSEE", rmaGlmm({ measure: "RR", ...tb, method: "EE" }), G2["RRUM.FSEE"], 1e-6, 5e-6);
    chk("RRUM.RSML", rmaGlmm({ measure: "RR", ...tb, model: "UM.RS" }), G2["RRUM.RSML"], 2e-4, 1e-2);
    chk("RRUM.RSEE", rmaGlmm({ measure: "RR", ...tb, model: "UM.RS", method: "EE" }), G2["RRUM.RSEE"], 1e-4);
    chk("RRmods", rmaGlmm({ measure: "RR", ...tb, mods: B.ablat }), G2.RRmods, 2e-4);
    chk("RDUM.FSEE", rmaGlmm({ measure: "RD", ...tb, method: "EE" }), G2["RDUM.FSEE"], 5e-5);
    chk("PLNML", rmaGlmm({ measure: "PLN", xi, ni }), G2.PLNML, 1e-4);
    chk("PLNEE", rmaGlmm({ measure: "PLN", xi, ni, method: "EE" }), G2.PLNEE, 1e-10, 1e-5);
    chk("PREE", rmaGlmm({ measure: "PR", xi, ni, method: "EE" }), G2.PREE, 1e-10);
    chk("PLNmods", rmaGlmm({ measure: "PLN", xi, ni, mods: B.ablat }), G2.PLNmods, 5e-5);
    chk("PLNagq1", rmaGlmm({ measure: "PLN", xi, ni, nAGQ: 1 }), G2.PLNagq1, 5e-4, 5e-3);
    chk("zeroPLN", rmaGlmm({ measure: "PLN", xi: G2.zero.xi, ni: G2.zero.ni }), G2.zeroPLN, 5e-5);
    chk("RRt", rmaGlmm({ measure: "RR", ...tb, test: "t" }), G3.RRt, 5e-4);
    chk("RRcod1", rmaGlmm({ measure: "RR", ...tb, coding: 1 }), G3.RRcod1, 5e-5);
    chk("RDmodsEE", rmaGlmm({ measure: "RD", ...tb, mods: B.ablat, method: "EE" }), G3.RDmodsEE, 5e-5);
    const T = G3.tab;
    chk("RR00", rmaGlmm({ measure: "RR", ...T }), G3.RR00, 1e-6);
    chk("RR00ee", rmaGlmm({ measure: "RR", ...T, method: "EE" }), G3.RR00ee, 1e-6);
    chk("RRrs", rmaGlmm({ measure: "RR", ...T, model: "UM.RS", method: "EE" }), G3.RRrs, 5e-5);
    // the saturated model at the boundary (a proportion 1 with PLN, 0 or 1 with PR): R's warning, the tests NA
    for (const m of ["PLN", "PR"] as const) {
      const f = rmaGlmm({ measure: m, xi: G3.x, ni: G3.n, method: "EE" }), r = G3[`${m}ee`];
      expect(rel(f.beta, r.beta)).toBeLessThan(1e-8);
      expect(rel(f.se, r.se)).toBeLessThan(1e-4);
      expect(f["QE.Wld"]).toBeNaN();
      expect(r["QE.Wld"]).toBeNull();
      expect(f["fit.stats"].dev).toBeNaN();
      expect(f.warnings).toEqual([r.warnings].flat());
    }
  });
  it("R's errors; and the identity link with ML (R's lme4 fits RD UM.FS and PR with a warning)", () => {
    for (const md of ["CM.EL", "CM.AL"] as const) for (const m of ["RR", "RD"] as const) {
      expect(() => rmaGlmm({ measure: m, ...tb, model: md })).toThrow(G1[`${m}${md}`].error);
    }
    for (const m of ["PAS", "IR"]) expect(G1[m].error).toBe("Unknown 'measure' specified.");
    expect(() => rmaGlmm({ measure: "PAS" as never, xi, ni })).toThrow("Unknown 'measure' specified.");
    expect(G2["RDUM.RSML"].error).toContain("Cannot fit ML model");
    // RD UM.FS ML and PR ML: R fits (its Hessian warning); so does rStats.js's glmer since 1.35.0's fix of
    // BUG-metafor-1, to another estimate: R's logLik of its glmer fit is -Inf there (test/fixes135.test.ts)
    expect(G2["RDUM.FSML"].error).toBeUndefined();
    for (const f of [rmaGlmm({ measure: "RD", ...tb }), rmaGlmm({ measure: "PR", xi, ni })]) expect(Number.isFinite(f.beta[0]!)).toBe(true);
  });
  it("escalc's PLN and PR with the corrections for 0 and n", () => {
    for (const m of ["PLN", "PR"] as const) for (const [suf, o] of [["", {}], ["all", { to: "all" }], ["none", { to: "none" }], ["if0all", { to: "if0all", add: 0.25 }], ["mi", null]] as const) {
      const e = o === null ? escalc(m, { xi: G3.x, mi: G3.x.map((x: number, i: number) => G3.n[i] - x) }) : escalc(m, { xi: G3.x, ni: G3.n, ...o });
      const r = G3[`esc${m}${suf}`];
      expect(rel(e.yi, r.yi, 1e-3), `${m}${suf} yi`).toBeLessThan(1e-14);
      expect(rel(e.vi, r.vi, 1e-6), `${m}${suf} vi`).toBeLessThan(1e-13);
      expect(e.warnings, `${m}${suf}`).toEqual([r.warnings].flat());
    }
    expect(rel(escalc("PLN", { xi, ni }).yi, G2.escPLN.yi)).toBeLessThan(1e-14);
    expect(rel(escalc("PR", { xi, ni }).vi, G2.escPR.vi)).toBeLessThan(1e-14);
  });
});

describe("the edges of 1.35.0's metafor parts: scales, weights 1e+-200, many estimates", () => {
  it("robust CR2 and weighted CR1 are equivariant from 1e-150 to 1e150 (variances 1e+-300)", () => {
    const Q = fx.cr1.eq;
    const fit = (c: number, o: Parameters<typeof rma>[2] = {}) => rma(Q.yi.map((y: number) => y * c), Q.vi.map((v: number) => v * c * c), { mods: Q.x, ...o });
    const base = robustRma(fit(1), Q.cl, { clubSandwich: true }), bw = robustRma(fit(1, { method: "GENQ", weights: Q.vi.map(() => 1) }), Q.cl);
    for (const c of [1e150, 1e-150]) {
      const r = robustRma(fit(c), Q.cl, { clubSandwich: true });
      expect(rel(r.se.map((s) => s / c), base.se)).toBeLessThan(1e-12);
      expect(rel(r.ddf, base.ddf)).toBeLessThan(1e-12);
      expect(rel(r.QM, base.QM)).toBeLessThan(1e-12);
      expect(rel(robustRma(fit(c, { method: "GENQ", weights: Q.vi.map(() => 1) }), Q.cl).se.map((s) => s / c), bw.se)).toBeLessThan(1e-12);
    }
  });
  it("vcalc with time2 and rvars: variances 1e+-300, weights 1e200, 2000 estimates", () => {
    const vi = [0.1, 0.2, 0.15, 0.12, 0.3, 0.25], cl = [1, 1, 1, 2, 2, 2], ones = [1, 1, 1, 1, 1, 1];
    const opts = { cluster: cl, grp1: ones, grp2: ones, time1: [2, 3, 4, 2, 3, 4], time2: ones, phi: 0.8 };
    const base = vcalc(vi, { ...opts, w1: [1, 2, 3, 1, 1, 1], w2: [1, 1, 1, 1, 1, 1] }).V;
    for (const d of [1e300, 1e-300]) expect(rel(vcalc(vi.map((v) => v * d), { ...opts, w1: [1, 2, 3, 1, 1, 1], w2: ones }).V.flat().map((z) => z / d), base.flat(), 1)).toBeLessThan(1e-14);
    // the correlations depend on the weights' ratios only (they were NaN at 1e200 before: products out of range)
    expect(rel(vcalc(vi, { ...opts, w1: [1e200, 2e200, 3e200, 1, 1, 1], w2: [1e200, 1e200, 1e200, 1, 1, 1] }).V.flat(), base.flat(), 1)).toBeLessThan(1e-14);
    expect(rel(vcalc(vi, { cluster: cl, grp1: [2, 3, 4, 2, 3, 4], grp2: ones, w1: [1e200, 2e200, 3e200, 1, 2, 3], w2: [1e200, 1e200, 1e200, 1, 1, 1] }).V.flat(), vcalc(vi, { cluster: cl, grp1: [2, 3, 4, 2, 3, 4], grp2: ones, w1: [1, 2, 3, 1, 2, 3], w2: ones }).V.flat(), 1)).toBeLessThan(1e-14);
    const rv = [[1, 0.5, 0.3, 1, 0.2, 0.1], [NaN, 1, 0.4, NaN, 1, 0.6], [NaN, NaN, 1, NaN, NaN, 1]];
    const rb = vcalc(vi, { cluster: cl, rvars: rv }).V;
    for (const d of [1e300, 1e-300]) expect(rel(vcalc(vi.map((v) => v * d), { cluster: cl, rvars: rv }).V.flat().map((z) => z / d), rb.flat(), 1)).toBeLessThan(1e-14);
    const k = 2000, c5 = Array.from({ length: k }, (_, i) => Math.floor(i / 5));
    const t0 = Date.now();
    vcalc(Array(k).fill(0.1), { cluster: c5, grp1: Array(k).fill(1), grp2: Array(k).fill(1), time1: c5.map((_, i) => (i % 5) + 2), time2: Array(k).fill(1), phi: 0.5 });
    vcalc(Array(k).fill(0.1), { cluster: c5, rvars: Array.from({ length: 5 }, (_, j) => c5.map((_, i) => (i % 5 === j ? 1 : i % 5 > j ? 0.3 : NaN))) });
    noteTime(Date.now() - t0, 5000);
  });
});
