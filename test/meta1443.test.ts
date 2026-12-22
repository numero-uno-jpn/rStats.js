// The meta-analysis fixes of 1.44.3 (K1-K14 of experiments/review1443-meta.md) against R 4.6.2 (metafor, meta,
// netmeta): experiments/review1443-meta-fix1.R and review1443-meta-fix2.R with their outputs (.txt).
import { describe, expect, it } from "vitest";
import {
  baujat, metabias, metabin, metacum, metagen, metainf, metareg, metaSubgroup, netmeta, netsplit, predictRma, regtest, rma,
  rmaGlmm, rmaMv, trimfill,
} from "../src/entries/tests.js";

const close = (got: number | number[], want: number | number[], tol = 1e-6): void => {
  const g = Array.isArray(got) ? got : [got], w = Array.isArray(want) ? want : [want];
  expect(g.length).toBe(w.length);
  g.forEach((x, i) => {
    if (Number.isNaN(w[i]!)) expect(x).toBeNaN();
    else expect(Math.abs(x - w[i]!)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(w[i]!)));
  });
};
const coef = (f: { beta: { rows: number[][] } }): number[] => f.beta.rows.map((r) => r[0]!);

const yi7 = [0.1, 0.3, 0.35, 0.6, 0.2, 0.5, 0.45], vi7 = [0.02, 0.03, 0.025, 0.04, 0.05, 0.03, 0.02];
const x1 = [1, 2, 3, 4, 5, 6, 7], x3 = [0, 1, 0, 1, 1, 0, 1];
const yi = [0.1, 0.3, 0.35, 0.6, 0.2, 0.5, 0.45, 0.9], vi = [0.02, 0.03, 0.025, 0.04, 0.05, 0.03, 0.02, 0.06];
const id = [1, 2, 3, 4, 5, 6, 7, 8];
const xNA = [1, 2, NaN, 4, 5, 6, 7, 8], xInf = [1, 2, Infinity, 4, 5, 6, 7, 8];
const TE = [0.1, 0.3, 0.35, 0.6, 0.2, 0.5, 0.45, 0.9], se = [0.14, 0.17, 0.16, 0.2, 0.22, 0.17, 0.14, 0.3];
const ai = [2, 4, 6, 3, 5], n1 = [20, 25, 30, 22, 28], ci = [5, 6, 9, 4, 8], n2 = [21, 24, 31, 20, 27];

describe("K1 predictRma with a vector newmods", () => {
  const g = rma(yi7, vi7, { mods: { columns: [x1, x3] } });
  it("K1 is one row for two moderators", () => {
    const p = predictRma(g, { newmods: [3, 1] });
    close(p.pred as number, 0.312762571610439);
    close(p.se as number, 0.104817139428693);
  });
  it("K1 without an intercept, and a row with the intercept's column", () => {
    // (one row 3 b1 + b2: R's 0.2717 comes from its own fit without an intercept, whose QE and tau2 differ, a known
    // difference of rma with intercept FALSE; experiments/review1443-meta-fix3.R)
    const g0 = rma(yi7, vi7, { mods: { columns: [x1, x3] }, intercept: false }), b = coef(g0);
    close(predictRma(g0, { newmods: [3, 1] }).pred as number, 3 * b[0]! + b[1]!, 1e-12);
    close(predictRma(g, { newmods: [3, 1, 2] }).pred as number, 0.522352779259208);
  });
  it("K1 one moderator keeps one value per prediction", () => {
    const h = rma(yi7, vi7, { mods: x1 });
    expect((predictRma(h, { newmods: [1, 2, 3] }).pred as number[]).length).toBe(3);
  });
});

describe("K2 missing and infinite moderators", () => {
  it("K2 rma: an error for NaN, null and Inf (D1335; R omits NA and stops for Inf)", () => {
    expect(() => rma(yi, vi, { mods: xNA })).toThrow("infinite or missing values in 'x'");
    expect(() => rma(yi, vi, { mods: [1, 2, null as unknown as number, 4, 5, 6, 7, 8] })).toThrow("infinite or missing values in 'x'");
    expect(() => rma(yi, vi, { mods: xInf })).toThrow("infinite or missing values in 'x'");
    expect(() => rma(yi, vi, { mods: { columns: [xNA, x1.concat(8)] } })).toThrow("infinite or missing values in 'x'");
  });
  it("K2 rmaMv: the row omitted, as rma.mv", () => {
    const f = rmaMv(yi, vi, { mods: xNA, random: "~ 1 | id", data: { id } });
    expect(f.k).toBe(7);
    close(f.beta, [0.089003083247244, 0.0678442959950728], 1e-5);
    close(f.se, [0.1337267235813567, 0.0265331532699378], 1e-5);
    expect(f.warnings).toContain("1 row with NAs omitted from model fitting.");
    expect(f.warnings).not.toContain("Redundant predictors dropped from the model.");
    const g = rmaMv(yi, vi, { mods: { columns: [xNA, xNA.map((z) => z * z)] }, random: "~ 1 | id", data: { id } });
    expect([g.k, g.beta.length]).toEqual([7, 3]);
    expect(() => rmaMv(yi, vi, { mods: xInf, random: "~ 1 | id", data: { id } })).toThrow("Error in check for redundant predictors.");
  });
  it("K2 rmaGlmm: an error, as a missing count (R omits NA and stops for Inf)", () => {
    expect(() => rmaGlmm({ measure: "OR", ai, n1i: n1, ci, n2i: n2, mods: [1, NaN, 3, 4, 5] })).toThrow("NA/NaN/Inf in 'x'");
    expect(() => rmaGlmm({ measure: "OR", ai, n1i: n1, ci, n2i: n2, mods: [1, Infinity, 3, 4, 5] })).toThrow("NA/NaN/Inf in 'x'");
  });
  it("K2 metareg: the study left out, as meta's metareg", () => {
    const f = metareg(metagen(TE, se), xNA.map((z) => [z]));
    expect(f.k).toBe(7);
    close(coef(f), [0.100113929811248, 0.063496757329047], 1e-5);
    expect(f.warnings[0]).toBe("1 study with NAs omitted from model fitting.");
    const se0 = se.slice(); se0[1] = 0;
    const g = metareg(metagen(TE, se0), xNA.map((z) => [z]));
    expect(g.k).toBe(6);
    close(coef(g), [0.0596167193937785, 0.0693458780713209], 1e-5);
    expect(g.warnings[0]).toBe("2 studies with NAs omitted from model fitting.");
    expect(() => metareg(metagen(TE, se), xInf.map((z) => [z]))).toThrow("infinite or missing values in 'x'");
  });
});

const mHK = metagen(TE, se, { methodTau: "DL", methodRandomCi: "HK", levelMa: 0.9 });

describe("K3 trimfill inherits methodRandomCi and levelMa", () => {
  it("K3", () => {
    const tf = trimfill(mHK);
    expect(tf.k0).toBe(2);
    close([tf.meta["TE.random"], tf.meta["lower.random"], tf.meta["upper.random"], tf.meta["seTE.random"]], [0.3189588474456676, 0.1624650894496912, 0.475452605441644, 0.0853704947513584]);
    expect(tf.meta.methodRandomCi).toBe("HK");
    expect(tf.meta.levelMa).toBe(0.9);
  });
});

describe("K4 metainf and metacum use the fit's levelMa", () => {
  it("K4 metainf", () => {
    const r = metainf(mHK);
    close(r.lower, [0.320593973776749, 0.271367695123885, 0.263302168495581, 0.239404008198142, 0.278364967760144, 0.241599608128173, 0.237944717310369, 0.243119430607291]);
    close(r.upper, [0.544399466737349, 0.487125561685562, 0.481160118816244, 0.450839569635488, 0.487930824622564, 0.45735747468985, 0.461750210270968, 0.448738734327512]);
    close(metainf(mHK, { pooled: "random" }).lower, [0.308327352802654, 0.226644922049789, 0.216935493368599, 0.199431842343087, 0.240342596693167, 0.197562034421825, 0.197076003174369, 0.220053219478969]);
  });
  it("K4 metacum", () => {
    close(metacum(mHK, { pooled: "random" }).lower, [-0.130279507773206, -0.438834169275323, 0.000482834299113194, 0.0725654475634097, 0.112598718056804, 0.171795226669922, 0.220053219478969, 0.237173463856479]);
    close(metacum(mHK).lower, [-0.130279507773206, 0.00306502757489205, 0.0865196663653979, 0.160540103781599, 0.157436381405852, 0.205125291448406, 0.243119430607291, 0.268331285506925]);
  });
});

describe("K5 metaSubgroup tauCommon by the overall estimator", () => {
  it("K5", () => {
    const g = ["a", "a", "b", "b", "a", "b", "b", "a"];
    const pick = (v: number[], r: number[]): number[] => r.map((i) => v[i]!);
    const s = metaSubgroup(metagen(TE, se, { methodTau: "DL" }), g, (r) => metagen(pick(TE, r), pick(se, r), { methodTau: "DL" }), { tauCommon: true });
    close(s["tau2.w"], [0.00527193032272311, 0.00527193032272311]);
    close(s["TE.random.w"], [0.2634210459687919, 0.4624026415913574]);
    close(s["seTE.random.w"], [0.100708593573228, 0.0898206250244959]);
    close(s["Q.b.random"], 2.1742861291005);
  });
});

const yr = [0.1, 0.3, 0.35, 0.6, 0.2, 0.5, 0.45, 0.9, 0.15, 0.4], vr = [0.02, 0.03, 0.025, 0.04, 0.05, 0.03, 0.02, 0.06, 0.01, 0.045];
const xr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], ni = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

describe("K6 regtest keeps the fit's moderators", () => {
  it("K6 rma, knha and lm", () => {
    const r = regtest(rma(yr, vr, { mods: xr }), { retFit: true });
    close([r.zval, r.pval], [2.84672282927160492, 0.00441718031027452]);
    expect([r.dfs, r.est, r["ci.lb"], r["ci.ub"]].every(Number.isNaN)).toBe(true);
    close(coef(r.fit as Parameters<typeof coef>[0]), [-0.3280441537055474, 0.0187336065031305, 3.5196052795924535], 1e-5);
    const k = regtest(rma(yr, vr, { mods: xr, test: "knha" }));
    close([k.zval, k.pval, k.dfs], [2.845600866281115, 0.0248444620901937, 7]);
    const l = regtest(rma(yr, vr, { mods: xr }), { model: "lm" });
    close([l.zval, l.pval, l.dfs], [2.8456009856114131, 0.0248444578438984, 7]);
    expect(l.est).toBeNaN();
    expect([r.warnings, k.warnings, l.warnings]).toEqual([[], [], []]);
  });
});

describe("K7 regtest predictors from the sample sizes", () => {
  const want: Record<string, number[]> = {
    "ni rma": [0.688767213707245, 0.490969771043516, NaN, NaN, NaN, NaN],
    "ni lm": [0.299040025593373, 0.772530585919581, 8, NaN, NaN, NaN],
    "ninv rma": [-1.379001127521332, 0.167894406259658, NaN, 0.455082072251023, 0.259138102306472, 0.651026042195573],
    "ninv lm": [-1.168437663978492, 0.276268118560633, 8, 0.401576694796461, 0.186150239807451, 0.617003149785471],
    "sqrtni rma": [0.885909978750919, 0.375666038481071, NaN, NaN, NaN, NaN],
    "sqrtni lm": [0.525413823087325, 0.613542648152587, 8, NaN, NaN, NaN],
    "sqrtninv rma": [-1.258307567526559, 0.208280545410544, NaN, 0.56114695086963, 0.212890482954429, 0.909403418784831],
    "sqrtninv lm": [-0.9954936336636546, 0.3486494969934042, 8, 0.4723191503210797, 0.0939520070972319, 0.8506862935449275],
  };
  for (const [key, w] of Object.entries(want)) {
    it(`K7 ${key}`, () => {
      const [predictor, model] = key.split(" ") as ["ni", "rma"];
      const r = regtest(yr, vr, { predictor, model, ni });
      close([r.zval, r.pval, r.dfs, r.est, r["ci.lb"], r["ci.ub"]], w, 1e-5);
      expect(r.warnings).toEqual([]);
    });
  }
  it("K7 an unknown predictor and a missing ni are errors", () => {
    expect(() => regtest(yr, vr, { predictor: "foo" as "ni" })).toThrow("'arg' should be one of");
    expect(() => regtest(yr, vr, { predictor: "ni" })).toThrow("No sample size information available to use this predictor.");
  });
});

describe("K8 netmeta's reference group", () => {
  const TEn = [0.2, 0.5, 0.3, 0.1, 0.4, 0.25], sen = [0.1, 0.15, 0.12, 0.2, 0.1, 0.13];
  const t1 = ["Placebo", "Placebo", "Drug", "Placebo", "Drug", "Placebo"], t2 = ["Drug", "Other", "Other", "Drug", "Other", "Other"];
  const st = ["s1", "s2", "s3", "s4", "s5", "s6"];
  it("K8 an unknown one is an error", () => {
    expect(() => netmeta(TEn, sen, t1, t2, st, { referenceGroup: "Z" })).toThrow("Admissible values for argument 'reference.group':\n  'Drug' - 'Other' - 'Placebo'\n  (unmatched value: 'Z')");
  });
  it("K8 matched ignoring case or by a unique start, as netmeta", () => {
    for (const [given, ref] of [["Placebo", "Placebo"], ["placebo", "Placebo"], ["PLACEBO", "Placebo"], ["Pl", "Placebo"], ["Dr", "Drug"], ["O", "Other"], ["", ""]] as const)
      expect(netmeta(TEn, sen, t1, t2, st, { referenceGroup: given }).referenceGroup).toBe(ref);
    expect(netsplit(netmeta(TEn, sen, t1, t2, st, { referenceGroup: "placebo" }))["direct.common"].comparison).toEqual(["Drug:Other", "Drug:Placebo", "Other:Placebo"]);
    expect(netsplit(netmeta(TEn, sen, t1, t2, st))["direct.common"].comparison).toEqual(["Other:Drug", "Placebo:Drug", "Other:Placebo"]);
  });
});

describe("K9 metabias counts and K10 metareg mods: one per study", () => {
  const e1 = [3, 5, 2, 8, 4, 6], m1 = [30, 40, 25, 50, 35, 45], e2 = [6, 9, 5, 12, 7, 10], m2 = [30, 42, 26, 48, 34, 44];
  const m = metabin(e1, m1, e2, m2, { sm: "OR" });
  it("K9", () => {
    expect(() => metabias(m, { method: "Harbord", counts: { e1: e1.slice(0, 5), n1: m1, e2, n2: m2 } })).toThrow("counts.e1 must have one value per study (6), not 5");
    expect(() => metabias(m, { method: "Peters", counts: { e1, n1: m1, e2: [...e2, 1], n2: m2 } })).toThrow("counts.e2 must have one value per study (6), not 7");
  });
  it("K10", () => {
    expect(() => metareg(metagen(TE, se), [[1], [2], [3]])).toThrow("mods must have one row per study (8), not 3");
    expect(() => metareg(metagen(TE, se), [1, 2, 3, 4, 5, 6, 7, 8, 9].map((z) => [z]))).toThrow("mods must have one row per study (8), not 9");
  });
});

describe("K11 a formula mods with a missing value", () => {
  it("K11 rma: an error (D1335), not the wrong length error", () => {
    expect(() => rma(yi, vi, { mods: "~ x", data: { x: xNA } })).toThrow("infinite or missing values in 'x'");
  });
  it("K11 rmaMv: the row omitted, as rma.mv", () => {
    const f = rmaMv(yi, vi, { mods: "~ xm", data: { xm: xNA, id }, random: "~ 1 | id" });
    expect(f.k).toBe(7);
    expect(f.names).toEqual(["intrcpt", "xm"]);
    close(f.beta, [0.089003083247244, 0.0678442959950728], 1e-5);
    expect(f.warnings).toContain("1 row with NAs omitted from model fitting.");
  });
});

describe("K12 rmaMv slab length and K13 btt out of range", () => {
  it("K12", () => {
    expect(() => rmaMv(yi, vi, { random: "~ 1 | id", data: { id }, slab: ["a", "b"] })).toThrow("Length of the 'slab' argument (2) does not correspond to the size of the dataset (8).");
  });
  it("K13", () => {
    for (const btt of [[3], [0]]) {
      expect(() => rmaMv(yi, vi, { mods: id, random: "~ 1 | id", data: { id }, btt })).toThrow("Non-existent coefficient(s) specified via 'btt'.");
      expect(() => rmaGlmm({ measure: "OR", ai, n1i: n1, ci, n2i: n2, mods: [1, 2, 3, 4, 5], btt })).toThrow("Non-existent coefficient(s) specified via 'btt'.");
    }
  });
});

describe("K14 baujat's studies", () => {
  it("K14 labels the values, also after a study without weight", () => {
    const b = baujat(metagen([0.1, 0.3, 0.35, 0.6, 0.2], [0.14, 0.17, 0.16, 0.2, 0.22]));
    close(b.x, [1.71727280685016748, 0.00946310271144512, 0.17293819655801287, 2.5048972162376737, 0.14392593680396748]);
    close(b.y, [0.73425871537283749, 0.00241220859226809, 0.05145651229280545, 0.43085031250500727, 0.01986623036636117]);
    expect(b.studlab).toEqual(["1", "2", "3", "4", "5"]);
    expect(baujat(metagen([0.1, 0.3, 0.35, 0.6, 0.2], [0.14, 0, 0.16, 0.2, 0.22])).studlab).toEqual(["1", "3", "4", "5"]);
  });
});
