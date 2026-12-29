// geeglm, geeSummary, geeVcov, geePredict, geeAnova and geeQIC of /regression on covering arrays of their options and
// the input axes (1.35.1 P3b continued, p3h, briefs/check-1.35.1.ja.md; experiments/fuzz1351-regression-gee.R, the
// arrays briefs/check-1.35.1/arrays/fuzz1351-regression-gee.json).
import { describe, expect, it } from "vitest";
import { geeAnova, geeglm, geePredict, geeQIC, geeSummary, geeVcov, type GeeOptions, type GeeResult } from "../src/entries/regression.js";
import { compareCall } from "./helpers/degenerate.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-regression-gee";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;

// the raw options of the case being compared (camelOptions has turned its strings into numbers)
let raw: FuzzCase["opts"] = {};
const frameOf = (i: In): Record<string, number[]> => {
  const d = i.data as In;
  return Object.fromEntries(["y", "x1", "x2", "id", "wave", "w", "off"].map((k) => [k, nums(d[k])]));
};
/** a column name (a string) or a vector of the recorded option */
const colOrVec = (v: unknown): string | number[] => (typeof v === "string" ? v : nums(v));
/** a link of the record: a name or { power } */
const linkOf = (v: unknown): Opts => (typeof v === "string" ? v : { power: nums((v as In).power)[0] });
function geeOptions(i: In): GeeOptions {
  const o: Opts = { id: colOrVec(raw.id) };
  for (const k of ["waves", "weights", "offset"]) if (raw[k] !== undefined) o[k] = colOrVec(raw[k]);
  for (const k of ["corstr", "std.err"]) if (raw[k] !== undefined) o[k] = raw[k];
  if (raw["scale.fix"] !== undefined) o["scale.fix"] = raw["scale.fix"] === true || raw["scale.fix"] === "TRUE";
  for (const k of ["scale.value", "epsilon", "maxit"]) if (raw[k] !== undefined) o[k] = nums(raw[k])[0];
  if (i.tight === true) Object.assign(o, { epsilon: 1e-10, maxit: 200 });
  if (typeof raw.family === "string") o.family = raw.family;
  else if (raw.family !== undefined) {
    const f = raw.family as In;
    o.family = { family: f.family, ...(f.link === undefined ? {} : { link: linkOf(f.link) }) };
  }
  if (raw.link !== undefined) o.link = linkOf(raw.link);
  if (raw.zcor !== undefined) o.zcor = (raw.zcor as unknown[]).map((r) => nums(r));
  return o as GeeOptions;
}
const flat = (m: readonly (readonly number[])[]): number[] => m.flatMap((r) => [...r]);
const fitFields = (f: GeeResult): Fields => ({
  coefficients: f.coefficients, names: f.columnNames, vcov: flat(f.covariance), alpha: f.alpha, scale: f.scale,
  fitted: f.rows.map((r) => f.fittedValues[r]!), warnings: f.warnings,
});
/** the fit of a follow-up case (experiments/fuzz1351-regression-gee.R fu_setup) */
function fitOf(i: In, formula = i.formula as string): GeeResult {
  const kind = i.fit as string;
  const family = kind === "pois" ? "poisson" : kind === "binom" ? "binomial" : "gaussian";
  const corstr = kind === "indep" ? "independence" : kind === "pois" ? "ar1" : "exchangeable";
  return geeglm(formula, frameOf(i), { id: "id", family, corstr, epsilon: 1e-10, maxit: 200, ...(kind === "pois" ? { waves: "wave" } : {}) });
}

const CALLS: Record<string, FuzzCall> = {
  geeglm: { call: (i) => fitFields(geeglm(i.formula as string, frameOf(i), geeOptions(i))) },
  "summary.geeglm": {
    call: (i) => {
      const s = geeSummary(fitOf(i));
      return { values: flat(s.values), scale: s.scale, alpha: s.correlation.estimate, warnings: s.warnings };
    },
  },
  "vcov.geeglm": {
    call: (i) => {
      const v = geeVcov(fitOf(i), raw.type === undefined ? {} : { type: raw.type });
      return { values: flat(v.values), warnings: v.warnings };
    },
  },
  "predict.geeglm": {
    call: (i) => {
      const o: Opts = raw.type === undefined ? {} : { type: raw.type };
      if (raw.newdata !== undefined) o.newdata = { x1: nums((raw.newdata as In).x1), x2: nums((raw.newdata as In).x2) };
      const f = fitOf(i);
      return { value: geePredict(f, o), warnings: f.warnings };
    },
  },
  "anova.geeglm": {
    call: (i) => {
      const f = fitOf(i);
      const a = i.pair === true ? geeAnova(f, fitOf(i, "y ~ x1")) : geeAnova(f, raw.test === undefined ? {} : { test: raw.test });
      return { df: a.values.map((r) => r[0]!), x2: a.values.map((r) => r[1]!), p: a.values.map((r) => r[2]!), warnings: a.warnings };
    },
  },
  QIC: {
    call: (i) => {
      const q = geeQIC(fitOf(i));
      return { value: [q.QIC, q.QICu, q.Q, q.CIC, q.params, q.QICC], warnings: q.warnings };
    },
  },
};
for (const fn of Object.keys(CALLS)) CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return c.r; } };
// geeglm: R's `geese` mark (the case was fitted by geese, which takes scale.value) is not a result; R's alpha of a
// fixed structure (1, the coefficient of the given zcor) is not an estimate: rStats.js reports none (alpha [])
CALLS.geeglm!.prepareR = (c) => {
  raw = c.opts;
  const v = c.r.value as Fields | undefined;
  if (v === undefined) return c.r;
  const { geese: _geese, ...rest } = v;
  if (raw.corstr === "fixed") rest.alpha = [];
  return { ...c.r, value: rest };
};

const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;
/** rStats.js's error message of a case ("" when it returns) */
function thrownBy(c: FuzzCase): string {
  raw = c.opts;
  try {
    CALLS[c.fn]!.call(c.input, {});
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
const finite = (v: unknown): boolean => nums(v).every(Number.isFinite);
const near = (a: number, b: number, tol: number): boolean => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const ALL = ["geeglm", "summary.geeglm", "vcov.geeglm", "predict.geeglm", "anova.geeglm", "QIC"];
/** the case's axis of scale (x1 times 1e300, 1e-300 or 2^-20) and the factor that undoes it */
const SCALES: [string, number][] = [["scaleHuge", 1e-300], ["scaleTiny", 1e300], ["pow2", 2 ** 20]];
/**
 * rStats.js is equivariant on a case of the scale axes: its fit of x1 brought back by the factor has the same
 * coefficients (x1's times the factor) and fitted values, within 1e-6
 */
function equivariant(c: FuzzCase): boolean {
  const f = SCALES.filter(([a]) => has(c, a)).reduce((m, [, k]) => m * k, 1);
  if (f === 1) return false;
  const undo = (i: In): In => ({ ...i, data: { ...(i.data as In), x1: nums((i.data as In).x1).map((v) => v * f) } });
  raw = c.opts;
  try {
    const fitA = c.fn === "geeglm" ? geeglm(c.input.formula as string, frameOf(c.input), geeOptions(c.input)) : fitOf(c.input);
    raw = c.opts;
    const u = undo(c.input);
    const fitB = c.fn === "geeglm" ? geeglm(u.formula as string, frameOf(u), geeOptions(u)) : fitOf(u);
    const j = fitA.columnNames.indexOf("x1");
    return fitA.coefficients.every((b, k) => near(k === j ? b / f : b, fitB.coefficients[k]!, 1e-6))
      && fitA.rows.every((r) => near(fitA.fittedValues[r]!, fitB.fittedValues[r]!, 1e-6));
  } catch {
    return false;
  }
}

/** rStats.js's fit of a case (the geeglm case's own options, or a follow-up's fit), on its data changed by `change` */
function fitCase(c: FuzzCase, change: (d: In) => In = (d) => d): GeeResult {
  raw = c.opts;
  const i: In = { ...c.input, data: change(c.input.data as In) };
  return c.fn === "geeglm" ? geeglm(i.formula as string, frameOf(i), geeOptions(i)) : fitOf(i);
}
/** fitCase, or undefined where rStats.js throws */
function fitOrNone(c: FuzzCase): GeeResult | undefined {
  try {
    return fitCase(c);
  } catch {
    return undefined;
  }
}
/**
 * rStats.js does not depend on the shift of x1 = 1e8 + x (the binomial cases of the offset axis): its fit of x1 - 1e8
 * (exact: Sterbenz) has the same slopes and fitted values, within 1e-6
 */
function shiftEquivariant(c: FuzzCase): boolean {
  try {
    const a = fitCase(c);
    const b = fitCase(c, (d) => ({ ...d, x1: nums(d.x1).map((v) => v - 1e8) }));
    return a.columnNames.every((n, k) => n === "(Intercept)" || near(a.coefficients[k]!, b.coefficients[k]!, 1e-6))
      && a.rows.every((r) => near(a.fittedValues[r]!, b.fittedValues[r]!, 1e-6));
  } catch {
    return false;
  }
}
/** the case agrees with R once R's warnings are taken as rStats.js's (only the warnings differ) */
function onlyWarningsDiffer(c: FuzzCase): boolean {
  raw = c.opts;
  let js: Fields;
  try {
    js = CALLS[c.fn]!.call(c.input, {});
  } catch {
    return false;
  }
  const r = CALLS[c.fn]!.prepareR!(c);
  raw = c.opts;
  return compareCall({ ...r, warnings: (js.warnings as string[] | undefined) ?? [] }, () => js).length === 0;
}
/** rStats.js's alpha of the case's fit is at its bound, +-0.99 */
function alphaAtBound(c: FuzzCase): boolean {
  try {
    return fitCase(c).alpha.some((a) => Math.abs(a) === 0.99);
  } catch {
    return false;
  }
}

/**
 * NEW-reg-59: rStats.js's fit with scale.value set to the scale R held (and scale.fix) agrees with R's: the two differ
 * only in which scale is held
 */
function agreesAtRScale(c: FuzzCase): boolean {
  const held = nums(rv(c).scale)[0];
  if (held === undefined || !(held > 0) || !Number.isFinite(held)) return false;
  raw = { ...c.opts, "scale.value": held };
  try {
    const js = CALLS.geeglm!.call(c.input, {});
    raw = { ...c.opts, "scale.value": held };
    const r = CALLS.geeglm!.prepareR!(c);
    raw = { ...c.opts, "scale.value": held };
    return compareCall({ ...r, warnings: (js.warnings as string[] | undefined) ?? [] }, () => js).length === 0;
  } catch {
    return false;
  } finally {
    raw = c.opts;
  }
}

const KNOWN: KnownFuzz[] = [
  { fn: "geeglm", when: (c) => /^no valid set of coefficients/.test(c.r.error ?? "") && fitOrNone(c) !== undefined, reason: "(1.49.2) D1013: R's glm stops (\"no valid set of coefficients has been found\"); rStats.js's glm finds the maximum from another start, where geeglm starts" },
  {
    fn: "geeglm",
    when: (c) => c.r.warnings.length === 0 && (fitOrNone(c)?.warnings ?? []).some((w) => /^geeglm did not converge in /.test(w)) && onlyWarningsDiffer(c),
    reason: "D1262 (NEW-reg-61, design): rStats.js warns \"geeglm did not converge in <maxit> iterations\" where its iterations stop at maxit (here maxit 2); geepack gives no warning however its iterations stop (experiments/check1351-p3k-geeprobe1.txt: maxit 1 to 12, no warning). The values agree (geeglm's stopping rule is geepack's since 1.35.1 P3/p3k).",
  },
  {
    fn: "geeglm",
    when: (c) => (c.opts["scale.fix"] === true || c.opts["scale.fix"] === "TRUE") && agreesAtRScale(c),
    reason: "D1263 (NEW-reg-59, r-bug, against its help page): geepack's scale.fix = TRUE holds the scale at the starting glm's Pearson moment, whatever scale.value (experiments/check1351-p3h-geeprobe3.txt); rStats.js holds scale.value (checked: rStats.js with scale.value set to the scale R held agrees with R)",
  },
  {
    fn: "geeglm",
    when: (c) => /^link "power" not available for (gaussian|binomial|poisson|Gamma) family/.test(thrownBy(c)),
    reason: "D1264 (NEW-reg-54, design, GlmOptions.link's TSDoc: { power } is quasi's only): a power link with another family is an error; R's families take any link object (power(lambda) <= 0 is the log link, which geepack fits)",
  },
  {
    fn: "geeglm",
    when: (c) => /^(variance invalid|mean\.link invalid)/.test(c.r.error ?? "") && thrownBy(c) === "",
    reason: "D1265 (NEW-reg-55, r-fails): geepack refuses the quasi families and inverse.gaussian (\"variance invalid.\") and the links it does not list (cauchit, sqrt, power(lambda) with lambda > 0: \"mean.link invalid.\"; experiments/check1351-p3h-geeprobe1.txt, -geeprobe2.txt); rStats.js fits them",
  },
  ...ALL.map((fn): KnownFuzz => ({
    fn,
    when: (c) => (has(c, "na") || has(c, "weights0")) && /^nrow\((zsca|zcor)\) and length\(y\) not match/.test(c.r.error ?? "") && thrownBy(c) === "",
    reason: "D1265 (NEW-reg-56, r-fails): geepack fails on data with a missing value (\"nrow(zsca) and length(y) not match\": its model frame drops the row, its cluster data do not; experiments/check1351-p3h-geeprobe2.txt) or a zcor of the rows given; rStats.js fits the complete rows",
  })),
  {
    fn: "geeglm",
    when: (c) => (has(c, "na") || has(c, "weights0")) && thrownBy(c) === "zcor must have one row per within-cluster pair",
    reason: "D1266 (NEW-reg-57, design): rStats.js forms the clusters from the rows used (a row with a missing value or a weight of 0 left out), so a zcor must have one row per pair of those; geepack keeps the rows of weight 0 (its values there NaN or its own)",
  },
  {
    fn: "geeglm",
    when: (c) => raw !== undefined && thrownBy(c) === "scale.value must be positive and finite",
    reason: "D0401's kind (design): a fixed scale.value at or below 0 is an error; R's geese ignores scale.value (NEW-reg-59)",
  },
  {
    fn: "geeglm",
    when: (c) => thrownBy(c) === "invalid convergence controls" && c.r.error === undefined,
    reason: "D0401's kind (design): maxit must be a positive integer (R's geese.control takes 0.5 and runs no iteration: the independence glm's coefficients)",
  },
  ...["geeglm", "summary.geeglm"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => /^(R did not return within|R's process ended without a value)/.test(c.r.error ?? ""),
    reason: "D1267 (NEW-reg-58, r-fails): geepack's compiled fit does not return (or its process ends) on extreme data (experiments/check1351-p3h-geeprobe4.txt: x1 near 1e300 with a non-identity link); the experiment stops waiting after 30 s",
  })),
  ...ALL.map((fn): KnownFuzz => ({
    fn,
    when: (c) => thrownBy(c) === "singular working information matrix" && (c.r.error !== undefined || !finite(rv(c).vcov ?? rv(c).values ?? rv(c).value) || ["separation", "constant", "smallN"].some((a) => has(c, a))),
    reason: "D0979 (design): degenerate data without a defined result (a constant response, separated data, a few rows, columns of rounding size) are an error (\"singular working information matrix\"); R returns NaN or Inf covariances or estimates where its iterations stop",
  })),
  ...ALL.filter((fn) => fn !== "QIC").map((fn): KnownFuzz => ({
    fn,
    // (narrowed in 1.35.1 P3/p3l: R's value must show the lost column, a non-finite number, or x1 be near 1e+-300;
    // it took every case of a scale axis where rStats.js is equivariant, 67 cases, with 2^-20 and no sign from R)
    when: (c) => (has(c, "scaleHuge") || has(c, "scaleTiny") || Object.values(rv(c)).some((x) => typeof x !== "boolean" && !finite(x)))
      && SCALES.some(([a]) => has(c, a)) && equivariant(c),
    reason: "D1268 (NEW-reg-60, r-inaccurate, D0654's kind): x1 near 1e300 or 1e-300 (or times 2^-20 with other axes, where R's value has a NaN or an infinity): geepack's iterations lose the column (NaN, Inf or zero covariances, estimates far off); rStats.js fits the column scaled by its power of 2 (since 1.35.1 P3b/p3h) and is equivariant (checked: the fit of x1 brought back agrees)",
  })),
  ...ALL.map((fn): KnownFuzz => ({
    fn,
    // (the 11 cases of seeds 1351001-04 that the narrowed NEW-reg-60 left: #521, #534, #539, #563, #594, #614, #668,
    // #674, #700, #718, #722 at 35c18e42 + p3l)
    when: (c) => {
      if (!(has(c, "pow2") && !has(c, "scaleHuge") && !has(c, "scaleTiny") && ["smallN", "constant", "outlier", "offset"].some((a) => has(c, a)) && equivariant(c))) return false;
      // the degenerate kinds of experiments/w147/w3/44-gee-pow2.R: alpha at rStats.js's bound, separated binomial data,
      // no convergence within maxit, or a response near 1e8 where R's starting glm does not converge
      let f: GeeResult;
      try { f = fitOf(c.input); } catch { return false; }
      return f.alpha.some((a) => Math.abs(a) === 0.99) || f.warnings.some((w) => /separated|did not converge/.test(w))
        || (has(c, "offset") && c.r.warnings.some((w) => /algorithm did not converge/.test(w)));
    },
    reason: "D1270, D0104, D1262, D1268 (UNRESOLVED-reg-6 until 1.47.0, was NEW-reg-60b): x1 times 2^-20 with a degenerate axis: geepack's results depend on x1's units there (experiments/w147/w3/44-gee-pow2.R: the same data with x1 times 2^20 give other variances, 0.8177 against 1.6e-15, or another QIC, 276.1 against 159.5), at fits that are degenerate in both: alpha at its bound with three clusters of two rows (R -1, rStats.js -0.99: D1270; #521, #534, #539, #563, #594), separated binomial data (D0104; #614, #668, #722), no convergence in 200 iterations (D1262; #718), and a Poisson response near 1e8 where R's starting glm does not converge and its Wald test has df 0 (D1268's kind; #674, #700). rStats.js is equivariant (checked: its fit of x1 brought back agrees) and its fit is one of these kinds (checked)",
  })),
  {
    fn: "geeglm",
    when: (c) => raw !== undefined && c.opts.zcor !== undefined && !["userdefined", "fixed"].includes(c.opts.corstr as string),
    reason: "D1266 (NEW-reg-62, design): rStats.js uses zcor only with the userdefined and fixed structures; geepack reads a given zcor with the others too (independence: alpha reported as zeros; exchangeable and ar1: an error unless one row per cluster; unstructured: one alpha per column; experiments/check1351-p3h-geeprobe5.txt)",
  },

  {
    fn: "geeglm",
    when: (c) => c.opts.corstr === "unstructured" && has(c, "smallN") && /^contrasts can be applied only to factors with 2 or more levels/.test(c.r.error ?? "") && thrownBy(c) === "",
    reason: "D1265 (NEW-reg-64, r-fails): geepack's unstructured structure on clusters of two rows (one pair of waves) fails (\"contrasts can be applied only to factors with 2 or more levels\"); rStats.js estimates the one correlation",
  },
  ...["summary.geeglm", "QIC"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "constant") && thrownBy(c) === "",
    reason: "D1269 (NEW-reg-63, design, D0979's kind): a constant response in the follow-up functions: the scale or the fitted means are degenerate (a constant count of 0 has no finite estimate; a constant gaussian response a scale of 0); R's Wald statistics, CIC and QICC are Inf, 0 or NaN where its iterations stop, rStats.js's where its own stop",
  })),
  ...ALL.filter((fn) => fn !== "geeglm").map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "offset") && (c.input.fit === "binom" || (c.opts.family as In | undefined)?.family === "binomial" || c.opts.family === "binomial")
      && ((/^(Model matrix is rank deficient|system is computationally singular)/.test(c.r.error ?? "") && thrownBy(c) === "") || shiftEquivariant(c)),
    reason: "D1268 (NEW-reg-65, r-fails, r-inaccurate): a binomial GEE on x1 = 1e8 + x (spread a few units): geepack's rank check refuses the model matrix (\"Model matrix is rank deficient; geeglm can not proceed\"), its Wald test's solve fails (\"system is computationally singular\") or its sandwich loses digits (#516: x1's standard error 0.0050007 against 0.0050367 of R's own fit of x1 - 1e8, experiments/check1351-p3k-geeprobe1.txt); rStats.js fits the column centred (since 1.35.1 P3/p3k) and does not depend on the shift (checked: its fit of x1 - 1e8 has the same slopes and fitted values)",
  })),
  ...ALL.filter((fn) => fn !== "vcov.geeglm").map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "offset") && c.r.warnings.includes("glm.fit: algorithm did not converge") && onlyWarningsDiffer(c),
    reason: "D1268 (NEW-reg-65, r-inaccurate): a poisson GEE on a response near 1e8: R's starting glm warns \"glm.fit: algorithm did not converge\" (its deviance changes at the rounding level of 1e8; rStats.js's glm converges, so its geeglm passes no such warning); the GEE values agree",
  })),
  ...["predict.geeglm", "anova.geeglm", "QIC"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "smallN") && alphaAtBound(c),
    reason: "D1270 (NEW-reg-66, design): rStats.js bounds the moment estimate of alpha to [-0.99, 0.99] (the working correlation stays positive definite); on three clusters of two rows the estimate reaches the bound and geepack lets alpha reach -1 or pass it (experiments/check1351-p3k-geeprobe1.txt, -geeprobe2.txt: alpha -1.0000000000000002 with covariances near 1e-26 and anova's df 0 with \"NaNs produced\"; #645's path goes past -1 and ends at +0.97), so the fits differ",
  })),
  {
    fn: "geeglm",
    when: (c) => has(c, "separation") && ((nums(rv(c).coefficients).some((v) => Math.abs(v) > 1e8) && (fitOrNone(c)?.coefficients ?? []).some((v) => Math.abs(v) > 1e8))
      || (fitOrNone(c)?.warnings ?? []).some((w) => /^glm\.fit: the linear predictor was still changing/.test(w))),
    reason: "D0743's kind (separated data: no finite estimates): both iterations diverge and stop at different points (R's coefficients near 1e21, rStats.js's near 1e10), or the starting glm stops at another point of no maximum (D0104: rStats.js's glm warns that the linear predictor was still changing) and a few GEE iterations (maxit 2) start from there",
  },
  {
    fn: "QIC",
    when: (c) => (has(c, "scaleHuge") || has(c, "scaleTiny")) && /^infinite or missing values in 'x'/.test(c.r.error ?? "") && thrownBy(c) === "",
    reason: "D1268 (r-inaccurate): x1 near 1e300 or 1e-300: geepack's covariances overflow and its QIC stops (\"infinite or missing values in 'x'\"); rStats.js takes the CIC in the orthogonal basis of the fit (1.52.1; an error of its own before)",
  },
  {
    fn: "predict.geeglm",
    when: (c) => has(c, "constant") && has(c, "scaleHuge") && nums(rv(c).value).every(Number.isNaN) && thrownBy(c) === "",
    reason: "D1268 with D1269 (r-inaccurate): x1 near 1e300 and a constant response: geepack's predictions are NaN, rStats.js's the constant",
  },
  {
    fn: "summary.geeglm",
    when: (c) => {
      if (!(has(c, "offset") && c.input.fit === "pois" && c.r.error === undefined)) return false;
      const js = nums((CALLS["summary.geeglm"]!.call(c.input, {}) as Fields).values), r = nums(rv(c).values);
      return js.length === r.length && js.every((v, k) => Math.abs(v - r[k]!) <= 2e-6 * Math.abs(r[k]!));
    },
    reason: "D1268 (rounding): a poisson response near 1e8 whose residuals are a few units: a mean near 1e8 has an error of 1.5e-8, so the scale and the variances have 6 to 7 digits in either program (checked: every value within 2e-6 of R's)",
  },
];

// (1.35.1 P3/p3k: the 9 cases outside the knowns of p3h sorted; geeglm's stopping rule, starting glm, weighted moments and
// centring of a column near 1e8 made geepack's (experiments/check1351-p3k-geeprobe1.txt, -geeprobe2.txt); the broad
// NEW-reg-61 of the rows at the default epsilon or maxit 2 narrowed to rStats.js's own warning)
describe("geeglm and its follow-up functions on covering arrays against R (fuzz1351-regression-gee)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
