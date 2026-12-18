// The fixes of the independent review of 1.43.0 (naAction), against R (experiments/na143-review-probe1.R ->
// experiments/na143-review-probe1.txt; values copied here, 10 digits).
import { describe, expect, it } from "vitest";
import { rq } from "../src/models/rq.js";
import { nls, nlsConfint } from "../src/models/nls.js";
import { geeglm, geePredict } from "../src/models/gee.js";
import { glm, glmPredict, glmResiduals } from "../src/models/glm.js";
import { lda } from "../src/multivariate/lda.js";
import { friedmanTest, kruskalTest } from "../src/htest/rankTests.js";
import { tTest } from "../src/htest/tTest.js";
import { wilcoxTest } from "../src/htest/wilcoxTest.js";
import { coxph } from "../src/models/coxph.js";
import { survreg } from "../src/models/survreg.js";
import { tobit } from "../src/models/tobit.js";
import { glmer } from "../src/models/glmer.js";
import { clmm } from "../src/models/clmm.js";
import { coxme } from "../src/models/coxme.js";
import { naResid } from "../src/models/naAction.js";
import { lm } from "../src/models/lm.js";
import { lmCooksDistance, lmHatvalues, lmRstandard, lmRstudent } from "../src/models/lmInfluence.js";
import { glmCooksDistance, glmHatvalues, glmRstandard } from "../src/models/glm.js";
import { glmDfbeta, glmInfluenceMeasures, lmCovratio, lmDfbeta, lmDffits, lmInfluenceMeasures } from "../src/models/influenceMeasures.js";

const x = [1.2, 2.3, 3.1, 4.1, 5.0, 6.2, 7.1, 8.3, 9.0, 10.4];
const y = [2.0, 2.9, 4.2, 5.1, 6.4, 7.3, 7.9, 9.4, 10.1, 11.8];
const w = [1, 1, 1, 1, 0, 1, 1, 1, 1, 1];
const xn = x.map((v, i) => (i === 2 ? NaN : v));
const id = x.map((_, i) => Math.floor(i / 2) + 1);

function close(actual: ArrayLike<number>, expected: number[], tol = 1e-8): void {
  expect(actual.length).toBe(expected.length);
  Array.from(actual).forEach((v, i) => {
    if (Number.isNaN(expected[i]!)) expect(v, `[${i}]`).toBeNaN();
    else expect(Math.abs(v - expected[i]!), `[${i}] ${v} vs ${expected[i]}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(expected[i]!)));
  });
}

describe("rows of weight 0 are not rows left out for a missing value (rq, nls, geeglm)", () => {
  it("rq: only the row with a missing value is recorded, residuals padded as R's", () => {
    const fit = rq("y ~ x", { x: xn, y }, { weights: w, naAction: "exclude" });
    expect(fit.naAction).toEqual({ type: "exclude", omitted: [2], nInput: 10 });
    close(naResid(fit, fit.residuals as number[]) as number[], [0, -0.24647887324, NaN, 0.07746478873, 0.43943661972, 0.08873239437, -0.24929577465, 0, -0.02957746479, 0.21126760563], 1e-7);
    expect(rq("y ~ x", { x, y }, { weights: w }).naAction).toBeUndefined();
    const fail = rq("y ~ x", { x, y }, { weights: w, naAction: "fail" });
    close(Object.values(fail.coefficients) as number[], [0.7492957746, 1.0422535211], 1e-7);
  });
  it("nls: only the row with a missing value is recorded; fail does not throw for a weight 0", () => {
    const opts = { start: { a: 1, b: 1 }, weights: w };
    expect(nls("y ~ a + b * x", { x: xn, y }, { ...opts, naAction: "exclude" }).naAction).toEqual({ type: "exclude", omitted: [2], nInput: 10 });
    expect(nls("y ~ a + b * x", { x, y }, opts).naAction).toBeUndefined();
    // the residuals and fitted values keep the row of weight 0 (its fitted value at its x), as R's (1.47.0, D1447;
    // before, it was left out and padded with NaN); naResid pads the row with a missing value only
    const ex = nls("y ~ a + b * x", { x: xn, y }, { ...opts, naAction: "exclude" });
    close(naResid(ex, ex.residuals) as number[], [0.10667265106, -0.1597047677, NaN, 0.13167763796, 0.47736884079, 0.10495711123, -0.24935168593, -0.02176341549, -0.06400359107, 0.15151605778], 1e-6);
    close(naResid(ex, ex.fitted) as number[], [1.893327349, 3.059704768, NaN, 4.968322362, 5.922631159, 7.195042889, 8.149351686, 9.421763415, 10.164003591, 11.648483942], 1e-6);
    expect(ex.weights).toEqual([1, 1, 1, 0, 1, 1, 1, 1, 1]);
    expect(ex.nobs).toBe(8);
    expect(JSON.stringify(ex)).toBe(JSON.stringify({ ...ex }));
    close(Object.values(nls("y ~ a + b * x", { x, y }, { ...opts, naAction: "fail" }).coefficients), [0.7067686868, 1.05104607], 1e-6);
  });
  it("geeglm: only the row with a missing value is recorded; fail does not throw for a weight 0", () => {
    expect(geeglm("y ~ x", { x: xn, y, id }, { id: "id", weights: w, naAction: "exclude" }).naAction).toEqual({ type: "exclude", omitted: [2], nInput: 10 });
    expect(geeglm("y ~ x", { x, y, id }, { id: "id", weights: w }).naAction).toBeUndefined();
    expect(() => geeglm("y ~ x", { x, y, id }, { id: "id", weights: w, naAction: "fail" })).not.toThrow();
  });
  it("geeglm: the row of weight 0 has its fitted value and residual, Pearson residual 0, as geepack's (1.47.0, D1448)", () => {
    // experiments/w147/w1num/02-zero-weights.txt
    const x2 = [1.2, 2.3, 3.1, 4.1, 5.0, 6.2, 7.1, 8.3, 9.0, 10.4];
    const y2 = [2.0, 2.9, 4.2, 5.1, 6.4, 7.3, 7.9, 9.4, 10.1, 11.8];
    const w2 = [1, 1, 1, 1, 0, 1, 1, 1, 1, 2];
    const g = geeglm("y ~ x", { x: x2, y: y2, id }, { id: "id", weights: w2 });
    close(g.fittedValues, [1.95103198822256, 3.11447805867270, 3.96062065536371, 5.01829890122747, 5.97020932250485, 7.23942321754136, 8.19133363881875, 9.46054753385526, 10.20092230595989, 11.68167185016915], 1e-12);
    close(g.residuals, [0.0489680117774376, -0.2144780586726980, 0.2393793446362942, 0.0817010987725340, 0.4297906774951503, 0.0605767824586376, -0.2913336388187453, -0.0605475338552584, -0.1009223059598909, 0.1183281498308464], 1e-12);
    close(g.pearsonResiduals, [0.0489680117774376, -0.2144780586726980, 0.2393793446362942, 0.0817010987725340, 0, 0.0605767824586376, -0.2913336388187453, -0.0605475338552584, -0.1009223059598909, 0.1673412743012986], 1e-12);
    close(geePredict(g), g.linearPredictors, 0);
    const p = geeglm("y ~ x", { x: x2, y: y2.map(Math.round), id }, { id: "id", weights: w2, family: "poisson" });
    close([p.fittedValues[4]!, p.linearPredictors[4]!, p.residuals[4]!, p.pearsonResiduals[4]!], [5.19194859721977, 1.64710907897138, 0.8080514027802321, 0], 1e-12);
  });
  it("nls: the row of weight 0 in residuals and fitted (all algorithms), nobs and df without it, as R's (1.47.0, D1447)", () => {
    // experiments/w147/w1num/02-zero-weights.txt (R's estimates are converged to about 1e-7)
    const x2 = [1.2, 2.3, 3.1, 4.1, 5.0, 6.2, 7.1, 8.3, 9.0, 10.4];
    const y2 = [2.0, 2.9, 4.2, 5.1, 6.4, 7.3, 7.9, 9.4, 10.1, 11.8];
    const w2 = [1, 1, 1, 1, 0, 1, 1, 1, 1, 2];
    const d2 = { x: x2, y: y2 };
    const port = nls("y ~ a + b * x^c", d2, { start: { a: 0.5, b: 1, c: 1 }, weights: w2, algorithm: "port" });
    close(port.residuals, [-0.0156156291521885, -0.2231879872033153, 0.2558700097364115, 0.1170430072938329, 0.4726799176487075, 0.1023769404389174, -0.2573831392501003, -0.0450526928315984, -0.0999412243551419, 0.0829453401669795], 1e-6);
    close(port.fitted, [2.01561562915219, 3.12318798720332, 3.94412999026359, 4.98295699270617, 5.92732008235129, 7.19762305956108, 8.15738313925010, 9.44505269283160, 10.19994122435514, 11.71705465983302], 1e-6);
    expect([port.nobs, port.dfResidual, port.rows.length, port.weights[4]]).toEqual([9, 6, 10, 0]);
    const def = nls("y ~ a + b * x^c", d2, { start: { a: 0.5, b: 1, c: 1 }, weights: w2 });
    close(def.residuals, port.residuals, 1e-6);
    close([def.deviance, def.sigma], [0.231730223619445, 0.196524054345961], 1e-9);
    // plinear: .lin times the basis at the row of weight 0 too (the same fit as b * x^c)
    const pl = nls("y ~ x^c", d2, { start: { c: 1 }, weights: w2, algorithm: "plinear" });
    close(pl.fitted, nls("y ~ b * x^c", d2, { start: { b: 1, c: 1 }, weights: w2 }).fitted, 1e-6);
    expect(pl.fitted.length).toBe(10);
    // the profile intervals are those of the rows of positive weight (unchanged by the row of weight 0)
    const removed = nls("y ~ a + b * x^c", { x: x2.filter((_, i) => i !== 4), y: y2.filter((_, i) => i !== 4) }, { start: { a: 0.5, b: 1, c: 1 }, weights: w2.filter((_, i) => i !== 4) });
    const ci = nlsConfint(def), ci0 = nlsConfint(removed);
    close(ci.values.flat(), ci0.values.flat(), 1e-8);
  });
});

describe("geePredict ignores the response column of new data (as glm's and lm's predictions)", () => {
  it("a missing response in new data does not make the prediction NaN", () => {
    const yc = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12];
    const g = geeglm("y ~ x", { x, y: yc, id }, { id: "id", family: "poisson" });
    const f = glm("y ~ x", { x, y: yc }, { family: "poisson" });
    const nd = { x: [1, 2], y: [NaN, 1] };
    const expected = glmPredict(f, { newdata: nd }).fit;
    close(geePredict(g, { newdata: nd }), expected, 1e-9);
    close(geePredict(g, { newdata: { x: [1, NaN] } }), [expected[0]!, NaN], 1e-9);
  });
});

describe("influence measures under exclude: padded field by field as R's influence.measures()", () => {
  it("lm: dfbetas and hat 0, dffit and cook.d NaN, cov.r 1; the flags padded (FALSE, NA as null)", () => {
    const im = lmInfluenceMeasures(lm("y ~ x", { x: xn, y }, { naAction: "exclude" }));
    expect(im.names).toEqual(["(Intercept)", "x"]);
    expect(im.dfbetas[2]).toEqual([0, 0]);
    expect([im.dffit[2], im.covRatio[2], im.cookD[2], im.hat[2]]).toEqual([NaN, 1, NaN, 0]);
    close([...im.dfbetas[3]!, im.dffit[3]!, im.covRatio[3]!, im.cookD[3]!, im.hat[3]!], [0.111883657761, -0.070498495442, 0.131130066087, 1.564447509722, 0.009877647289, 0.156282798834]);
    const f = im.isInfluential;
    for (const v of [f.dfbetas, f.dffit, f.covRatio, f.cookD, f.hat]) expect(v.length).toBe(10);
    expect([f.dfbetas[2], f.dffit[2], f.covRatio[2], f.cookD[2], f.hat[2]]).toEqual([[false, false], null, false, null, false]);
  });
  it("glm: cov.r NaN and its flag null at the row left out (R's NA)", () => {
    const im = glmInfluenceMeasures(glm("y ~ x", { x: xn, y }, { family: "poisson", naAction: "exclude" }));
    expect([...im.dfbetas[2]!, im.dffit[2], im.covRatio[2], im.cookD[2], im.hat[2]]).toEqual([0, 0, NaN, NaN, NaN, 0]);
    const f = im.isInfluential;
    expect([f.dfbetas[2], f.dffit[2], f.covRatio[2], f.cookD[2], f.hat[2]]).toEqual([[false, false], null, null, null, false]);
  });
  it("the names are not padded when the rows used are as many as the coefficients", () => {
    const fit = lm("y ~ x", { x: [1, 2, NaN], y: [1, 3, 2] }, { naAction: "exclude" });
    let names: string[] | undefined;
    try { names = lmInfluenceMeasures(fit).names; } catch { names = undefined; }
    if (names !== undefined) expect(names).toEqual(["(Intercept)", "x"]);
  });
});

describe("weights of 0 with exclude: the rows of weight 0 stay out as R's (length n minus those rows)", () => {
  const d = { x: xn, y };
  const NA = NaN;
  it("lm", () => {
    const fit = lm("y ~ x", d, { weights: w, naAction: "exclude" });
    close(lmHatvalues(fit), [0.4410532615, 0.3145155928, 0, 0.1768734623, 0.1252077931, 0.1389720061, 0.1908371567, 0.2387791741, 0.3737615533]);
    close(lmRstandard(fit), [0.8878862148, -1.2003517468, NA, 0.9031672146, 0.6983109549, -1.6722188335, -0.150556156, -0.4564975448, 1.1914566288]);
    close(lmCooksDistance(fit), [0.311032121374, 0.330545815038, NA, 0.087640007542, 0.034897488264, 0.225666077645, 0.002672969761, 0.03268381028, 0.423624802363]);
    close(lmDfbeta(fit).map((r) => r[1]!), [-0.0123728092826, 0.0116962944554, 0, -0.0042016856827, 0.0001994472323, -0.0039475708975, -0.0007958517322, -0.0032706237368, 0.0139160533431], 1e-7);
    close(lmRstudent(fit), [0.8696697381, -1.257046432, NA, 0.8869692533, 0.6650663884, -2.0890713098, -0.1376986873, -0.4241542216, 1.2448300471]);
    close(lmDffits(fit), [0.77252877337, -0.85147837026, NA, 0.41115597146, 0.25161019094, -0.83928274095, -0.06687184459, -0.23755637313, 0.96169534116]);
    close(lmCovratio(fit), [1.9437544198, 1.2129174833, NA, 1.3060860523, 1.3894103074, 0.4768064384, 1.7661961729, 1.7625763855, 1.340086939]);
    const im = lmInfluenceMeasures(fit);
    expect(im.hat.length).toBe(9);
    close([...im.dfbetas[4]!, im.dffit[4]!, im.covRatio[4]!, im.cookD[4]!, im.hat[4]!], [0.10411609316, 0.01025009943, 0.25161019094, 1.38941030736, 0.03489748826, 0.12520779307]);
    expect(im.isInfluential.hat.length).toBe(9);
  });
  it("glm", () => {
    const fit = glm("y ~ x", d, { weights: w, family: "poisson", naAction: "exclude" });
    close(glmHatvalues(fit), [0.3198301391, 0.2807084506, 0, 0.2074852187, 0.1390970038, 0.1339424413, 0.1756537772, 0.2393522474, 0.5039307219], 1e-7);
    close(glmCooksDistance(fit), [0.0690987490079, 0.0130677436734, NA, 0.014738364927, 0.0128124882984, 0.0028779238742, 0.0015171959706, 0.0002476888526, 0.1010626542348], 1e-6);
    close(glmRstandard(fit), [-0.54212456757, -0.25878555845, NA, 0.33554421425, 0.3982446597, 0.19291629909, 0.1193333734, -0.03967722287, -0.44606289206], 1e-6);
    close(glmDfbeta(fit).map((r) => r[1]!), [0.017140422637, 0.007202155516, 0, -0.006760852391, -0.0034908130129, -0.0005461444574, 0.0008073803984, -0.0005514480539, -0.0166279845485], 1e-6);
  });
});

describe("naAction on the matrix forms of lm, glm and lda (R's lm(y ~ X), glm(y ~ X) with a matrix X)", () => {
  const X = xn.map((v) => [v]);
  const rExclude = [0.02517201166, -0.23462244898, NaN, 0.06753206997, 0.41860932945, 0.05337900875, -0.29554373178, -0.06077405248, -0.09882507289, 0.1250728863];
  it("glm: fail throws, exclude records and pads, omit unpadded", () => {
    expect(() => glm(X, y, { naAction: "fail" })).toThrow("missing values in object");
    const g = glm(X, y, { naAction: "exclude" });
    expect(g.naAction).toEqual({ type: "exclude", omitted: [2], nInput: 10 });
    close(glmResiduals(g, { type: "response" }), rExclude);
    expect(glmResiduals(glm(X, y), { type: "response" }).length).toBe(9);
    expect(glm(X, y).naAction).toEqual({ type: "omit", omitted: [2], nInput: 10 });
    const gw = glm(X, y, { naAction: "exclude", weights: w, family: "poisson", intercept: false });
    close(glmPredict(gw, { type: "response" }).fit, [1.36999063, 1.828277274, NaN, 2.931692772, 3.712416157, 5.085975351, 6.440394179, 8.823279682, 10.601857861, 15.306850499], 1e-7);
    const gh = glm(X, y, { naAction: "exclude", weights: w, family: "poisson" });
    close(glmHatvalues(gh), [0.3198301391, 0.2807084506, 0, 0.2074852187, 0.1390970038, 0.1339424413, 0.1756537772, 0.2393522474, 0.5039307219], 1e-7);
  });
  it("lm: fail throws, exclude records and pads", () => {
    expect(() => lm(X, y, { naAction: "fail" })).toThrow("missing values in object");
    const f = lm(X, y, { naAction: "exclude" });
    expect(f.naAction).toEqual({ type: "exclude", omitted: [2], nInput: 10 });
    close(naResid(f, f.residuals) as number[], rExclude);
    expect(() => lm(x.map((v) => [v]), y, { naAction: "fail" })).not.toThrow();
  });
  it("lda: fail throws; omit and exclude drop the incomplete rows (R's lda.matrix errs there); none: R's error", () => {
    const M = x.map((v, i) => [v, [2.0, 1.9, 4.2, 3.1, 6.4, 5.3, 7.9, 6.4, 10.1, 8.8][i]!]);
    const Mn = M.map((r, i) => (i === 2 ? [NaN, r[1]!] : r));
    const g = x.map((_, i) => (i % 2 === 0 ? "p" : "q"));
    expect(() => lda(Mn, g, { naAction: "fail" })).toThrow("missing values in object");
    expect(() => lda(M, g.map((v, i) => (i === 5 ? null : v)) as unknown as string[], { naAction: "fail" })).toThrow("missing values in object");
    expect(() => lda(Mn, g)).toThrow("infinite, NA or NaN values in 'x'");
    const omit = lda(Mn, g, { naAction: "omit" });
    expect(omit.naAction).toEqual({ type: "omit", omitted: [2], nInput: 10 });
    const complete = lda(M.filter((_, i) => i !== 2), g.filter((_, i) => i !== 2));
    expect(omit.scaling).toEqual(complete.scaling);
    close((omit.scaling.values.flat() as number[]).map((v) => -v), [2.253402561, -2.436194114], 1e-8); // the sign of a direction is a documented difference
    expect(lda(Mn, g, { naAction: "exclude" }).naAction?.type).toBe("exclude");
  });
});

describe("the formula tests' fail: exactly the variables of the formula (parsed terms)", () => {
  const yv = [3.1, 4.2, 5.9, 2.2, 6.1, 7.3, 4.4, 5.5];
  const g = ["a", "b", "a", "b", "a", "b", "a", "b"];
  it("`.` stands for the other columns: a missing value there fails", () => {
    expect(() => wilcoxTest("y ~ .", { y: yv, g: g.map((v, i) => (i === 3 ? null : v)) }, { naAction: "fail" })).toThrow("missing values in object");
    expect(() => wilcoxTest("y ~ .", { y: yv, g }, { naAction: "fail" })).not.toThrow();
  });
  it("a column named as a function, not used, does not fail; one of a call's arguments does", () => {
    const log = yv.map((_, i) => (i === 0 ? NaN : 1));
    expect(() => kruskalTest("log(y) ~ g", { y: yv, g, log }, { naAction: "fail" })).not.toThrow();
    expect(() => kruskalTest("log(y) ~ g", { y: yv.map((v, i) => (i === 2 ? NaN : v)), g }, { naAction: "fail" })).toThrow("missing values in object");
    expect(() => tTest("Pair(a, b) ~ 1", { a: yv, b: yv.map((v, i) => (i === 1 ? NaN : v + 1)) }, { naAction: "fail" })).toThrow("missing values in object");
    expect(() => tTest("Pair(a, b) ~ 1", { a: yv, b: yv.map((v, i) => v + 1 + (i % 3) / 10), z: log }, { naAction: "fail" })).not.toThrow();
  });
  it("the group and the block of y ~ g | b", () => {
    const d = { y: [1, 2, 3, 4, 5, 6.5], g: ["a", "b", "c", "a", "b", "c"], b: [1, 1, 1, 2, 2, 2], other: [NaN, 1, 1, 1, 1, 1] };
    expect(() => friedmanTest("y ~ g | b", d, { naAction: "fail" })).not.toThrow();
    expect(() => friedmanTest("y ~ g | b", { ...d, b: [1, 1, 1, 2, NaN, 2] }, { naAction: "fail" })).toThrow("missing values in object");
  });
});

describe("fail before the fit for coxph, survreg, tobit, glmer, clmm, coxme", () => {
  // every value of x missing: without "fail" the fit has no rows (some other error); with it R's error comes first
  const n = 12;
  const d = {
    t: Array.from({ length: n }, (_, i) => 1 + i), s: Array.from({ length: n }, (_, i) => (i % 3 === 0 ? 0 : 1)),
    x: new Array<number>(n).fill(NaN), g: Array.from({ length: n }, (_, i) => String(i % 3)),
    o: Array.from({ length: n }, (_, i) => String(1 + (i % 3))), k: Array.from({ length: n }, (_, i) => i % 2),
  };
  const fits: [string, () => unknown][] = [
    ["coxph", () => coxph("Surv(t, s) ~ x", d, { naAction: "fail" })],
    ["survreg", () => survreg("Surv(t, s) ~ x", d, { naAction: "fail" })],
    ["tobit", () => tobit("t ~ x", d, { naAction: "fail" })],
    ["glmer", () => glmer("k ~ x + (1 | g)", d, { family: "binomial", naAction: "fail" })],
    ["clmm", () => clmm("o ~ x + (1 | g)", d, { naAction: "fail" })],
    ["coxme", () => coxme("Surv(t, s) ~ x + (1 | g)", d, { naAction: "fail" })],
  ];
  for (const [name, fit] of fits) it(name, () => expect(fit).toThrow("missing values in object"));
});
