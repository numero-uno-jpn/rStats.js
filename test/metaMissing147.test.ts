// The meta functions and escalc with a missing study value (1.47.0, D1425, the owner's decision of 2026-12-18): the
// study is left out of the pooling and of k (dataUsage: "missing" with its variable), escalc gives NaN, as R's meta
// 8.5.0 and metafor 5.2.1 (experiments/w147/w1num2/01-meta-missing.R and .txt; the Mantel-Haenszel estimates of the
// studies without a missing value: 01b-meta-mh-subsets.R and .txt). Invalid values (not missing) stay errors.
import { describe, expect, it } from "vitest";
import { escalc, metabin, metacont, metacor, metacum, metagen, metainc, metainf, metamean, metaprop, metapropGlmm, metarate } from "../src/api-reference.js";

const NA = NaN;
const rep = (v: readonly number[], i: number, x = NA): number[] => v.map((z, j) => (j === i - 1 ? x : z));
const close = (a: number, b: number, tol = 1e-12): void => {
  if (Number.isNaN(b)) expect(a).toBeNaN();
  else expect(Math.abs(a - b)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b)));
};
const closeAll = (a: readonly number[], b: readonly number[], tol = 1e-12): void => {
  expect(a.length).toBe(b.length);
  a.forEach((x, i) => close(x, b[i]!, tol));
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const common = (m: any): number[] => [m["TE.common"], m["seTE.common"]];

describe("meta functions with a missing study value (D1425)", () => {
  const te = [0.2, 0.5, 0.1, 0.35, -0.05], se = [0.1, 0.2, 0.15, 0.12, 0.25];

  it("metagen leaves out a study with a missing TE or seTE (R's k 4 of 5, weights 0)", () => {
    const m = metagen(rep(te, 2), se);
    expect(m.k).toBe(4);
    expect(m.dataUsage).toEqual({ unit: "study", nInput: 5, nUsed: 4, dropped: [{ reason: "missing", variable: "TE", count: 1, rows: [1] }] });
    closeAll(common(m), [0.20857902368293862, 0.06595398017715318]);
    close(m.Q, 2.99002470329198, 1e-13);
    expect(m["w.common"][1]).toBe(0);
    expect(m.TE[1]).toBeNaN();
    expect(m.warnings).toEqual([]);
    const m2 = metagen(rep(te, 2), rep(se, 4));
    expect(m2.k).toBe(3);
    closeAll(common(m2), [0.14736842105263159, 0.07894736842105263]);
    expect(m2.dataUsage!.dropped).toEqual([{ reason: "missing", variable: "TE", count: 1, rows: [1] }, { reason: "missing", variable: "seTE", count: 1, rows: [3] }]);
    // with a seTE of 0 as well: R's warning, both left out (k 3)
    const m3 = metagen(te, rep(rep(se, 3), 4, 0));
    expect(m3.k).toBe(3);
    closeAll(common(m3), [0.22482269503546104, 0.0842151921066519]);
    expect(m3.warnings).toEqual(["Zero values in seTE replaced by NAs."]);
    // DerSimonian-Laird: tau2 0, the random effect the common one
    const m4 = metagen(rep(te, 2), se, { methodTau: "DL" });
    close(m4.tau2, 0);
    closeAll([m4["TE.random"], m4["seTE.random"]], [0.2085790236829386, 0.0659539801771532]);
  });

  it("metagen: one study left (R's k 1), every study missing (R's NA throughout, k 0)", () => {
    const one = metagen([0.2, NA, NA], [0.1, 0.2, NA]);
    expect(one.k).toBe(1);
    closeAll(common(one), [0.2, 0.1]);
    expect(one.tau2).toBeNaN();
    const none = metagen([NA, NA, NA], [0.1, 0.2, 0.3]);
    expect(none.k).toBe(0);
    for (const key of ["TE.common", "seTE.common", "TE.random", "seTE.random", "tau2", "Q", "I2", "lower.predict"] as const) expect(none[key]).toBeNaN();
    expect(none["w.common"]).toEqual([0, 0, 0]);
    expect(none.levelMa).toBe(0.95);
    expect(none.dataUsage).toMatchObject({ nInput: 3, nUsed: 0 });
  });

  it("metagen: invalid values stay errors (an infinite TE: R pools it to Inf)", () => {
    expect(() => metagen(rep(te, 2, Infinity), se)).toThrow("TE must be finite");
    expect(() => metagen(te, rep(se, 2, -1))).toThrow("seTE finite and non-negative");
    expect(() => metagen([0.1, NA], [0, 0.2])).toThrow("no study with a finite estimate");
  });

  const e1 = [12, 8, 20, 5, 15], n1 = [100, 80, 150, 60, 120], e2 = [18, 10, 25, 9, 14], n2 = [100, 85, 150, 62, 118];

  it("metabin leaves out a study with a missing count: the Mantel-Haenszel estimate of the other studies (R's own on them)", () => {
    // R's MH with e1[2] missing counts the study in the denominator (-0.37595); R on the four other studies -0.23881
    const m = metabin(rep(e1, 2), n1, e2, n2);
    expect(m.k).toBe(4);
    closeAll(common(m), [-0.2388060961116149, 0.1725101843812901]);
    closeAll(m.TE.slice(2), [-0.2231435513142097, -0.5549968420791284, 0.0521857531705702]);
    expect([m.TE[1], m.seTE[1]]).toEqual([NaN, NaN]);
    expect(m["w.common"][1]).toBe(0);
    expect(m.dataUsage).toEqual({ unit: "study", nInput: 5, nUsed: 4, dropped: [{ reason: "missing", variable: "e1", count: 1, rows: [1] }] });
    closeAll(common(metabin(e1, n1, rep(e2, 4), n2)), [-0.192475032743733, 0.169279192095737]);
    // a missing n1 (both MH sums NA in R): R's -0.23145
    closeAll(common(metabin(e1, rep(n1, 3), e2, n2)), [-0.231450579600026, 0.197833030958], 1e-12);
    // RD, OR, Peto and the inverse variance
    closeAll(common(metabin(rep(e1, 2), n1, e2, n2, { sm: "RD" })), [-0.0325930174068224, 0.0233867370087036]);
    closeAll(common(metabin(rep(e1, 2), n1, e2, n2, { sm: "OR", method: "Peto" })), [-0.274597932247506, 0.197961000305772]);
    closeAll(common(metabin(rep(e1, 2), n1, e2, n2, { method: "Inverse" })), [-0.236835820751844, 0.173310945477505]);
    // DL with Q about the MH estimate: R's Q of the four studies 1.29418955755079
    close(metabin(rep(e1, 2), n1, e2, n2, { methodTau: "DL" }).Q, 1.29418955755079, 1e-13);
    // with a double zero as well (k 3)
    const dz = metabin([0, NA, 20, 5, 15], n1, [0, 10, 25, 9, 14], n2);
    expect(dz.k).toBe(3);
    closeAll(common(dz), [-0.182801260593244, 0.199549653234822]);
  });

  it("metabin: every study missing gives NaN (R's MH -Inf, its other values NA), invalid counts stay errors", () => {
    const m = metabin([NA, NA, NA, NA, NA], n1, e2, n2);
    expect(m.k).toBe(0);
    expect(common(m)).toEqual([NaN, NaN]);
    expect(m["TE.random"]).toBeNaN();
    expect(() => metabin(rep(e1, 2, 90), n1, e2, n2)).toThrow("events must lie in 0..n");
    expect(() => metabin(rep(e1, 2, -1), n1, e2, n2)).toThrow("events must lie in 0..n");
    expect(() => metabin(rep(e1, 2), rep(n1, 3, 0), e2, n2)).toThrow("events must lie in 0..n");
  });

  it("metainf and metacum of a metabin fit with a missing study refit the studies without it", () => {
    const m = metabin(rep(e1, 3), n1, e2, n2);
    const sub = (drop: number): number => {
      const keep = [0, 1, 3, 4].filter((i) => i !== drop);
      return metabin(keep.map((i) => e1[i]!), keep.map((i) => n1[i]!), keep.map((i) => e2[i]!), keep.map((i) => n2[i]!))["TE.common"];
    };
    const inf = metainf(m);
    expect(inf.TE[2]).toBeCloseTo(-0.231450579600026, 12);
    [0, 1, 3, 4].forEach((d) => expect(inf.TE[d]).toBe(sub(d)));
    const cum = metacum(m);
    expect(cum.TE[2]).toBe(cum.TE[1]);
    // metagen: R's metainf and metacum (01b)
    const g = metagen(rep(te, 2), se);
    closeAll(metainf(g).TE, [0.215183917878529, 0.208579023682939, 0.234601557819053, 0.147368421052632, 0.227922077922078]);
    closeAll(metacum(g).TE, [0.2, 0.2, 0.169230769230769, 0.227922077922078, 0.208579023682939]);
  });

  const m1 = [10.2, 11.5, 9.8, 12.1, 10.9], s1 = [2.1, 2.5, 1.9, 2.8, 2.2], a1 = [30, 25, 40, 22, 35];
  const m2 = [9.5, 10.1, 9.9, 10.8, 10.0], s2 = [2.0, 2.4, 2.1, 2.6, 2.3], a2 = [31, 24, 38, 25, 33];

  it("metacont: TE NaN where a mean or n is missing, seTE NaN where anything is (R's NA)", () => {
    const m = metacont(a1, rep(m1, 2), s1, a2, m2, s2);
    expect(m.k).toBe(4);
    closeAll(common(m), [0.53222144171285646, 0.27303049501584292]);
    expect([m.TE[1], m.seTE[1]]).toEqual([NaN, NaN]);
    const sd = metacont(a1, m1, rep(s1, 3), a2, m2, s2);
    closeAll(common(sd), [0.98805048682986041, 0.30702930001144851]);
    close(sd.TE[2]!, -0.0999999999999996, 1e-12);
    expect(sd.seTE[2]).toBeNaN();
    const n = metacont(rep(a1, 4), m1, s1, a2, m2, s2);
    closeAll(common(n), [0.5716147253233692, 0.2686084561639635]);
    expect([n.TE[3], n.seTE[3]]).toEqual([NaN, NaN]);
    expect(n.dataUsage!.dropped).toEqual([{ reason: "missing", variable: "n1", count: 1, rows: [3] }]);
    const two = metacont(a1, m1, s1, a2, rep(m2, 5), rep(s2, 2));
    expect(two.k).toBe(3);
    closeAll(common(two), [0.409850822228707, 0.315197012638983]);
    closeAll(common(metacont(a1, rep(m1, 2), s1, a2, m2, s2, { sm: "SMD" })), [0.25710045791142166, 0.12649393821293847]);
    closeAll(common(metacont(rep(a1, 4), m1, s1, a2, m2, s2, { sm: "SMD" })), [0.274802379450048, 0.126104423795524]);
    closeAll(common(metacont(a1, rep(m1, 2), s1, a2, m2, s2, { sm: "ROM" })), [0.05399348084200961, 0.02677902509083035]);
    // a missing value with an sd of 0 elsewhere: R's note, k 3
    const z = metacont(a1, rep(m1, 2), rep(s1, 3, 0), a2, m2, s2);
    expect(z.k).toBe(3);
    closeAll(common(z), [0.88992058560677501, 0.34164630170439392]);
    expect(z.warnings).toEqual(["Note, studies with non-positive values for sd.e or sd.c get no weight in meta-analysis."]);
    expect(() => metacont(a1, m1, rep(s1, 2, -1), a2, m2, s2)).toThrow("sd must be finite and non-negative");
  });

  it("metaprop and metapropGlmm leave out a study with a missing count (meta stops on a missing n)", () => {
    const ev = [12, 8, 20, 5, 15], nn = [100, 80, 150, 60, 120];
    const m = metaprop(rep(ev, 2), nn);
    expect(m.k).toBe(4);
    closeAll(common(m), [-1.973942275035993, 0.148084513241671]);
    closeAll(common(metaprop(rep(ev, 2), nn, { sm: "PFT" })), [0.3598255366504152, 0.0240562612162344]);
    closeAll(common(metaprop(rep(ev, 2), nn, { sm: "PRAW" })), [0.1185447888980635, 0.0155649912957336]);
    closeAll(common(metaprop(rep(ev, 2), nn, { sm: "PLN" })), [-2.101004955477952, 0.129847476636305]);
    closeAll(common(metaprop(rep(ev, 2), nn, { sm: "PAS" })), [0.3543665302015423, 0.0241121411085206]);
    const pft = metaprop(rep(ev, 2), nn, { sm: "PFT" });
    close(pft.seTE[1]!, 0.0557278212575353, 1e-12);
    // a missing n: R stops ("'n' must be a positive integer >= 'x'"); left out here
    const n = metaprop(ev, rep(nn, 3));
    expect(n.k).toBe(4);
    expect(n.dataUsage!.dropped).toEqual([{ reason: "missing", variable: "n", count: 1, rows: [2] }]);
    // the GLMM (R's default): R's common effect -1.98365047703816
    const g = metapropGlmm(rep(ev, 2), nn);
    expect(g.k).toBe(4);
    close(g["TE.common"], -1.98365047703816, 1e-8);
    expect(g.warnings.slice(0, 2)).toEqual(["1 study with NAs omitted from model fitting.", "Some yi/vi values are NA."]);
    const none = metapropGlmm([NA, NA, NA], [10, 20, 30]);
    expect(none.k).toBe(0);
    expect(none["TE.common"]).toBeNaN();
    expect(none.dataUsage).toMatchObject({ nInput: 3, nUsed: 0 });
  });

  it("metamean, metarate and metacor", () => {
    const mm = [10.2, 11.5, 9.8, 12.1, 10.9], ms = [2.1, 2.5, 1.9, 2.8, 2.2], mn = [30, 25, 40, 22, 35];
    const a = metamean(mn, rep(mm, 2), ms);
    closeAll(common(a), [10.413515728064658, 0.189250822251428]);
    expect([a.TE[1], a.seTE[1]]).toEqual([NaN, NaN]);
    closeAll(common(metamean(mn, mm, rep(ms, 3))), [10.948245210562595, 0.219052671181383]);
    const b = metamean(rep(mn, 4), mm, ms);
    closeAll(common(b), [10.400239015803049, 0.185329964172396]);
    expect([b.TE[3], b.seTE[3]]).toEqual([NaN, NaN]);
    closeAll(common(metamean(mn, rep(mm, 2), ms, { sm: "MLN" })), [2.3502105108771252, 0.0181311879647037]);
    closeAll(common(metamean(rep(mn, 4), mm, ms, { sm: "MLN" })), [2.3470433541676723, 0.0177889949350143]);
    const re = [12, 8, 20, 5, 15], rt = [1000, 800, 1500, 600, 1200];
    closeAll(common(metarate(rep(re, 2), rt)), [-4.405611616443736, 0.138675049056307]);
    const t = metarate(re, rep(rt, 3));
    closeAll(common(t), [-4.489585081806321, 0.158113883008419]);
    close(t.seTE[2]!, 0.223606797749979, 1e-12);
    expect(t.dataUsage!.dropped).toEqual([{ reason: "missing", variable: "time", count: 1, rows: [2] }]);
    closeAll(common(metarate(rep(re, 2), rt, { sm: "IR" })), [0.01181859825927623, 0.00165786345127923]);
    closeAll(common(metarate(re, rep(rt, 3), { sm: "IRS" })), [0.10513356830598256, 0.00833333333333333]);
    closeAll(common(metarate(rep(re, 2), rt, { sm: "IRFT" })), [0.11183138689149272, 0.00762492851663023]);
    const rr = [0.3, 0.45, 0.2, 0.5, 0.38], rn = [50, 40, 80, 35, 60];
    closeAll(common(metacor(rep(rr, 2), rn)), [0.331169130195284, 0.0685188709827532]);
    closeAll(common(metacor(rr, rep(rn, 3))), [0.421170684262492, 0.0760285921269706]);
    closeAll(common(metacor(rep(rr, 2), rn, { sm: "COR" })), [0.334849112712862, 0.0591382739368184]);
    closeAll(common(metacor(rr, rep(rn, 3), { sm: "COR" })), [0.406046624317721, 0.0618355015748976]);
    expect(() => metacor(rep(rr, 2, 1.2), rn)).toThrow("cor must lie in [-1, 1]");
  });

  it("metainc: the Mantel-Haenszel estimate of the studies without a missing value (R's own on them)", () => {
    const ie1 = [12, 8, 20, 5, 15], it1 = [1000, 800, 1500, 600, 1200], ie2 = [18, 10, 25, 9, 14], it2 = [1000, 850, 1500, 620, 1180];
    const m = metainc(rep(ie1, 2), it1, ie2, it2);
    expect(m.k).toBe(4);
    closeAll(common(m), [-0.238806096111615, 0.18554070975274]);
    expect(m["w.common"][1]).toBe(0);
    closeAll(common(metainc(ie1, it1, rep(ie2, 4), it2)), [-0.192475032743733, 0.18199974885655]);
    closeAll(common(metainc(ie1, rep(it1, 3), ie2, it2)), [-0.231450579600026, 0.211349097605926]);
    closeAll(common(metainc(ie1, it1, ie2, rep(it2, 1))), [-0.179361798008951, 0.195266235977464]);
    closeAll(common(metainc(rep(ie1, 2), it1, ie2, it2, { sm: "IRD" })), [-0.00325930174068224, 0.00252485160377978]);
    closeAll(common(metainc(rep(ie1, 2), it1, ie2, it2, { method: "Inverse" })), [-0.236548688192027, 0.186446572137691]);
    const t = metainc(ie1, rep(it1, 3), ie2, it2);
    close(t.seTE[2]!, 0.3, 1e-12);
    expect(t.dataUsage!.dropped).toEqual([{ reason: "missing", variable: "t1", count: 1, rows: [2] }]);
    const none = metainc([NA, NA, NA, NA, NA], it1, ie2, it2);
    expect(none.k).toBe(0);
    expect(common(none)).toEqual([NaN, NaN]);
  });
});

describe("escalc with a missing value (metafor's NA)", () => {
  const e1 = [12, 8, 20, 5, 15], n1 = [100, 80, 150, 60, 120], e2 = [18, 10, 25, 9, 14], n2 = [100, 85, 150, 62, 118];
  const m1 = [10.2, 11.5, 9.8, 12.1, 10.9], s1 = [2.1, 2.5, 1.9, 2.8, 2.2], a1 = [30, 25, 40, 22, 35];
  const m2 = [9.5, 10.1, 9.9, 10.8, 10.0], s2 = [2.0, 2.4, 2.1, 2.6, 2.3], a2 = [31, 24, 38, 25, 33];

  it("the 2x2 measures: yi and vi NaN", () => {
    for (const ms of ["RR", "OR", "RD", "PETO"] as const) {
      const a = escalc(ms, { ai: rep(e1, 2), n1i: n1, ci: e2, n2i: n2 });
      expect([a.yi[1], a.vi[1]]).toEqual([NaN, NaN]);
      expect(a.warnings).toEqual([]);
      const b = escalc(ms, { ai: e1, n1i: n1, ci: e2, n2i: rep(n2, 3) });
      expect([b.yi[2], b.vi[2]]).toEqual([NaN, NaN]);
    }
    const rr = escalc("RR", { ai: rep(e1, 2), n1i: n1, ci: e2, n2i: n2 });
    closeAll([rr.yi[0]!, rr.vi[0]!], [-0.4054651081081644, 0.1188888888888889]);
  });

  it("MD and SMD: NaN where the missing value enters (R: MD's yi with a missing n, its vi with a missing mean)", () => {
    const md = escalc("MD", { m1i: rep(m1, 2), sd1i: s1, n1i: a1, m2i: m2, sd2i: s2, n2i: a2 });
    expect(md.yi[1]).toBeNaN();
    close(md.vi[1]!, 0.49, 1e-12);
    const mdn = escalc("MD", { m1i: m1, sd1i: s1, n1i: rep(a1, 4), m2i: m2, sd2i: s2, n2i: a2 });
    close(mdn.yi[3]!, 1.2999999999999989, 1e-12);
    expect(mdn.vi[3]).toBeNaN();
    const mds = escalc("MD", { m1i: m1, sd1i: s1, n1i: a1, m2i: m2, sd2i: rep(s2, 3), n2i: a2 });
    expect(mds.vi[2]).toBeNaN();
    for (const [k, i] of [["m1i", 2], ["sd2i", 3], ["n1i", 4]] as const) {
      const o = { m1i: m1, sd1i: s1, n1i: a1, m2i: m2, sd2i: s2, n2i: a2, [k]: rep(k === "m1i" ? m1 : k === "sd2i" ? s2 : a1, i) };
      const smd = escalc("SMD", o);
      expect([smd.yi[i - 1], smd.vi[i - 1]]).toEqual([NaN, NaN]);
    }
    const smd = escalc("SMD", { m1i: rep(m1, 2), sd1i: s1, n1i: a1, m2i: m2, sd2i: s2, n2i: a2 });
    closeAll([smd.yi[0]!, smd.vi[0]!], [0.3371402983429739, 0.0665230665442721], 1e-12);
    // invalid values stay errors
    expect(() => escalc("MD", { m1i: m1, sd1i: rep(s1, 2, -1), n1i: a1, m2i: m2, sd2i: s2, n2i: a2 })).toThrow("invalid means");
  });

  it("ZCOR and the counts: vi kept where the missing value does not enter (R's)", () => {
    const rr = [0.3, 0.45, 0.2, 0.5, 0.38], rn = [50, 40, 80, 35, 60];
    const z = escalc("ZCOR", { ri: rep(rr, 2), ni: rn });
    expect(z.yi[1]).toBeNaN();
    close(z.vi[1]!, 0.027027027027027, 1e-12);
    const zn = escalc("ZCOR", { ri: rr, ni: rep(rn, 3) });
    expect(zn.vi[2]).toBeNaN();
    // no warning about ni <= 3 for a missing ni
    expect(zn.warnings).toEqual([]);
    const ie1 = [12, 8, 20, 5, 15], it1 = [1000, 800, 1500, 600, 1200], ie2 = [18, 10, 25, 9, 14], it2 = [1000, 850, 1500, 620, 1180];
    const irr = escalc("IRR", { x1i: rep(ie1, 2), t1i: it1, x2i: ie2, t2i: it2 });
    expect([irr.yi[1], irr.vi[1]]).toEqual([NaN, NaN]);
    const irrt = escalc("IRR", { x1i: ie1, t1i: it1, x2i: ie2, t2i: rep(it2, 3) });
    expect(irrt.yi[2]).toBeNaN();
    close(irrt.vi[2]!, 0.09, 1e-12);
    const ird = escalc("IRD", { x1i: rep(ie1, 2), t1i: it1, x2i: ie2, t2i: it2 });
    expect([ird.yi[1], ird.vi[1]]).toEqual([NaN, NaN]);
    const ev = [12, 8, 20, 5, 15], nn = [100, 80, 150, 60, 120];
    for (const ms of ["PLO", "PLN", "PR"] as const) {
      const p = escalc(ms, { xi: rep(ev, 2), ni: nn });
      expect([p.yi[1], p.vi[1]]).toEqual([NaN, NaN]);
    }
    const plo = escalc("PLO", { xi: ev, ni: rep(nn, 3) });
    expect([plo.yi[2], plo.vi[2]]).toEqual([NaN, NaN]);
    const re = [12, 8, 20, 5, 15], rt = [1000, 800, 1500, 600, 1200];
    const irln = escalc("IRLN", { xi: re, ti: rep(rt, 3) });
    expect(irln.yi[2]).toBeNaN();
    close(irln.vi[2]!, 0.05, 1e-12);
    expect(irln.warnings).toEqual([]);
  });
});
