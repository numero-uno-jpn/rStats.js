// Findings of the reviews across functions (experiments/review2/cross), 1.49.2 block H.
import { describe, expect, it } from "vitest";
import * as M from "../src/index.js";
import * as E from "../src/entries/emmeans.js";
import * as G from "../src/entries/regression.js";
import * as X from "../src/entries/mixed.js";
import * as P from "../src/entries/plot.js";
import * as T from "../src/entries/tests.js";
import * as F from "../src/entries/format.js";
import * as C from "../src/entries/causal.js";
import * as N from "../src/entries/numerics.js";

const R = { ...M, ...G, ...X, ...E, ...P, ...T, ...F, ...C, ...N };

const n = 24;
const idx = Array.from({ length: n }, (_, i) => i);
const d = {
  x: idx.map((i) => Math.sin(i * 1.7) * 3 + i / 10),
  g: idx.map((i) => "abc"[i % 3]!),
  z: idx.map((i) => Math.cos(i * 2.3)),
  w: idx.map((i) => 1 + (i % 4) / 2),
  y: idx.map((i) => 2 + Math.sin(i * 1.7) * 3 + i / 10 + (i % 3) + Math.sin(i * 5.1)),
};
const newd = { x: [1, 2], g: ["a", "c"], z: [0, 1] };

describe("R2-1: an aov fit is accepted where the lm fit of the same call is", () => {
  for (const [label, options] of [["plain", {}], ["weights", { weights: "w" }], ["contr.sum", { contrasts: { g: "contr.sum" as const } }]] as const) {
    const fits = () => [R.lm("y ~ x + g + z", d, options), R.aov("y ~ x + g + z", d, options) as M.LmFormulaResult] as const;
    it(`predict, emmeans, emtrends, jointTests, drop1, step, dummyCoef (${label})`, () => {
      const [l, a] = fits();
      expect(R.predict(a, newd)).toEqual(R.predict(l, newd));
      expect(R.emmSummary(R.emmeans(a, "~g")).data).toEqual(R.emmSummary(R.emmeans(l, "~g")).data);
      expect(R.emmSummary(R.emtrends(a, "~g", { var: "x" })).data).toEqual(R.emmSummary(R.emtrends(l, "~g", { var: "x" })).data);
      expect(R.jointTests(a).data).toEqual(R.jointTests(l).data);
      expect(R.drop1(a, d)).toEqual(R.drop1(l, d));
      expect(R.step(a, d).visits).toEqual(R.step(l, d).visits);
      expect(R.dummyCoef(a, d)).toEqual(R.dummyCoef(l, d));
    });
  }
  it("aov(x, g): the means of the groups", () => {
    const x = [1, 2, 3, 5, 6, 10];
    const fit = R.aov(x, ["a", "a", "a", "b", "b", "c"]);
    const em = R.emmSummary(R.emmeans(fit, "~g")).data as Record<string, number[]>;
    [2, 5.5, 10].forEach((v, i) => expect(em.emmean![i]).toBeCloseTo(v, 12));
  });
});

describe("R2-2: predictions of survival fits do not depend on the contrasts", () => {
  const data = {
    t: idx.map((i) => 1 + ((i * 7) % 23) + i / 10),
    st: idx.map((i) => (i % 5 === 0 ? 0 : 1)),
    x: d.x, g: d.g, cl: idx.map((i) => "pqrs"[i % 4]!),
  };
  const nd = { x: [0, 1], g: ["a", "c"] };
  const close = (a: unknown, b: unknown) => {
    if (typeof a === "number") expect(b).toBeCloseTo(a, 6);
    else if (a !== null && typeof a === "object") {
      for (const k of Object.keys(a)) close((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]);
    } else expect(b).toEqual(a);
  };
  const run = (contrasts?: M.ContrastName | "contr.poly") => {
    const o = contrasts === undefined ? {} : { contrasts: { g: contrasts as M.ContrastName } };
    const c = R.coxph("Surv(t, st) ~ x + g", data, o);
    const s = R.survreg("Surv(t, st) ~ x + g", data, o);
    const me = R.coxme("Surv(t, st) ~ x + g + (1 | cl)", data, o);
    const means = (f: object) => R.emmSummary(R.emmeans(f, "~g")).data;
    return {
      surv: R.survfitCoxph(c, { newdata: nd }).surv,
      sr: R.survregPredict(s, { newdata: nd }),
      // coxph's means have no intercept: their level is that of the coding's reference (as R's emmeans), so differences
      em: (means(c).emmean as number[]).map((v, _, a) => v - a[0]!),
      emme: means(me),
      joint: [R.jointTests(c).data, R.jointTests(me).data],
    };
  };
  const base = run();
  for (const k of ["contr.sum", "contr.helmert", "contr.poly"] as const) {
    it(k, () => close(base, run(k)));
  }
});

describe("R2-6 and K5: fits a function does not take are refused by name", () => {
  const data = { t: idx.map((i) => 1 + ((i * 7) % 23) + i / 10), st: idx.map((i) => (i % 5 === 0 ? 0 : 1)), x: d.x, z: d.z, g: d.g };
  const cox = () => R.coxph("Surv(t, st) ~ x + g", data);
  it("drop1, step, stepAIC, add1, extractAIC on coxph", () => {
    for (const name of ["drop1", "step", "stepAIC", "add1"] as const) {
      expect(() => (R[name] as (...a: unknown[]) => unknown)(cox(), data, name === "add1" ? { scope: "~ x + g + z" } : {})).toThrow(new RegExp(`^${name} needs a fit of lm or glm with a formula, not a coxph fit`));
    }
    expect(() => R.extractAIC(cox() as never)).toThrow("extractAIC needs a fit of lm or glm, not a coxph fit");
    expect(() => R.extractAIC(R.lmer("t ~ x + (1 | g)", data) as never)).toThrow("not an lmer fit");
  });
  it("predict on coxph fits of both forms, survreg", () => {
    const arr = R.coxph(data.t, data.st, data.x.map((v, i) => [v, data.z[i]!]));
    for (const fit of [arr, cox()]) expect(() => R.predict(fit as never, [[1, 2]])).toThrow("predict needs a fit of lm or aov, not a coxph fit (use survfitCoxph)");
    expect(() => R.predict(R.survreg("Surv(t, st) ~ x", data) as never, { x: [1] })).toThrow("(use survregPredict)");
    expect(() => R.predictionBandData(R.glm("st ~ x", data, { family: "binomial" }) as never, { x: [1] } as never)).toThrow("not a glm fit");
  });
});

describe("K6: survfit's error for cluster()", () => {
  it("does not name survfit as taking it", () => {
    const data = { t: [1, 2, 3, 4], st: [1, 0, 1, 1], g: ["a", "a", "b", "b"] };
    expect(() => R.survfit("Surv(t, st) ~ g + cluster(g)", data)).toThrow("survfit does not take a cluster() term (coxph and survreg do)");
  });
});

describe("R2-4 and K2: a declared level without rows", () => {
  const data = { x: d.x, g: d.g, y: d.y, id: idx.map((i) => i >> 2), b: idx.map((i) => (Math.sin(i * 1.7) + Math.sin(i * 3.9) > 0 ? "yes" : "no")) };
  const levels = { g: ["a", "b", "c", "zz"] };
  const nd = { x: [1, 2, 3], g: ["a", "b", "c"] };
  it("rq: as without the level", () => {
    const a = R.rq("y ~ x + g", data);
    const e = R.rq("y ~ x + g", data, { levels });
    expect(e.coefficients).toEqual(a.coefficients);
    expect(R.rqPredict(e, nd)).toEqual(R.rqPredict(a, nd));
    expect(() => R.rqPredict(e, { x: [1], g: ["zz"] })).toThrow("new level zz");
  });
  it("geeglm: as without the level", () => {
    const a = R.geeglm("y ~ x + g", data, { id: "id" });
    const e = R.geeglm("y ~ x + g", data, { id: "id", levels });
    expect(e.coefficients).toEqual(a.coefficients);
    expect(R.geePredict(e, { newdata: nd })).toEqual(R.geePredict(a, { newdata: nd }));
    expect(() => R.geePredict(e, { newdata: { x: [1], g: ["zz"] } })).toThrow("new level zz");
  });
  it("geeglm: the levels of the response are kept", () => {
    const e = R.geeglm("b ~ x + g", data, { id: "id", family: "binomial", levels: { ...levels, b: ["no", "yes"] } });
    const a = R.geeglm("b ~ x + g", { ...data, b: data.b.map((v) => (v === "yes" ? 1 : 0)) }, { id: "id", family: "binomial" });
    expect(e.coefficients).toEqual(a.coefficients);
  });
});

describe("R2-5: newmods in a wrong form", () => {
  const yi = [0.1, 0.4, 0.3, 0.8, 0.5, 0.9], vi = [0.04, 0.05, 0.03, 0.06, 0.04, 0.05], x = [1, 2, 3, 4, 5, 6];
  const f = () => R.rma(yi, vi, { mods: "~ x", data: { x } });
  it("predictRma and predictRmaMv refuse it", () => {
    for (const newmods of [{ x: [1, 2] }, 2, [], ["1"]]) {
      expect(() => R.predictRma(f(), { newmods: newmods as never })).toThrow("predictRma: 'newmods' must be");
    }
    const mv = R.rmaMv(yi, vi, { data: { x, id: x }, mods: "~ x", random: "~ 1 | id" });
    expect(() => R.predictRmaMv(mv, { newmods: { x: [1] } as never })).toThrow("predictRmaMv: 'newmods' must be");
    expect((R.predictRma(f(), { newmods: [1, 2] }).pred as number[]).length).toBe(2);
    expect((R.predictRma(f(), { newmods: [[1], [2], [3]] }).pred as number[]).length).toBe(3);
  });
});

describe("R2-7: format of multinom and survfitCoxph results", () => {
  const data = { x: d.x, g: d.g, o: idx.map((i) => ["lo", "mid", "hi"][Math.floor(((i * 11) % 17) / 6)]!), t: [1, 2, 3, 4], st: [1, 0, 0, 0] };
  it("names the classes and terms", () => {
    const fit = R.multinom("o ~ x + g", { x: data.x, g: data.g, o: data.o });
    for (const r of [fit, R.multinomSummary(fit), R.multinomConfint(fit)]) {
      const s = R.format(r as never);
      expect(s).toMatch(/\(Intercept\) +x +gb +gc/);
      expect(s).toMatch(/\nmid /);
      expect(s).not.toContain("[,1]  [,2]  [,3]  [,4]");
    }
  });
  it("shows the medians of the curves with their names, NA where not reached", () => {
    const cox = R.coxph("Surv(t, st) ~ x", { t: [1, 2, 3, 4, 5, 6], st: [1, 0, 0, 0, 0, 0], x: [1, 0, 1, 0, 1, 0] });
    const s = R.format(R.survfitCoxph(cox) as never);
    expect(s).toMatch(/median +lower +upper\n1 +NA +NA +NA/);
    expect(s).not.toContain("NaN  NaN");
  });
});

describe("R2-3: the study intervals of the plot data are at the fit's level", () => {
  const e1 = [5, 8, 12, 7], n1 = [40, 50, 60, 45], e2 = [9, 12, 15, 11];
  const half = (fit: unknown, o = {}) => {
    const s = R.forestPlotData(fit as never, o).layers.studies[0]!;
    return (s.upper - s.lower) / 2 / s.se;
  };
  const z90 = 1.6448536269514722, z95 = 1.959963984540054, z99 = 2.5758293035489004;
  it("meta and metafor fits", () => {
    const g = R.metagen([0.2, 0.5, -0.1], [0.1, 0.2, 0.15], { level: 0.9 });
    for (const fit of [g, R.metabin(e1, n1, e2, n1, { level: 0.9 }), R.metaprop(e1, n1, { level: 0.9 }), R.metapropGlmm(e1, n1, { level: 0.9 }), R.trimfill(g).meta]) {
      expect(half(fit)).toBeCloseTo(z90, 12);
    }
    expect(half(g, { level: 0.99 })).toBeCloseTo(z99, 12);
    expect(half(R.metagen([0.2, 0.5, -0.1], [0.1, 0.2, 0.15]))).toBeCloseTo(z95, 12);
    expect(half(R.rma([0.2, 0.5, -0.1], [0.01, 0.04, 0.02], { level: 99 }))).toBeCloseTo(z99, 12);
    expect(half(R.rmaMv([0.2, 0.5, -0.1], [0.01, 0.04, 0.02], { level: 90 }))).toBeCloseTo(z90, 12);
    expect(half(R.rmaMh({ ai: e1, n1i: n1, ci: e2, n2i: n1, level: 90 }))).toBeCloseTo(z90, 12);
  });
  it("funnelPlotData's region", () => {
    const fit = R.metagen([0.2, 0.5, -0.1], [0.1, 0.2, 0.15], { level: 0.9 });
    expect(R.funnelPlotData(fit)).toEqual(R.funnelPlotData(fit, { level: 0.9 }));
    expect(R.funnelPlotData(fit)).not.toEqual(R.funnelPlotData(fit, { level: 0.95 }));
  });
});

describe("K4: moderatedMediation's default values with rows of weight 0", () => {
  it("are those of the data without the rows", () => {
    const m = 20;
    const I = Array.from({ length: m }, (_, i) => i);
    const data = {
      X: I.map((i) => (i % 2)), W: I.map((i) => (i < 16 ? 1 + ((i * 7) % 11) / 3 : 40)), w: I.map((i) => (i < 16 ? 1 : 0)),
      M: I.map((i) => (i % 2) + Math.sin(i * 1.3)), Y: I.map((i) => (i % 2) + Math.cos(i * 2.1) + Math.sin(i * 0.7)),
    };
    const sub = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.slice(0, 16)])) as typeof data;
    const run = (dd: typeof data) => R.moderatedMediation(
      R.lm("M ~ X * W", dd, { weights: "w" }), R.lm("Y ~ X * W + M * W", dd, { weights: "w" }), dd,
      { treat: "X", mediator: "M", moderator: "W", nmc: 50 });
    const a = run(data), b = run(sub);
    expect([a.wLow, a.wHigh]).toEqual([b.wLow, b.wHigh]);
  });
});

describe("R4-1, R4-2: the reasons of dataUsage", () => {
  it("aovEz names only the missing response", () => {
    const id = idx.slice(0, 15).map((i) => Math.floor(i / 3));
    const data = { id, w: idx.slice(0, 15).map((i) => "abc"[i % 3]!), y: idx.slice(0, 15).map((i) => (i === 4 ? NaN : i + Math.sin(i))) };
    const u = R.aovEz(data, { id: "id", dv: "y", within: ["w"] }).dataUsage!;
    expect(u.dropped).toEqual([
      { reason: "emptyGroup", variable: "id", count: 2, rows: [3, 5] },
      { reason: "missing", variable: "y", count: 1, rows: [4] },
    ]);
    expect(u.parts!.subject).toMatchObject({ dropped: [{ reason: "missing", variable: "y", count: 1, rows: [1] }] });
  });
  it("metabin: a study without events in either group", () => {
    const fit = R.metabin([0, 3, 5, NaN], [40, 40, 40, 40], [0, 6, 9, 12], [40, 40, 40, 40]);
    expect(fit.dataUsage!.dropped).toEqual([
      { reason: "missing", variable: "e1", count: 1, rows: [3] },
      { reason: "noEvents", count: 1, rows: [0] },
    ].sort((a, b) => (a.rows[0]! - b.rows[0]!)));
    expect(R.format(fit)).toContain("1 study left out with no events, or only events, in both groups");
  });
});

describe("R4-3, R4-4: fits of another kind are refused by name", () => {
  const e1 = [5, 8, 12, 7, 9], n = [40, 50, 60, 45, 50], e2 = [9, 12, 15, 11, 10], yi = [0.2, 0.5, -0.1, 0.3, 0.6], vi = [0.01, 0.04, 0.02, 0.01, 0.03];
  const t = { ai: e1, n1i: n, ci: e2, n2i: n };
  it("the functions of rma on mh, peto, glmm and mv fits", () => {
    const fits = [["rma.mh", R.rmaMh(t)], ["rma.peto", R.rmaPeto(t)], ["rma.glmm", R.rmaGlmm({ ...t, measure: "OR" })], ["rma.mv", R.rmaMv(yi, vi)]] as const;
    for (const [kind, fit] of fits) {
      for (const name of ["funnelPlotData", "predictRma", "confintRma", "regtest", "trimfill", "metainf"] as const) {
        expect(() => (R[name] as (f: unknown) => unknown)(fit)).toThrow(new RegExp(`^${name} needs a fit of .*, not an ${kind} fit`));
      }
      if (kind !== "rma.mv") expect(() => R.robustRma(fit as never, [1, 2, 3, 4, 5])).toThrow(`not an ${kind} fit`);
    }
  });
  it("simSlopes and johnsonNeyman on a glmer fit", () => {
    const data = { x: d.x, z: d.z, g: d.g, b: idx.map((i) => (Math.sin(i * 1.7) + Math.sin(i * 3.9) > 0 ? 1 : 0)) };
    const fit = R.glmer("b ~ x * z + (1 | g)", data, { family: "binomial" });
    for (const name of ["simSlopes", "johnsonNeyman"] as const) {
      expect(() => R[name](fit as never, data, { pred: "x", modx: "z" })).toThrow(`${name}: the model must be a formula fit of lm or glm, not a glmer fit`);
    }
  });
});

describe("R4-5, R4-6", () => {
  it("format(mle) names the parameters", () => {
    const y = [26, 17, 13, 12, 20, 5, 9, 8];
    const fit = R.mle((p) => y.reduce((s, v) => s + (v - p.mu!) ** 2 / (2 * p.sd! ** 2) + Math.log(p.sd!), 0), { start: { mu: 10, sd: 5 } });
    const s = R.format(fit);
    expect(s).toMatch(/covariance matrix\n +mu +sd\nmu /);
    expect(s).not.toContain("[,1]");
  });
  it("forestPlotData takes the fit's study labels", () => {
    const fit = R.metagen([0.2, 0.5, -0.1], [0.1, 0.2, 0.15], { studlab: ["A", "B", "C"] });
    expect(R.forestPlotData(fit).layers.studies.map((s) => s.label)).toEqual(["A", "B", "C"]);
    expect(R.forestPlotData(fit, { labels: ["x", "y", "z"] }).layers.studies.map((s) => s.label)).toEqual(["x", "y", "z"]);
  });
});

describe("R4-4: the mediation functions on a mixed model", () => {
  it("name the kind of fit", () => {
    const data = { X: idx.map((i) => i % 2), Z: d.z, g: d.g, M: idx.map((i) => (i % 2) + Math.sin(i)), Y: d.y };
    const mm = R.lm("M ~ X * Z", data), y = R.lmer("Y ~ X * Z + M * Z + (1 | g)", data) as never;
    const o = { treat: "X", mediator: "M" };
    const msg = "the outcome model must be a formula fit of lm or glm, not an lmer fit";
    expect(() => R.sobelTest(mm, y, o)).toThrow(msg);
    expect(() => R.mediationMonteCarlo(mm, y, o)).toThrow(msg);
    expect(() => R.moderatedMediation(mm, y, data, { ...o, moderator: "Z" })).toThrow(msg);
    expect(() => R.mediate(mm, y, data, o)).toThrow(msg);
  });
});

const L = { ...M, ...G };
describe("predict refuses what it cannot predict", () => {
  const d = { x: [1, 2, 3, 4, 5, 6, 7, 8], b: [0, 0, 1, 0, 1, 0, 1, 1], n: [1, 3, 2, 8, 4, 9, 20, 11] };
  it("a glm or glmNb fit, whose standard errors would be NaN: glmPredict named", () => {
    for (const f of [L.glm("b ~ x", d, { family: "binomial" }), L.glmNb("n ~ x", d)]) {
      expect(() => L.predict(f as never, { x: [2.5] })).toThrow("predict needs a fit of lm or aov, not a glm fit (use glmPredict)");
    }
  });
  it("no newdata", () => expect(() => L.predict(L.lm("n ~ x", d), undefined as never)).toThrow("predict needs newdata"));
});
