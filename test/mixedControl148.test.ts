// lmer's and glmer's control, lmer's start, glmer's mustart and etastart (1.48.0 B3; src/models/mixedControl.ts)
// against lme4 2.0.6's outputs (experiments/w148/b3/09-control-checks.R, 10-control-checks2.R: R's values printed to
// 10 significant digits; lme4's optimiser stops 1e-6 to 1e-4 from the optimum, D0542, so estimates at relative 1e-4).
import { describe, expect, it } from "vitest";
import { lmer } from "../src/models/lmer.js";
import { glmer } from "../src/models/glmer.js";

const d = {
  y: [9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2],
  y2: [9.8, 10.4, 10.1, 9.3, 9.9, 10.0, 10.1, 9.6, 10.4, 10.0, 9.6, 10.2],
  x: [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3],
  x2: [2, 4, 6, 2, 4, 6, 2, 4, 6, 2, 4, 6],
  big: [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8].map((v) => v * 1e5),
  g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"],
  one: new Array<string>(12).fill("a"),
  id: Array.from({ length: 12 }, (_, i) => String(i + 1)),
  k: [0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1],
};
const near = (got: readonly number[], want: readonly number[], tol = 1e-4): void => {
  const top = Math.max(...want.map(Math.abs));
  expect(got).toHaveLength(want.length);
  got.forEach((g, i) => expect(Math.abs(g - want[i]!)).toBeLessThanOrEqual(tol * top));
};
const SCALE = "Some predictor variables are on very different scales: consider rescaling. \nYou may also use (g)lmerControl(autoscale = TRUE) to improve numerical stability.";
const SINGULAR = "boundary (singular) fit: see help('isSingular')";

describe("lmer control: the checks", () => {
  it("check.nlev.gtr.1: one level, with a warning or without", () => {
    // (the REML criterion does not depend on θ: the random intercept of the one level is the fixed intercept. lme4
    // ends at θ 0 with the singular message, rStats.js at its start 1: the same β and σ, D1572)
    const w = lmer("y ~ x + (1 | one)", d, { control: { "check.nlev.gtr.1": "warning" } });
    const w0 = lmer("y ~ x + (1 | one)", d, { control: { "check.nlev.gtr.1": "warning" }, start: [1e-3] });
    expect(w0.REMLcrit).toBeCloseTo(w.REMLcrit, 10);
    near(w.fixef, [10.49166667, -0.0625]);
    near([w.sigma], [1.783126935]);
    expect(w.warnings).toEqual(["grouping factors must have > 1 sampled level"]);
    // under ML the criterion increases with θ: θ 0, as lme4's
    expect(lmer("y ~ x + (1 | one)", d, { REML: false, control: { "check.nlev.gtr.1": "ignore" } }).theta).toEqual([0]);
    expect(lmer("y ~ x + (1 | one)", d, { control: { "check.nlev.gtr.1": "ignore" } }).warnings).toEqual([]);
    expect(() => lmer("y ~ x + (1 | one)", d)).toThrow("grouping factors must have > 1 sampled level");
    expect(() => lmer("y ~ x + (1 | one)", d, { control: { "check.nlev.gtr.1": "message" as never } })).toThrow("unknown check level for 'check.nlev.gtr.1'");
  });
  it("check.nobs.vs.nlev and check.nobs.vs.nRE: one row per level (θ not identified: σ²(1 + θ²) is)", () => {
    const w = lmer("y ~ x + (1 | id)", d, { control: { "check.nobs.vs.nlev": "warning", "check.nobs.vs.nRE": "ignore" } });
    expect(w.warnings).toEqual(["number of levels of each grouping factor must be < number of observations (problems: id)"]);
    near(w.fixef, [10.49166667, -0.0625]);
    near([w.sigma ** 2 * (1 + w.theta[0]! ** 2)], [0.6622367185 ** 2 * (1 + 2.5 ** 2)]);
    // ("message": lme4 gives none)
    expect(lmer("y ~ x + (1 | id)", d, { control: { "check.nobs.vs.nlev": "message", "check.nobs.vs.nRE": "ignore" } }).warnings).toEqual([]);
    const r = lmer("y ~ x + (1 | id)", d, { control: { "check.nobs.vs.nlev": "ignore", "check.nobs.vs.nRE": "warning" } });
    expect(r.warnings).toEqual([
      "number of observations (=12) <= number of random effects (=12) for term (1 | id); the random-effects parameters and the residual variance (or scale parameter) are probably unidentifiable",
    ]);
    expect(() => lmer("y ~ x + (1 | id)", d, { control: { "check.nobs.vs.nRE": "ignore" } })).toThrow("number of levels of each grouping factor must be < number of observations (problems: id)");
  });
  it("check.nlev.gtreq.5 and check.nobs.vs.rankZ", () => {
    const text = "grouping factors with < 5 sampled levels may give unreliable estimates";
    expect(lmer("y ~ x + (1 | g)", d, { control: { "check.nlev.gtreq.5": "warning" } }).warnings).toEqual([text]);
    expect(() => lmer("y ~ x + (1 | g)", d, { control: { "check.nlev.gtreq.5": "stop" } })).toThrow(text);
    const rank = "number of observations (=12) <= rank(Z) (=12); the random-effects parameters and the residual variance (or scale parameter) are probably unidentifiable";
    const ids = { "check.nobs.vs.nlev": "ignore", "check.nobs.vs.nRE": "ignore" } as const;
    for (const a of ["warning", "warningSmall"] as const) expect(lmer("y ~ x + (1 | id)", d, { control: { ...ids, "check.nobs.vs.rankZ": a } }).warnings).toEqual([rank]);
    for (const a of ["stop", "stopSmall"] as const) expect(() => lmer("y ~ x + (1 | id)", d, { control: { ...ids, "check.nobs.vs.rankZ": a } })).toThrow(rank);
    // (x | g): rank(Z) 8 < 12, nothing
    expect(lmer("y ~ x + (x | g)", d, { control: { "check.nobs.vs.rankZ": "stop" } }).warnings).toEqual([]);
  });
  it("check.rankX", () => {
    const text = "fixed-effect model matrix is rank deficient so dropping 1 column / coefficient";
    const m = lmer("y ~ x + x2 + (1 | g)", d);
    expect(m.messages).toEqual([text]);
    near(m.fixef, [10.49166667, -0.0625]);
    const s = lmer("y ~ x + x2 + (1 | g)", d, { control: { "check.rankX": "silent.drop.cols" } });
    expect([s.messages, s.warnings]).toEqual([[], []]);
    expect(lmer("y ~ x + x2 + (1 | g)", d, { control: { "check.rankX": "warn+drop.cols" } }).warnings).toEqual([text]);
    expect(() => lmer("y ~ x + x2 + (1 | g)", d, { control: { "check.rankX": "stop.deficient" } })).toThrow(
      "the fixed-effects model matrix is column rank deficient (rank(X) = 2 < 3 = p);\nthe fixed effects will be jointly unidentifiable",
    );
    expect(() => lmer("y ~ x + x2 + (1 | g)", d, { control: { "check.rankX": "ignore" } })).toThrow();
  });
  it("check.scaleX: the same fit, the warning or error of the level", () => {
    const want = { theta: [4.126349965], fixef: [10.50510898, 0.2802789053, -1.613077201e-6], sigma: 0.4571570292 };
    const byLevel: Record<string, string[]> = {
      warning: [SCALE], "silent.rescale": [], "message+rescale": [], ignore: [],
      "warn+rescale": ["Some predictor variables are on very different scales: auto-rescaled (results NOT adjusted)"],
    };
    for (const [a, warnings] of Object.entries(byLevel)) {
      const f = lmer("y ~ x + big + (1 | g)", d, { control: { "check.scaleX": a as "warning" } });
      expect(f.warnings).toEqual(warnings);
      near(f.theta, want.theta);
      near(f.fixef.slice(0, 2), want.fixef.slice(0, 2));
      expect(Math.abs(f.fixef[2]! - want.fixef[2]!)).toBeLessThanOrEqual(1e-4 * Math.abs(want.fixef[2]!));
      near([f.sigma], [want.sigma]);
    }
    expect(() => lmer("y ~ x + big + (1 | g)", d, { control: { "check.scaleX": "stop" } })).toThrow(SCALE);
  });
  it("check.conv.singular: the message's action and tolerance", () => {
    const f = lmer("y2 ~ x + (1 | g)", d);
    expect(f.theta).toEqual([0]);
    near(f.fixef, [9.575, 0.1875]);
    near([f.sigma], [0.3047539992]);
    expect(f.messages).toEqual([SINGULAR]);
    const w = lmer("y2 ~ x + (1 | g)", d, { control: { "check.conv.singular": "warning" } });
    expect([w.messages, w.warnings]).toEqual([[], [SINGULAR]]);
    const i = lmer("y2 ~ x + (1 | g)", d, { control: { "check.conv.singular": "ignore" } });
    expect([i.messages, i.warnings, i.singular]).toEqual([[], [], true]);
    expect(() => lmer("y2 ~ x + (1 | g)", d, { control: { "check.conv.singular": "stop" } })).toThrow(SINGULAR);
    const t = lmer("y ~ x + (1 | g)", d, { control: { "check.conv.singular": { action: "message", tol: 10 } } });
    expect([t.messages, t.singular]).toEqual([[SINGULAR], false]);
  });
  it("lme4's optimiser options are accepted and change nothing; other values are errors", () => {
    const base = lmer("y ~ x + (1 | g)", d);
    for (const optimizer of ["bobyqa", "Nelder_Mead", "nloptwrap", "nlminbwrap"]) {
      const f = lmer("y ~ x + (1 | g)", d, { control: { optimizer, restart_edge: false, "boundary.tol": 0, "calc.derivs": false, optCtrl: { maxfun: 10 }, "check.conv.grad": "ignore" } });
      expect(f.theta).toEqual(base.theta);
    }
    near(base.theta, [3.468207097]);
    expect(() => lmer("y ~ x + (1 | g)", d, { control: { optimizer: null } })).toThrow("control.optimizer null");
    expect(() => lmer("y ~ x + (1 | g)", d, { control: { optimizer: "BFGS" } })).toThrow(RangeError);
    expect(() => lmer("y ~ x + (1 | g)", d, { control: { optimizer: ["bobyqa", "Nelder_Mead"] } })).toThrow(RangeError);
    expect(() => lmer("y ~ x + (1 | g)", d, { control: { "check.formula.LHS": "ignore" as never } })).toThrow(RangeError);
    expect(() => lmer("y ~ x + (1 | g)", d, { control: { tolPwrss: 1e-8 } })).toThrow(RangeError);
    expect(() => lmer("y ~ x + (1 | g)", d, { control: { "check.rankX": "nope" as never } })).toThrow(RangeError);
  });
});

describe("lmer start", () => {
  it("theta as { theta } or a vector: the same optimum here", () => {
    near(lmer("y ~ x + (1 | g)", d, { start: { theta: [0.5] } }).theta, [3.468207087]);
    near(lmer("y ~ x + (1 | g)", d, { start: [0.5] }).theta, [3.468207087]);
  });
  it("R's errors", () => {
    expect(() => lmer("y ~ x + (1 | g)", d, { start: { theta: [0.5], fixef: [1, 2] } as never })).toThrow(RangeError);
    expect(() => lmer("y ~ x + (1 | g)", d, { start: { theta: [0.5, 1] } })).toThrow("start.theta must have 1 value (one per element of theta), not 2");
    expect(() => lmer("y ~ x + (1 | g)", d, { start: [NaN] })).toThrow(TypeError);
  });
  it("a start on Z rescaled (a slope on x times 1e-6) reaches the same estimate", () => {
    const small = { ...d, xs: d.x.map((v) => v * 1e-6) };
    const a = lmer("y ~ xs + (xs | g)", small);
    const b = lmer("y ~ xs + (xs | g)", small, { start: a.theta });
    near(b.theta, a.theta, 1e-6);
  });
});

describe("glmer: control, mustart, etastart", () => {
  // (lme4's glmer stops 1e-4 to 1e-3 from the optimum: 4th to 6th significant digit, as glmer's TSDoc says)
  const want = { theta: [0.5693959933], fixef: [-2.009293844, 1.222450671] };
  it("mustart and etastart change where the search begins, not the estimate", () => {
    for (const opts of [{}, { mustart: new Array<number>(12).fill(0.5) }, { etastart: new Array<number>(12).fill(0) }, { mustart: "k2" }]) {
      const f = glmer("k ~ x + (1 | g)", { ...d, k2: new Array<number>(12).fill(0.4) }, { family: "binomial", ...opts });
      near(f.theta, want.theta, 1e-3);
      near(f.fixef, want.fixef, 1e-3);
    }
    expect(() => glmer("k ~ x + (1 | g)", d, { family: "binomial", mustart: [0.5, 0.5, 0.5] })).toThrow("variable lengths differ (found for '(mustart)')");
    expect(() => glmer("k ~ x + (1 | g)", d, { family: "binomial", mustart: new Array<number>(12).fill(1.5) })).toThrow("Value 1.5 out of range (0, 1)");
  });
  it("control: check.scaleX, check.response.not.const, calc.derivs and the sizes of the convergence checks", () => {
    expect(() => glmer("k ~ x + big + (1 | g)", d, { family: "binomial", control: { "check.scaleX": "stop" } })).toThrow(SCALE);
    const c = { ...d, kc: new Array<number>(12).fill(1) };
    expect(() => glmer("kc ~ x + (1 | g)", c, { family: "poisson" })).toThrow("Response is constant");
    let thrown: unknown;
    try {
      glmer("kc ~ x + (1 | g)", c, { family: "poisson", control: { "check.response.not.const": "ignore" } });
    } catch (e) {
      thrown = e;
    }
    expect(String(thrown)).not.toContain("Response is constant");
    const base = glmer("k ~ x + (1 | g)", d, { family: "binomial" });
    expect(base.vcovFrom).toBe("hessian");
    expect(glmer("k ~ x + (1 | g)", d, { family: "binomial", control: { "calc.derivs": false } }).vcovFrom).toBe("RX");
    expect(glmer("k ~ x + (1 | g)", d, { family: "binomial", control: { "check.conv.nobsmax": 5 } }).vcovFrom).toBe("RX");
    const opt = glmer("k ~ x + (1 | g)", d, { family: "binomial", control: { optimizer: ["bobyqa", "Nelder_Mead"], nAGQ0initStep: false, tolPwrss: 1e-9 } });
    expect(opt.fixef).toEqual(base.fixef);
  });
});
