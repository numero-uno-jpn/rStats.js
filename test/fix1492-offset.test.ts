// offset() terms in formulas and the offset option, through every fit and the functions working on a fit (1.49.2,
// block A of briefs/debug/plan-1.49.2.ja.md). Expected values come from equivalent spellings of one model: the same
// fit written with the option, with the offset elsewhere in the formula, or, for least squares, the fit of y - offset.
import { describe, expect, it } from "vitest";
import { lm, predict, confint, type LmFormulaResult } from "../src/models/lm.js";
import { glm, glmPredict } from "../src/models/glm.js";
import { glmNb } from "../src/models/glmNb.js";
import { glmConfint } from "../src/models/glmConfint.js";
import { glmAnova } from "../src/models/glmAnova.js";
import { anova } from "../src/models/anovaSequential.js";
import { Anova } from "../src/models/carAnova.js";
import { step, stepAIC, add1, drop1 } from "../src/models/step.js";
import { proj, modelTables, dummyCoef } from "../src/models/aovTables.js";
import { aov } from "../src/htest/aov.js";
import { aovSummary } from "../src/models/anovaSequential.js";
import { lmCooksDistance } from "../src/models/lmInfluence.js";
import { simulateLm, simulateGlm } from "../src/models/simulateFit.js";
import { geeglm, geePredict, geeAnova, geeQIC } from "../src/models/gee.js";
import { polr, polrPredict, polrConfint, polrAnova } from "../src/models/polr.js";
import { clm, clmPredict } from "../src/models/clm.js";
import { clmm } from "../src/models/clmm.js";
import { lmer } from "../src/models/lmer.js";
import { glmer } from "../src/models/glmer.js";
import { lmerPredict } from "../src/models/mixedPredict.js";
import { lmerStep } from "../src/models/lmerStep.js";
import { coxph } from "../src/models/coxph.js";
import { survreg, survregPredict } from "../src/models/survreg.js";
import { survfit } from "../src/models/survival.js";
import { coxme, coxmePredict, coxmeAnova } from "../src/models/coxme.js";
import { glmnet, glmnetPredict } from "../src/models/glmnet.js";
import { rlm } from "../src/models/rlm.js";
import { rq } from "../src/models/rq.js";
import { tobit } from "../src/models/tobit.js";
import { betareg } from "../src/models/betareg.js";
import { multinom } from "../src/models/multinom.js";
import { manova } from "../src/multivariate/manova.js";
import { lda } from "../src/multivariate/lda.js";
import { ppr } from "../src/smoothing/ppr.js";
import { loess } from "../src/smoothing/loess.js";
import { rma } from "../src/models/metaAnalysis.js";
import { emmeans, emmSummary, contrast, emmTest, emtrends, jointTests } from "../src/models/emmeans.js";
import { refGrid } from "../src/models/emmGrid.js";
import { mediate } from "../src/causal/mediate.js";
import { format } from "../src/format/index.js";
import { setSeed } from "../src/random/rng.js";

const n = 40;
const x = Array.from({ length: n }, (_, i) => ((i * 7) % 13) / 3);
const z = Array.from({ length: n }, (_, i) => ((i * 5) % 11) / 4);
const o = Array.from({ length: n }, (_, i) => ((i * 3) % 7) / 5);
const q = Array.from({ length: n }, (_, i) => ((i * 2) % 9) / 10);
const y = x.map((v, i) => 1 + 0.5 * v + 0.2 * z[i]! + o[i]! + Math.sin(i * 2.3));
const count = x.map((v, i) => Math.max(0, Math.round(2 + v + 2 * Math.sin(i * 1.7) + o[i]!)));
const f = Array.from({ length: n }, (_, i) => ["a", "b", "c"][i % 3]!);
const g = Array.from({ length: n }, (_, i) => `g${i % 5}`);
const ord = y.map((v) => (v < 2.5 ? "lo" : v < 3.8 ? "mid" : "hi"));
const time = x.map((v, i) => 1 + ((i * 11) % 17) + v);
const status = x.map((_, i) => (i % 4 ? 1 : 0));
const o2 = o.map((v) => 2 * v);
const oq = o.map((v, i) => v + q[i]!);
const d = { y, x, z, o, o2, oq, q, count, f, g, ord, time, status, yo: y.map((v, i) => v - o[i]!) };
const levels = { ord: ["lo", "mid", "hi"] };

/** Every number and string of a value, rounded to 7 significant digits (to compare fits of one model) */
function values(v: unknown, out: (number | string)[] = []): (number | string)[] {
  if (typeof v === "number") out.push(Number.isFinite(v) ? Number(v.toPrecision(7)) : String(v));
  else if (typeof v === "string") out.push(v);
  else if (Array.isArray(v) || v instanceof Float64Array) for (const t of v) values(t, out);
  else if (v !== null && typeof v === "object") for (const t of Object.values(v)) values(t, out);
  return out;
}

/** Numbers equal within 1e-6 of their size */
function close(a: unknown, b: unknown, tol = 1e-6): void {
  const u = values(a), v = values(b);
  expect(u.length).toBe(v.length);
  u.forEach((s, i) => {
    const t = v[i]!;
    if (typeof s === "number" && typeof t === "number") expect(Math.abs(s - t)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(s), Math.abs(t)));
    else expect(s).toBe(t);
  });
}

type Fit = (rhs: string, option?: number[]) => unknown;
/** [name, coefficients of a fit with this right-hand side, whether there is an offset option] */
const fitters: [string, Fit, boolean][] = [
  ["lm", (r) => lm(`y ~ ${r}`, d).coefficients, false],
  ["aov", (r) => (aov(`y ~ ${r}`, d) as { coefficients: number[] }).coefficients, false],
  ["glm", (r, off) => glm(`count ~ ${r}`, d, { family: "poisson", ...(off && { offset: off }) }).coefficients, true],
  ["glmNb", (r, off) => glmNb(`count ~ ${r}`, d, off && { offset: off }).coefficients, true],
  ["geeglm", (r, off) => geeglm(`y ~ ${r}`, d, { id: "g", ...(off && { offset: off }) }).coefficients, true],
  ["polr", (r, off) => polr(`ord ~ ${r}`, d, { levels, ...(off && { offset: off }) }).coefficients, true],
  ["clm", (r) => clm(`ord ~ ${r}`, d, { levels }).beta, false],
  ["clmm", (r) => clmm(`ord ~ ${r} + (1|g)`, d, { levels }).beta, false],
  ["lmer", (r, off) => lmer(`y ~ ${r} + (1|g)`, d, off && { offset: off }).fixef, true],
  ["glmer", (r, off) => glmer(`count ~ ${r} + (1|g)`, d, { family: "poisson", ...(off && { offset: off }) }).fixef, true],
  ["coxph", (r) => coxph(`Surv(time, status) ~ ${r}`, d).coefficients, false],
  ["survreg", (r) => survreg(`Surv(time, status) ~ ${r}`, d).coefficients, false],
  ["coxme", (r) => coxme(`Surv(time, status) ~ ${r} + (1|g)`, d, { vfixed: [0.3] }).coefficients, false],
];

describe("spellings of one offset give one fit", () => {
  for (const [name, fit, option] of fitters) {
    describe(name, () => {
      it("first, last and parenthesised positions agree and the offset is used", () => {
        const a = fit("x + offset(o)");
        close(fit("offset(o) + x"), a);
        close(fit("x + (offset(o))"), a);
        expect(values(a)).not.toEqual(values(fit("x")));
      });
      it("offset(2*o), a column of 2o and two terms o + 1*o agree", () => {
        const a = fit("x + offset(o2)");
        close(fit("x + offset(2*o)"), a, 1e-5);
        close(fit("offset(o) + x + offset(1*o)"), a, 1e-5);
      });
      it("several terms add; a repeated term counts once (as R)", () => {
        close(fit("offset(q) + x + offset(o)"), fit("x + offset(oq)"), 1e-5);
        close(fit("x + offset(o) + offset(o)"), fit("x + offset(o)"));
      });
      if (option) it("the option equals the formula term", () => close(fit("x", o), fit("x + offset(o)"), 1e-5));
    });
  }
});

describe("identity link: a fit with offset(o) is the fit of y - o", () => {
  it("lm, aov, geeglm, lmer", () => {
    close(lm("y ~ x + z + offset(o)", d).coefficients, lm("yo ~ x + z", d).coefficients);
    close(geeglm("y ~ x + offset(o)", d, { id: "g" }).coefficients, geeglm("yo ~ x", d, { id: "g" }).coefficients);
    close(lmer("y ~ x + offset(o) + (1|g)", d).fixef, lmer("yo ~ x + (1|g)", d).fixef, 1e-5);
  });
});

describe("functions without offsets say so", () => {
  const cases: [string, () => unknown][] = [
    ["rlm", () => rlm("y ~ x + offset(o)", d)],
    ["rq", () => rq("y ~ x + offset(o)", d)],
    ["tobit", () => tobit("y ~ x + offset(o)", d)],
    ["betareg", () => betareg("q ~ x + offset(o)", { ...d, q: q.map((v) => v + 0.05) })],
    ["multinom", () => multinom("ord ~ x + offset(o)", d)],
    ["manova", () => manova("cbind(y, z) ~ x + offset(o)", d)],
    ["lda", () => lda("f ~ x + offset(o)", d)],
    ["ppr", () => ppr("y ~ x + z + offset(o)", d, { nterms: 1 })],
    ["loess", () => loess("y ~ x + offset(o)", d as never)],
    ["rma mods", () => rma(y, y.map(() => 0.1), { mods: "~ x + offset(o)", data: d })],
    ["mediate", () => mediate(lm("z ~ x + offset(o)", d), lm("y ~ x + z", d), d, { treat: "x", mediator: "z", sims: 10 })],
    ["mediate (option)", () => mediate(glm("z ~ x", d, { offset: o }), lm("y ~ x + z", d), d, { treat: "x", mediator: "z", sims: 10 })],
  ];
  for (const [name, run] of cases) it(name, () => expect(run).toThrow(/offset/));
  it("survfit leaves it out with R's warning", () => {
    expect(survfit("Surv(time, status) ~ f + offset(o)", d).warnings).toContain("Offset term ignored");
  });
});

describe("functions on lm fits with offset() agree with the fit of y - o", () => {
  const full = lm("y ~ x + z + offset(o)", d);
  const ref = lm("yo ~ x + z", d);
  const small = lm("y ~ x + offset(o)", d);
  const smallRef = lm("yo ~ x", d);
  const none = lm("y ~ offset(o)", d);
  const noneRef = lm("yo ~ 1", d);
  const table = (t: { term: string[]; df: number[]; deviance: number[]; aic: number[] }) => [t.term, t.df, t.deviance, t.aic];
  it("drop1 (models-lm M2)", () => close(table(drop1(full, d, { test: "F" })), table(drop1(ref, d, { test: "F" }))));
  it("add1 (M1)", () => {
    close(table(add1(small, d, { scope: "~ x + z" })), table(add1(smallRef, d, { scope: "~ x + z" })));
    close(table(add1(none, d, { scope: "~ x + z" })), table(add1(noneRef, d, { scope: "~ x + z" })));
  });
  it("step and stepAIC keep the offset (M1)", () => {
    for (const run of [step, stepAIC]) {
      const a = run(none, d, { scope: "~ x + z" }), b = run(noneRef, d, { scope: "~ x + z" });
      close(a.fit.coefficients, b.fit.coefficients);
      close(a.anova.aic, b.anova.aic);
      expect(a.fit.formula).toContain("offset(o)");
    }
  });
  it("Anova types II and III (M3)", () => {
    close(Anova(full).table, Anova(ref).table);
    close(Anova(full, { type: 3 }).table, Anova(ref, { type: 3 }).table);
  });
  it("anova", () => {
    close(anova(full).table, anova(ref).table);
    close(anova(small, full).table, anova(smallRef, ref).table);
  });
  it("confint, predict, influence, simulate", () => {
    close(confint(full), confint(ref));
    const nd = { x: [1, 2], z: [0, 1], o: [10, 20] };
    close(predict(full, nd).fit, predict(ref, nd).fit.map((v, i) => v + nd.o[i]!));
    close(lmCooksDistance(full), lmCooksDistance(ref));
    setSeed(1);
    const a = simulateLm(full, { nsim: 2 });
    setSeed(1);
    const b = simulateLm(ref, { nsim: 2 });
    close(a, b.map((s) => s.map((v, i) => v + o[i]!)));
  });
  it("aov tables", () => {
    const a = aov("y ~ f + offset(o)", d) as LmFormulaResult, b = aov("yo ~ f", d) as LmFormulaResult;
    close(aovSummary(a), aovSummary(b));
    close(proj(a), proj(b));

    for (const type of ["effects", "means"] as const) close(modelTables(a, d, { type }).tables, modelTables(b, d, { type }).tables);
    close(dummyCoef(a, d), dummyCoef(b, d));
  });
  it("aov with Error() takes the offset from the response (htest-2 F3)", () => {
    const a = aov("y ~ f + offset(o) + Error(g)", d), b = aov("yo ~ f + Error(g)", d);
    close(aovSummary(a as never).strata, aovSummary(b as never).strata);
    close(proj(a as never), proj(b as never));
  });
  it("step with a term that is a call new to the model (M7)", () => {
    const data = { ...d, lz: z.map((v) => Math.log(v + 1)) };
    const a = add1(lm("y ~ x", data), data, { scope: "~ x + log(z + 1)" });
    const b = add1(lm("y ~ x", data), data, { scope: "~ x + lz" });
    close(a.deviance, b.deviance);
    expect(step(lm("y ~ x", data), data, { scope: "~ x + I(z^2)" }).fit.formula).toContain("y ~");
  });
});

describe("modelTables of a fit with offset() (again/lm F11)", () => {
  it("gives the cell means of y - offset, as R", () => {
    const e = { y: [5.1, 4.8, 5.5, 6.2, 6.8, 6.1, 4.1, 3.9, 4.4], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"], o: [0, 0, 0, 10, 10, 10, 0, 0, 0] };
    const t = modelTables(aov("y ~ g + offset(o)", e) as LmFormulaResult, e, { type: "means" });
    close(t.tables.g!.values, [15.4 / 3, 19.1 / 3 - 10, 12.4 / 3]);
  });
});

describe("functions on glm fits: the option and the formula term agree", () => {
  const a = glm("count ~ x + z + offset(o)", d, { family: "poisson" });
  const b = glm("count ~ x + z", d, { family: "poisson", offset: "o" });
  it("drop1, add1, step, anova, confint, predict, simulate", () => {
    close(drop1(a, d, { test: "Chisq" }), drop1(b, d, { test: "Chisq" }));
    const sa = glm("count ~ offset(o)", d, { family: "poisson" }), sb = glm("count ~ 1", d, { family: "poisson", offset: "o" });
    close(add1(sa, d, { scope: "~ x + z" }), add1(sb, d, { scope: "~ x + z" }));
    const fa = step(sa, d, { scope: "~ x + z" }), fb = step(sb, d, { scope: "~ x + z" });
    close(fa.fit.coefficients, fb.fit.coefficients);
    expect(fa.fit.formula).toContain("offset(o)");
    close(glmAnova(a, { test: "Chisq" }).table, glmAnova(b, { test: "Chisq" }).table);
    close(glmConfint(a), glmConfint(b));
    const nd = { x: [1, 2], z: [0, 1], o: [1, 2] };
    close(glmPredict(a, { newdata: nd, type: "response" }), glmPredict(b, { newdata: nd, type: "response" }));
    setSeed(1);
    const s = simulateGlm(a).values;
    setSeed(1);
    close(s, simulateGlm(b).values);
  });
  it("glmNb step keeps the offset", () => {
    const s = step(glmNb("count ~ x + z + offset(o)", d), d);
    expect(s.fit.formula).toContain("offset(o)");
  });
});

describe("geeglm (models-glm G1)", () => {
  it("a general offset() is used", () => {
    const t = x.map((_, i) => 1 + ((i * 7) % 5));
    const data = { ...d, t, s: t.map(Math.sqrt) };
    close(geeglm("y ~ x + offset(sqrt(t))", data, { id: "g" }).coefficients, geeglm("y ~ x + offset(s)", data, { id: "g" }).coefficients);
    close(geeglm("y ~ x + offset(sqrt(t))", data, { id: "g" }).coefficients, glm("y ~ x + offset(sqrt(t))", data).coefficients);
  });
  it("predict, anova, QIC", () => {
    const a = geeglm("y ~ x + z + offset(o + q)", d, { id: "g" }), b = geeglm("y ~ x + z", d, { id: "g", offset: "oq" });
    const nd = { x: [1, 2], z: [0, 1], o: [1, 2], q: [0, 1], oq: [1, 3] };
    close(geePredict(a, { newdata: nd }), geePredict(b, { newdata: nd }));
    close(geeAnova(a).values, geeAnova(b).values);
    close(geeQIC(a).QIC, geeQIC(b).QIC);
  });
});

describe("polr (models-cat F1, F6)", () => {
  const a = polr("ord ~ offset(2*o) + x", d, { levels }), b = polr("ord ~ x", d, { levels, offset: o2 });
  it("agrees with clm", () => close(a.coefficients, clm("ord ~ x + offset(2*o)", d, { levels }).beta, 1e-4));
  it("predict, confint, anova", () => {
    const nd = { x: [1, 2], o: [0.1, 0.4] };
    close((polrPredict(a, { newdata: nd, type: "probs" }) as { values: number[][] }).values, clmPredict(clm("ord ~ x + offset(2*o)", d, { levels }), { newdata: nd, type: "prob" }).fit, 1e-4);
    close(polrPredict(a, { type: "probs" }), polrPredict(b, { type: "probs" }), 1e-5);
    close(polrConfint(a).values, polrConfint(b).values, 1e-4);
    const small = polr("ord ~ offset(2*o)", d, { levels });
    const u = polrAnova(small, a), v = polrAnova(polr("ord ~ 1", d, { levels, offset: o2 }), b);
    close([u.table["LR stat."], u.table["Resid. Dev"]], [v.table["LR stat."], v.table["Resid. Dev"]], 1e-4);
  });
  it("emmeans of a factor model with offset() (F6)", () => {
    const fit = polr("ord ~ f + offset(o)", d, { levels });
    const ref = clm("ord ~ f + offset(o)", d, { levels });
    close(emmSummary(emmeans(fit, "f")).data.emmean, emmSummary(emmeans(ref, "f")).data.emmean, 1e-4);
    const prob = (m: typeof fit | typeof ref) => emmSummary(emmeans(m as never, "f", { mode: "prob", by: "ord" } as never)).data.prob;
    close(prob(fit), prob(ref), 1e-3);
  });
});

describe("clm with a scale model holding only an offset (models-cat F10)", () => {
  it("divides the location offset by the scale", () => {
    const ls = x.map(() => 0.5);
    const data = { ...d, ls };
    const fit = clm("ord ~ f + offset(o)", data, { levels, scale: "~ offset(ls)" });
    const mean = o.reduce((t, v) => t + v, 0) / n;
    const got = emmSummary(emmeans(fit, "f", { mode: "linear.predictor", by: "cut" } as never)).data.emmean as number[];
    // eta = (theta_j - beta_f - mean(o)) / sigma, by hand from the coefficients
    const beta = [0, ...fit.beta && Object.values(fit.beta)];
    const want = Object.values(fit.alpha).flatMap((theta) => beta.map((v) => (theta - v - mean) * Math.exp(-0.5)));
    close(got, want);
  });
});

describe("emmeans", () => {
  it("counterfactuals with the offset option equal those with offset() (models-emm E2)", () => {
    const lt = x.map((_, i) => ((i * 7) % 10) / 4);
    const data = { ...d, lt };
    const a = glm("count ~ f + offset(lt)", data, { family: "poisson" }), b = glm("count ~ f", data, { family: "poisson", offset: lt });
    close(emmSummary(refGrid(a, { counterfactuals: "f" })).data, emmSummary(refGrid(b, { counterfactuals: "f" })).data);
    const c = glm("count ~ f", data, { family: "poisson", offset: "lt" });
    close(emmSummary(refGrid(a, { counterfactuals: "f" })).data, emmSummary(refGrid(c, { counterfactuals: "f" })).data);
  });
  it("grid means of the option and the formula term agree (lm, glm, lmer, glmer, coxph, polr)", () => {
    const pairs: [unknown, unknown][] = [
      [glm("count ~ f + offset(o)", d, { family: "poisson" }), glm("count ~ f", d, { family: "poisson", offset: o })],
      [lmer("y ~ f + offset(o) + (1|g)", d), lmer("y ~ f + (1|g)", d, { offset: o })],
      [glmer("count ~ f + offset(o) + (1|g)", d, { family: "poisson" }), glmer("count ~ f + (1|g)", d, { family: "poisson", offset: o })],
      [polr("ord ~ f + offset(o)", d, { levels }), polr("ord ~ f", d, { levels, offset: o })],
    ];
    for (const [a, b] of pairs) close(emmSummary(emmeans(a as never, "f")).data.emmean ?? emmSummary(emmeans(a as never, "f")).data, emmSummary(emmeans(b as never, "f")).data.emmean ?? emmSummary(emmeans(b as never, "f")).data, 1e-5);
    close(emmSummary(emmeans(lm("y ~ f + offset(o)", d), "f")).data.emmean, (emmSummary(emmeans(lm("yo ~ f", d), "f")).data.emmean as number[]).map((v) => v + o.reduce((t, u) => t + u, 0) / n));
  });
  it("joint test of del.eff contrasts with offsets (E5)", () => {
    const e = emmeans(lm("y ~ g + offset(o)", d), "g");
    const a = emmTest(contrast(e, "del.eff"), { joint: true }), b = emmTest(contrast(e, "pairwise"), { joint: true });
    close(a.data, b.data);
  });
  it("jointTests of a two-factor fit with offset()", () => {
    close(jointTests(lm("y ~ f * g + offset(o)", d)).data, jointTests(lm("yo ~ f * g", d)).data);
  });
  it("trends of a fit with offset()", () => {
    close(emmSummary(emtrends(lm("y ~ f * x + offset(o)", d), "f", { var: "x" })).data, emmSummary(emtrends(lm("yo ~ f * x", d), "f", { var: "x" })).data);
  });
  it("format of a grid shows the grid's offset (format F1)", () => {
    const fit = glm("count ~ f + offset(o)", d, { family: "poisson" });
    const grid = emmeans(fit, "f");
    const est = (emmSummary(grid).data.emmean as number[])[0]!;
    expect(format(grid)).toContain(est.toFixed(3));
  });
});

describe("lmerStep (models-mixed-2 F5)", () => {
  it("writes each offset once", () => {
    const r = lmerStep(lmer("y ~ x + z + f + offset(o) + (1|g)", d));
    expect(r.formula.match(/offset/g)).toHaveLength(1);
  });
});

describe("coxme (models-coxme-glmnet F1)", () => {
  it("uses the offset in the fit, the linear predictors and anova", () => {
    const a = coxme("Surv(time, status) ~ x + offset(o) + (1|g)", d, { vfixed: [1e-12] });
    const ph = coxph("Surv(time, status) ~ x + offset(o)", d);
    close(a.coefficients, ph.coefficients, 1e-5);
    close(a.loglik[0], ph.loglik[0], 1e-5);
    // the random effects are 0 at a variance of 1e-12: coxph's linear predictors, up to its centring
    const lp = coxmePredict(a), u = ph.linearPredictors;
    close(lp.map((v) => v - lp[0]!), u.map((v) => v - u[0]!), 1e-5);
    const rows = coxmeAnova(coxme("Surv(time, status) ~ x + z + offset(o) + (1|g)", d, { vfixed: [1e-12] })).rows;
    close(rows[1]!.loglik, coxph("Surv(time, status) ~ x + offset(o)", d).loglik[1], 1e-5);
  });
});

describe("glmnet (models-coxme-glmnet F5)", () => {
  it("predicting a fit with an offset needs the offset", () => {
    const X = x.map((v, i) => [v, z[i]!]);
    const fit = glmnet(X, count, { family: "poisson", offset: o, lambda: [0.05] });
    for (const type of ["link", "response"] as const) expect(() => glmnetPredict(fit, X.slice(0, 2), { type })).toThrow(/offset/);
    expect((glmnetPredict(fit, X.slice(0, 2), { offset: [0, 0] }) as number[][]).flat()).toHaveLength(2);
  });
});

describe("mediate with derived terms (causal C1, C3)", () => {
  const m = 40;
  const X = Array.from({ length: m }, (_, i) => i % 2);
  const W = Array.from({ length: m }, (_, i) => Math.sin(i * 1.3));
  const M = X.map((v, i) => 1 + 1.5 * v + 0.5 * W[i]! + Math.sin(i * 2.1));
  const Y = M.map((v, i) => 1 + 0.5 * X[i]! + 0.3 * v + 0.6 * v * v + W[i]! + Math.cos(i * 3.7));
  const data = { X, W, M, Y, M2: M.map((v) => v * v) };
  it("I(M^2) follows the changed mediator (R keeps it at the observed values: experiments/fix1492/A/04)", () => {
    setSeed(1);
    const r = mediate(lm("M ~ X + W", data), lm("Y ~ X + M + I(M^2) + W", data), data, { treat: "X", mediator: "M", sims: 2000 });
    // the mean over units of b_M (M1 - M0) + b_M2 (M1^2 - M0^2) at the fitted coefficients
    expect(r.d0.estimate).toBeGreaterThan(3);
    expect(r.d0.estimate).toBeLessThan(4.6);
  });
  it("I(X*M) equals X*M", () => {
    setSeed(2);
    const a = mediate(lm("M ~ X + W", data), lm("Y ~ X + M + W + I(X*M)", data), data, { treat: "X", mediator: "M", sims: 200 });
    setSeed(2);
    const b = mediate(lm("M ~ X + W", data), lm("Y ~ X*M + W", data), data, { treat: "X", mediator: "M", sims: 200 });
    close([a.d0.estimate, a.d1.estimate, a.z0.estimate], [b.d0.estimate, b.d1.estimate, b.z0.estimate]);
  });
  it("the bootstrap works with calls (C3)", () => {
    setSeed(3);
    const a = mediate(lm("M ~ X + exp(W)", data), lm("Y ~ X + M + exp(W)", data), data, { treat: "X", mediator: "M", boot: true, sims: 30 });
    setSeed(3);
    const data2 = { ...data, E: W.map(Math.exp) };
    const b = mediate(lm("M ~ X + E", data2), lm("Y ~ X + M + E", data2), data2, { treat: "X", mediator: "M", boot: true, sims: 30 });
    close(a.d0.sims, b.d0.sims);
  });
});
