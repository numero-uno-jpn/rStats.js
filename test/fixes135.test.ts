// 1.35.0: the fixes of rStats.js's errors that the areas of 1.35.0 left (briefs/features-1.35/fixes-done.ja.md), against
// R's lme4 (R 4.6.2; test/fixtures/fixes135.json from oracle/fixes135.R, the copies of experiments/feat135-fixes-*.R;
// the record in experiments/feat135-fixes-log.md).
//
// - BUG-metafor-1: glmer with the identity link of the binomial (rma.glmm's RD with UM.FS and PR, ML), where the
//   means at u = 0 can be outside [0, 1] and the quadrature's nodes can be: fitted now. R's own logLik of its nAGQ = 7
//   fits is -Inf (experiment 1), so R's estimates are only where its optimiser stopped; rStats.js's are the optimum of
//   the AGQ deviance with the nodes outside [0, 1] of likelihood 0 (its deviance at R's estimates is higher). The
//   Laplace fits (nAGQ = 1, no nodes) agree with R's to lme4's usual accuracy, rStats.js's log-likelihood the higher.
// - BUG-mixed-1: a refit of a Gamma fit with the inverse link (the bootstrap, test/mixedBoot.test.ts) whose joint
//   penalised IRLS from the starting means fails: started from the given fixed effects.
// - BUG-emmixed-14 (1.34.1): glmer on separated data (every response of a level 0): logit and cloglog fitted (were
//   "pwrssUpdate did not converge"), probit's finite coefficients with finite standard errors (were NaN). The
//   coefficient of the separated level has no finite estimate: only checked to be far out, with a huge standard error.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glmer } from "../src/entries/mixed.js";
import { rmaGlmm } from "../src/entries/tests.js";
import { glmerFrom } from "../src/models/glmer.js";
import { glmerStructure } from "../src/models/glmerStructure.js";
import { glmerAgqDeviance, glmerDeviance } from "../src/models/glmerDeviance.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/fixes135.json", import.meta.url), "utf8")) as Record<string, any>;
const meta = JSON.parse(readFileSync(new URL("./fixtures/metafor135.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const arr = (v: unknown): number[] => ([] as unknown[]).concat(v as unknown[]).flat(3).map(num);
const SEPARATION = "glmer: fitted means numerically 0 or 1 occurred: the data may be separated (no finite maximum likelihood estimates)";

describe("BUG-metafor-1: the identity link of the binomial (rma.glmm's RD and PR, ML)", () => {
  const b = meta.glmm2.bcg;
  const k: number = b.ai.length;
  const rd: Record<string, (number | string)[]> = { y: [], w: [], study: [], gc: [], intrcpt: [] };
  for (let j = 0; j < k; j++) rd[`s${j + 1}`] = [];
  for (let i = 0; i < k; i++) {
    for (const g of [1, 0]) {
      const ev: number = g ? b.ai[i] : b.ci[i];
      const other: number = g ? b.bi[i] : b.di[i];
      rd.y!.push(ev / (ev + other));
      rd.w!.push(ev + other);
      rd.study!.push(`s${i + 1}`);
      rd.gc!.push(g - 0.5);
      rd.intrcpt!.push(g);
      for (let j = 0; j < k; j++) rd[`s${j + 1}`]!.push(j === i ? 1 : 0);
    }
  }
  const pr = {
    y: b.ai.map((a: number, i: number) => a / (a + b.bi[i])),
    w: b.ai.map((a: number, i: number) => a + b.bi[i]),
    study: b.ai.map((_: number, i: number) => `s${i + 1}`),
    intrcpt: b.ai.map(() => 1),
  };
  const cases = {
    RD: { data: rd, formula: `y ~ 0 + ${Array.from({ length: k }, (_, j) => `s${j + 1}`).join(" + ")} + intrcpt + (0 + gc | study)` },
    PR: { data: pr, formula: "y ~ 0 + intrcpt + (1 | study)" },
  } as const;

  for (const [name, c] of Object.entries(cases)) {
    it(`${name}: the AGQ fit (nAGQ 7) is the optimum of its deviance; R's logLik is -Inf there`, () => {
      const R = fx.glmer1[name];
      expect(num(R.fit.logLik[0])).toBe(-Infinity);
      const fit = glmer(c.formula, c.data, { family: "binomial", link: "identity", weights: "w", nAGQ: 7 });
      expect(Number.isFinite(fit.logLik)).toBe(true);
      // rStats.js's AGQ deviance at R's estimates (all of θ and β) is higher than at its own
      const s = glmerStructure(c.formula, c.data, { family: "binomial", link: "identity", weights: "w", nAGQ: 7 });
      const par = arr(R.fit.par);
      const start = glmerDeviance(s, par.slice(0, 1), undefined, 0).u;
      const atR = glmerAgqDeviance(s, par.slice(0, 1), par.slice(1), 7, { uStart: start }).deviance;
      const atJs = glmerAgqDeviance(s, fit.theta, fit.fixef, 7, { uStart: start }).deviance;
      expect(atJs).toBeLessThan(atR);
      // the estimate of interest within 0.15 of R's standard error of it (R's optimiser stops on a criterion whose
      // logLik it reports as -Inf: RD 0.04, PR 0.13 of the standard error)
      const last = fit.fixef.length - 1;
      expect(Math.abs(fit.fixef[last]! - num(R.fit.fixef.at(-1))) / num(R.fit.se.at(-1))).toBeLessThan(0.15);
    });
    it(`${name}: the Laplace fit (nAGQ 1) agrees with R's to lme4's accuracy, with the higher log-likelihood`, () => {
      const R = fx.glmer2[name];
      const fit = glmer(c.formula, c.data, { family: "binomial", link: "identity", weights: "w", nAGQ: 1 });
      expect(fit.logLik).toBeGreaterThan(num(R.logLik[0]) - 2e-4);
      const s = glmerStructure(c.formula, c.data, { family: "binomial", link: "identity", weights: "w", nAGQ: 1 });
      const th = arr(R.theta), be = arr(R.fixef);
      const atR = glmerDeviance(s, th, be, 1, { uStart: glmerDeviance(s, th, undefined, 0).u }).deviance;
      expect(-fit.logLik * 2).toBeLessThan(atR);
      // (RD: R warns that its optimiser failed to converge, 2% of the standard error from its β)
      const last = fit.fixef.length - 1;
      expect(Math.abs(fit.fixef[last]! - num(R.fixef.at(-1))) / num(R.se.at(-1))).toBeLessThan(0.025);
      expect(Math.abs(fit.theta[0]! / num(R.theta[0]) - 1)).toBeLessThan(2e-3);
    });
  }
  it("rmaGlmm's RD (UM.FS) and PR with ML fit (with metafor's warning only)", () => {
    const tb = { ai: b.ai, bi: b.bi, ci: b.ci, di: b.di };
    const f1 = rmaGlmm({ measure: "RD", ...tb });
    const f2 = rmaGlmm({ measure: "PR", xi: b.ai, ni: pr.w });
    for (const f of [f1, f2]) {
      expect(Number.isFinite(f.beta[0]!)).toBe(true);
      expect(f.tau2).toBeGreaterThan(0);
      expect(f.warnings).toEqual(["The use of this 'measure' is experimental - treat results with caution."]);
    }
    // the same estimate as glmer's AGQ fit of the same model above
    const fit = glmer(cases.PR.formula, cases.PR.data, { family: "binomial", link: "identity", weights: "w", nAGQ: 7 });
    expect(f2.beta[0]!).toBe(fit.fixef[0]);
  });
});

describe("BUG-mixed-1: the refit of a Gamma fit with the inverse link", () => {
  const x = [-0.984, -0.071, 1.059, 1.111, -1.191, 0.811, -1.261, 0.052, -0.631, 0.471, -0.434, 1.745, -0.265, -0.415, 0.116, -0.64, -0.749, 2.012, 0.515, -0.693, -1.227, 0.529, 1.996, 0.22, 0.242, -0.153, 0.184, 0.788, -0.555, -0.632];
  const y = [0.9547746915545168, 2.8967723813861657, 3.957849514977427, 5.651964108537642, 0.8016149274334939, 0.6641808709695947, 2.210730581705278, 1.0125687143712183, 0.9312662031950768, 2.4836207520741915, 4.062144312044275, 5.786371307775129, 3.0090830101480046, 2.9492284514971847, 4.131158916604531, 1.6075535723996521, 0.9189996164075016, 7.8069826416039945, 4.5963068675438095, 2.0703912604257426, 1.7302764574291063, 1.9905001499822224, 6.591812641263449, 3.0404969451425368, 1.7801226836892752, 1.5902355310372247, 1.5554484305156184, 3.4702536651287814, 2.132194021156586, 2.222896126793798];
  const data = { x, y, g: x.map((_, i) => `k${Math.floor(i / 5) + 1}`) };
  it("fits from the original fit's estimates and from lme4's refit (θ 0.12431, experiments/feat135-mixed-log.md)", () => {
    const a = glmerFrom("y ~ x + (1 | g)", data, { family: "Gamma" }, { theta: [0.046173], fixef: [0.38051, -0.10566] });
    const b = glmerFrom("y ~ x + (1 | g)", data, { family: "Gamma" }, { theta: [0.12431], fixef: [0.44025, -0.13642] });
    expect(Math.abs(a.theta[0]! / 0.12431 - 1)).toBeLessThan(1e-4);
    expect(Math.abs(b.theta[0]! / a.theta[0]! - 1)).toBeLessThan(1e-9);
    expect(Math.abs(a.fixef[1]! / -0.13642 - 1)).toBeLessThan(1e-4);
  });
  it("a fit from scratch still fails in the initial penalised IRLS, as lme4's glmer", () => {
    expect(() => glmer("y ~ x + (1 | g)", data, { family: "Gamma" })).toThrow("PIRLS loop resulted in NaN value");
  });
});

describe("BUG-emmixed-14: separated data (every response of level a3 0)", () => {
  const R = fx.glmer3;
  const d = { y: arr(R.data.y), yc: arr(R.data.yc), A: R.data.A as string[], S: R.data.S as string[] };
  const cases: { id: string; link?: string; family: "binomial" | "poisson"; nAGQ: number; tol: number }[] = [
    // nAGQ 0 and 1: lme4's penalised IRLS and Laplace criterion stop early (D0555): its θ and the finite coefficients
    // to 5e-3 (θ) and 4e-4 relative, the standard errors to 1.2e-2 (poisson1's are from R_X: the Hessian is singular
    // in the separated direction; R's from its Hessian where its coefficient stopped at −19)
    ...(["probit", "logit", "cloglog"] as const).flatMap((link) => [0, 1].map((q) => ({ id: `${link}${q}`, link, family: "binomial" as const, nAGQ: q, tol: 5e-3 }))),
    { id: "logit5", link: "logit", family: "binomial", nAGQ: 5, tol: 1e-6 },
    { id: "poisson0", family: "poisson", nAGQ: 0, tol: 5e-3 },
    { id: "poisson1", family: "poisson", nAGQ: 1, tol: 1.2e-2 },
  ];
  for (const c of cases) {
    it(c.id, () => {
      const r = R[c.id];
      const fit = glmer(`${c.family === "poisson" ? "yc" : "y"} ~ A + (1 | S)`, d, { family: c.family, ...(c.link === undefined ? {} : { link: c.link }), nAGQ: c.nAGQ } as Parameters<typeof glmer>[2]);
      expect(fit.warnings).toContain(SEPARATION);
      const fe = arr(r.fixef);
      // logit1 and logit5: R's standard errors are the fallback from R_X (its Hessian is singular); those of the Hessian
      // are the ones that lme4 gives without the separated level (experiments/glmer-separated-1522/without-level.txt)
      const se = { logit1: [0.572449767, 0.955812092], logit5: [0.574351372, 0.956658183] }[c.id] ?? arr(r.se);
      for (const i of [0, 1]) {
        expect(Math.abs(fit.fixef[i]! - fe[i]!) / Math.abs(fe[i]!), `fixef ${i}`).toBeLessThan(c.nAGQ === 5 ? 1e-6 : 4e-4);
        expect(Math.abs(fit.coefTable.stdError[i]! / se[i]! - 1), `se ${i}`).toBeLessThan(c.tol);
      }
      const th = num(r.theta[0]);
      expect(th < 1e-8 ? fit.theta[0]! : Math.abs(fit.theta[0]! / th - 1), "theta").toBeLessThan(c.tol);
      // the log-likelihood: rStats.js's the higher (to rounding), the two within lme4's error (poisson0: 1.7e-4, the
      // penalised IRLS of lme4's nAGQ = 0 stops early)
      expect(fit.logLik).toBeGreaterThan(num(r.logLik[0]) - 1e-8);
      expect(fit.logLik - num(r.logLik[0])).toBeLessThan(2e-4);
      // the separated level's coefficient: far out, with a huge standard error
      expect(fit.fixef[2]!).toBeLessThan(-5);
      expect(fit.coefTable.stdError[2]!).toBeGreaterThan(100);
    });
  }
});
