// The estimated marginal means' bugs found in the debugging stage after 1.44.0 (experiments/debug144-review-emmeans.md,
// experiments/debug144-log.md E1-E12), each with the input that showed it.
import { describe, expect, it } from "vitest";
import { contrast, emmConfint, emmeans, emmSummary, emtrends, jointTests, pairs, refGrid } from "../src/entries/emmeans.js";
import { clmm, glmer, lmer } from "../src/entries/mixed.js";
import { clm, polr } from "../src/entries/regression.js";
import { glm, lm } from "../src/entries/tests.js";
import { noteTime } from "./helpers/timing.js";

const LEVELS = { g: ["lo", "mid", "hi"] };

describe("E1: the grid's factor levels are the fit's, in the fit's order", () => {
  const d = { y: [1, 2, 3, 4, 5, 6, 7, 8, 9, 12], g: ["lo", "lo", "mid", "mid", "hi", "hi", "lo", "mid", "hi", "lo"], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };
  it("lm with `levels`: the grid, trt.vs.ctrl (control lo) and poly follow lo, mid, hi", () => {
    const f = lm("y ~ g + x", d, { levels: LEVELS });
    expect(refGrid(f).grid.g).toEqual(["lo", "mid", "hi"]);
    const e = emmeans(f, "g");
    const means = emmSummary(e).data.emmean as number[];
    const tc = emmSummary(contrast(e, "trt.vs.ctrl")).data;
    expect(tc.contrast).toEqual(["mid - lo", "hi - lo"]);
    const est = tc.estimate as number[];
    expect(est[0]).toBeCloseTo(means[1]! - means[0]!, 12);
    expect(est[1]).toBeCloseTo(means[2]! - means[0]!, 12);
    const poly = emmSummary(contrast(e, "poly")).data.estimate as number[];
    expect(poly[0]).toBeCloseTo(means[2]! - means[0]!, 12);
  });
  it("without `levels` the order is unchanged (code points)", () => {
    expect(refGrid(lm("y ~ g + x", d)).grid.g).toEqual(["hi", "lo", "mid"]);
  });
  it("glm, lmer, glmer, clm, clmm and polr with `levels`", () => {
    const n = 48;
    const m: { y: number[]; c: number[]; r: string[]; g: string[]; s: string[]; x: number[] } = { y: [], c: [], r: [], g: [], s: [], x: [] };
    for (let i = 0; i < n; i++) {
      const g = ["lo", "mid", "hi"][i % 3]!;
      m.g.push(g);
      m.s.push(`s${i % 8}`);
      m.x.push((i * 13) % 17);
      m.y.push((i % 3) * 1.5 + (i % 8) * 0.3 + Math.sin(i) + 0.1 * m.x[i]!);
      m.c.push(Math.round(1 + (i % 3) + ((i * 7) % 4)));
      const sc = (i % 3) + ((i * 13) % 5) * 0.6;
      m.r.push(sc < 1 ? "1" : sc < 2.2 ? "2" : "3");
    }
    const fits = [
      glm("c ~ g + x", m, { family: "poisson", levels: LEVELS }),
      lmer("y ~ g + x + (1|s)", m, { levels: LEVELS }),
      glmer("c ~ g + (1|s)", m, { family: "poisson", levels: LEVELS }),
      clm("r ~ g + x", m, { levels: LEVELS }),
      clmm("r ~ g + (1|s)", m, { levels: LEVELS }),
      polr("r ~ g + x", m, { levels: LEVELS }),
    ];
    for (const f of fits) expect(refGrid(f).grid.g).toEqual(["lo", "mid", "hi"]);
    // (the true trend lo -> hi of lmer's y is about +3)
    expect((emmSummary(contrast(emmeans(fits[1]!, "g"), "poly")).data.estimate as number[])[0]).toBeGreaterThan(2.5);
  });
});

describe("E2, E3: a glmer offset as an array or a column name enters the grid as its mean, as glm's", () => {
  const rnd = (i: number): number => ((i * 7919) % 101) / 101;
  const d: { y: number[]; g: string[]; s: string[]; t: number[]; lt: number[] } = { y: [], g: [], s: [], t: [], lt: [] };
  for (let i = 0; i < 40; i++) {
    d.g.push(["a", "b"][i % 2]!);
    d.s.push(`s${i % 8}`);
    d.t.push(1 + 9 * rnd(i));
    d.y.push(Math.round(d.t[i]! * (i % 2 ? 2 : 1) * (0.5 + rnd(i + 3))));
  }
  d.lt = d.t.map(Math.log);
  const meanLt = d.lt.reduce((a, b) => a + b) / d.lt.length;
  const fb = glmer("y ~ g + offset(lt) + (1|s)", d, { family: "poisson" });
  const ref = emmSummary(emmeans(fb, "g")).data.emmean as number[];
  it("an array", () => {
    const fa = glmer("y ~ g + (1|s)", d, { family: "poisson", offset: d.lt });
    expect(refGrid(fa).offset[0]).toBeCloseTo(meanLt, 12);
    (emmSummary(emmeans(fa, "g")).data.emmean as number[]).forEach((v, i) => expect(v).toBeCloseTo(ref[i]!, 10));
  });
  it("a column name (it was an error: object 'lt' not found)", () => {
    const fc = glmer("y ~ g + (1|s)", d, { family: "poisson", offset: "lt" });
    expect(refGrid(fc).offset[0]).toBeCloseTo(meanLt, 12);
    (emmSummary(emmeans(fc, "g")).data.emmean as number[]).forEach((v, i) => expect(v).toBeCloseTo(ref[i]!, 10));
  });
});

describe("E4, E5, E11, E12: emtrends", () => {
  const d: { y: number[]; x: number[]; g: string[] } = { y: [], x: [], g: [] };
  for (let i = 0; i < 30; i++) {
    d.x.push(i / 3);
    d.g.push(i % 2 ? "a" : "b");
    d.y.push(Math.round(Math.exp((0.1 * i) / 3 + (i % 2) * 0.3) + (i % 3)));
  }
  const f = glm("y ~ g * x", d, { family: "poisson" });
  it("E4: regrid other than \"response\" gives the trends of the regridded values (an error from E4 to 1.47.0 W4, ignored before: the link-scale trend; R's values in fuzz1351-gaps-emm)", () => {
    const resp = emmSummary(emtrends(f, "~ g", { var: "x", regrid: "response" })).data["x.trend"] as number[];
    expect(resp).toHaveLength(2);
    // ("identity" is "response", as regrid's: D1540)
    expect(emmSummary(emtrends(f, "~ g", { var: "x", regrid: "identity" })).data["x.trend"]).toEqual(resp);
    const link = emmSummary(emtrends(f, "~ g", { var: "x" })).data["x.trend"] as number[];
    for (const rg of ["log", "sqrt"] as const) {
      const t = emmSummary(emtrends(f, "~ g", { var: "x", regrid: rg })).data["x.trend"] as number[];
      expect(t.every(Number.isFinite)).toBe(true);
      // (the log of the means is the poisson fit's link: the link-scale trends; the square root's, half the trend of
      // the means over the square root of the mean)
      if (rg === "log") t.forEach((v, i) => expect(v).toBeCloseTo(link[i]!, 6));
      else expect(t.every((v, i) => Math.sign(v) === Math.sign(resp[i]!))).toBe(true);
    }
    // (the logit of counts above 1: NaN, as R's)
    expect((emmSummary(emtrends(f, "~ g", { var: "x", regrid: "logit" })).data["x.trend"] as number[]).every(Number.isNaN)).toBe(true);
  });
  it("E5: regrid \"response\" with maxDegree 2 is an error (it gave NaN)", () => {
    expect(() => emtrends(f, "~ g", { var: "x", regrid: "response", maxDegree: 2 })).toThrow(/not supported with 'maxDegree'/);
  });
  it("E11: a constant (aliased) covariate is an error that says so (R's too: fuzz1351-emmeans-new #572); with deltaVar, NA trends", () => {
    const c = { y: [1, 2, 3, 4, 5, 6, 7, 8, 9, 12], g: ["a", "a", "b", "b", "c", "c", "a", "b", "c", "a"], x: new Array<number>(10).fill(3) };
    const f = lm("y ~ g + x", c);
    expect(() => emtrends(f, "g", { var: "x" })).toThrow(/'x' is constant in the fit's data: give a non-zero 'deltaVar'/);
    const s = emmSummary(emtrends(f, "g", { var: "x", deltaVar: 0.01 })).data["x.trend"] as number[];
    expect(s.every((v) => Number.isNaN(v))).toBe(true);
  });
  it("E12: counterfactuals is a clear error", () => {
    expect(() => emtrends(lm("y ~ g * x", d), "~ g", { var: "x", counterfactuals: "g" })).toThrow(/'counterfactuals' is not supported for trends/);
  });
});

describe("E6: an unknown adjust for intervals is the error of the tests", () => {
  const d: { y: number[]; A: string[]; B: string[] } = { y: [], A: [], B: [] };
  for (let i = 0; i < 36; i++) {
    d.A.push(`a${i % 3}`);
    d.B.push(`b${Math.floor(i / 3) % 3}`);
    d.y.push(Math.sin(i * 1.7) + (i % 3) * 0.8);
  }
  const p = pairs(emmeans(lm("y ~ A*B", d), "~ A | B"));
  it("Tukey, tukye", () => {
    for (const a of ["Tukey", "tukye"]) {
      expect(() => emmConfint(p, { adjust: a })).toThrow(new RegExp(`unknown adjustment '${a}'`));
      expect(() => emmSummary(p, { adjust: a, infer: [true, false] })).toThrow(/unknown adjustment/);
    }
    expect(emmConfint(p, { adjust: "tukey" }).data["lower.CL"]).toHaveLength(9);
    expect(emmConfint(p, { adjust: "holm" }).data["lower.CL"]).toHaveLength(9);
  });
});

describe("E7: emmeans on a grid rejects the grid's options", () => {
  const d = { y: [1, 2, 3, 4, 5, 6, 7, 8, 9, 12], g: ["a", "a", "b", "b", "c", "c", "a", "b", "c", "a"], h: ["u", "v", "u", "v", "u", "v", "u", "v", "u", "v"], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };
  const f = lm("y ~ g + h + x", d);
  const rg = refGrid(f);
  it("at, offset, regrid, df, type, covReduce, lmerDf", () => {
    for (const o of [{ at: { x: [100] } }, { offset: 50 }, { regrid: "log" as const }, { df: 2 }, { type: "response" as const }, { covReduce: "range" as const }, { lmerDf: "satterthwaite" as const }]) {
      expect(() => emmeans(rg, "g", o)).toThrow(/give (it|them) to refGrid/);
    }
  });
  it("by, weights and adjust stay accepted", () => {
    expect(emmSummary(emmeans(rg, "g", { by: "h", weights: "proportional" })).data.emmean).toHaveLength(6);
    expect(emmeans(rg, "g", { adjust: "none" }).adjust).toBe("none");
  });
});

describe("E8, E10: contrasts in time linear in their number", () => {
  it("pairwise of 400 levels", () => {
    const k = 400;
    const d: { y: number[]; g: string[] } = { y: [], g: [] };
    for (let i = 0; i < 2 * k; i++) {
      d.g.push(`L${String(i % k).padStart(4, "0")}`);
      d.y.push(Math.sin(i));
    }
    const e = emmeans(lm("y ~ g", d), "g");
    const t = Date.now();
    const c = contrast(e, "pairwise");
    noteTime(Date.now() - t, 20000);
    expect(c.linfct).toHaveLength((k * (k - 1)) / 2);
    // (the row of L0001 - L0002, the 400th: the means' rows subtracted, exactly)
    expect(c.linfct[k - 1]).toEqual(e.linfct[1]!.map((v, j) => 0 + v - e.linfct[2]![j]!));
  }, 200000);
  it("pairs by 320 groups", () => {
    const nB = 320;
    const d: { y: number[]; A: string[]; B: string[] } = { y: [], A: [], B: [] };
    for (let i = 0; i < nB * 10; i++) {
      d.A.push(`a${i % 5}`);
      d.B.push(`b${String(Math.floor(i / 5) % nB).padStart(3, "0")}`);
      d.y.push(Math.sin(i) + (i % 5));
    }
    const e = emmeans(lm("y ~ A + B", d), "~ A | B");
    const t = Date.now();
    const p = pairs(e);
    noteTime(Date.now() - t, 20000);
    expect(p.linfct).toHaveLength(10 * nB);
    expect(p.rowFam?.every((m) => m === 5)).toBe(true);
  }, 200000);
});

describe("E9: jointTests' \"(confounded)\" row", () => {
  const data = (nF: number): Record<string, (string | number)[]> => {
    const F = ["A", "B", "C", "D", "E", "G", "H"].slice(0, nF);
    const d: Record<string, (string | number)[]> = { y: [] };
    F.forEach((f) => (d[f] = []));
    for (let i = 0; i < 600; i++) {
      F.forEach((f, j) => d[f]!.push(f.toLowerCase() + (Math.floor((i * (j + 1) * 7) / (j + 3)) % 4)));
      d.y!.push(Math.sin(i));
    }
    return d;
  };
  it("4 factors keep it", () => {
    const jt = jointTests(lm("y ~ A + B + C + D", data(4) as never));
    expect(jt.data["model term"]).toContain("(confounded)");
  });
  it("7 factors (16384 means, some not estimable) finish, the row left out with a note", () => {
    const t = Date.now();
    const jt = jointTests(lm("y ~ A + B + C + D + E + G + H", data(7) as never));
    noteTime(Date.now() - t, 20000);
    expect(jt.data["model term"]).not.toContain("(confounded)");
    expect(jt.messages.some((m) => m.includes("(confounded)") && m.includes("showconf: false"))).toBe(true);
  }, 200000);
});

describe("E14: emtrends with regrid \"response\" and a transformed var (found while fixing E4/E5)", () => {
  it("var \"log(x)\" gives dμ/d log x = x dμ/dx (it gave dμ/dx, as var \"x\")", () => {
    const d: { y: number[]; x: number[] } = { y: [], x: [] };
    for (let i = 0; i < 30; i++) {
      d.x.push(1 + i / 3);
      d.y.push(Math.round(Math.exp(0.1 * (1 + i / 3)) + (i % 3)));
    }
    const f = glm("y ~ x", d, { family: "poisson" });
    const byX = emmSummary(emtrends(f, "~ 1", { var: "x", regrid: "response" })).data["x.trend"] as number[];
    const byLog = emmSummary(emtrends(f, "~ 1", { var: "log(x)", regrid: "response" })).data["log(x).trend"] as number[];
    const x0 = d.x.reduce((a, b) => a + b, 0) / d.x.length;
    expect(Math.abs(byLog[0]! / (byX[0]! * x0) - 1)).toBeLessThan(1e-3);
  });
});

describe("E13: the interaction note also for the factors averaged before (nuisance, a previous emmeans), as R", () => {
  // R 4.6.2 (experiments/debug144-s12e13-probe.txt): expand.grid(A, B, C, rep = 1:2), y rounded rnorm with seed 1
  const NOTE = "NOTE: Results may be misleading due to involvement in interactions";
  const n = 24;
  const A = Array.from({ length: n }, (_, i) => ["a1", "a2"][i % 2]!);
  const B = Array.from({ length: n }, (_, i) => ["b1", "b2", "b3"][Math.floor(i / 2) % 3]!);
  const C = Array.from({ length: n }, (_, i) => ["c1", "c2"][Math.floor(i / 6) % 2]!);
  const y = [-0.63, 0.18, -0.84, 1.6, 0.33, -0.82, 0.49, 0.74, 0.58, -0.31, 1.51, 0.39, -0.62, -2.21, 1.12, -0.04, -0.02, 0.94, 0.82, 0.59, 0.92, 0.78, 0.07, -1.99];
  const f = lm("y ~ A * B + C", { y, A, B, C });
  const notes = (e: { messages?: string[] }): number => (e.messages ?? []).filter((m) => m === NOTE).length;
  it("the means are R's (the data are the probe's)", () => {
    const m = emmSummary(emmeans(refGrid(f, { nuisance: ["B"] }), "A")).data.emmean as number[];
    expect(m[0]).toBeCloseTo(0.3108, 4);
    expect(m[1]).toBeCloseTo(-0.0125, 4);
  });
  it("R's note in each case of the probe, once", () => {
    expect(notes(emmeans(refGrid(f, { nuisance: ["B"] }), "A"))).toBe(1);
    expect(notes(emmeans(refGrid(f, { nuisance: ["C"] }), "A"))).toBe(1);
    expect(notes(emmeans(refGrid(f, { nuisance: ["B"] }), "C"))).toBe(0);
    expect(notes(emmeans(f, "A"))).toBe(1);
    expect(notes(emmeans(refGrid(f, { nuisance: ["B", "C"] }), "A"))).toBe(1);
    expect(notes(emmeans(emmeans(f, ["A", "B"]), "A"))).toBe(1);
    expect(notes(emmeans(emmeans(f, ["A", "C"]), "A"))).toBe(1);
  });
  it("with by: the note although R leaves it out (B is averaged over all the same; the user's decision)", () => {
    expect(notes(emmeans(refGrid(f, { nuisance: ["B"] }), "A", { by: "C" }))).toBe(1);
  });
});
