// The layouts of format() for the families of results that R prints in a set form, recognised by their shape: tests,
// power calculations, fitted linear and generalized linear models, mixed models, Cox models, survival curves and
// log-rank tests, metafor's models, estimated marginal means, ARIMA fits and principal components. Each layout shows
// the family's main parts and names what it used; the generic walk adds the rest. Written for rStats.js (no ported
// code).
import { en } from "./locale.js";
import type { Block, Text } from "./ir.js";
import { columnsBlock, matrixBlock, objectTable } from "./generic.js";
import { markData } from "../internal/dataMark.js";
import { formatLevel, formatNumber, P_FLOOR } from "./number.js";
import { type Ctx, type Obj, columnTable, isBoolArray, isMatrix, isNumArray, isObj, isPName, isStrArray, namedMatrix, scalarText } from "./shape.js";
import { emmSummary as summariseGrid } from "../models/emmeans.js";
import type { EmmGrid } from "../models/emmGrid.js";
import { unreported } from "../internal/warnings.js";
import { exponentiatedMeasureLabel, shouldExponentiate } from "./exponentiation.js";

export interface Layout {
  /** Blocks before the generic rest */
  head: Block[];
  /** Blocks after it (a power calculation's note) */
  tail?: Block[];
  /** Properties the layout showed (or that are internal): not shown again */
  used: Set<string>;
  /** Show only these of the rest without `full` (the others are listed by name) */
  only?: ReadonlySet<string>;
}

export interface Family {
  name: string;
  test: (x: Obj) => boolean;
  layout: (x: Obj, ctx: Ctx) => Layout;
}

const num0 = (x: unknown): x is number => typeof x === "number";
const line = (text: Text): Block => ({ type: "line", text });
const msg = (m: string, params?: Record<string, Text>): Text => (params !== undefined ? { msg: m, params } : { msg: m });

// ---------------------------------------------------------------------------------------------------------------
// Tests (R's htest)

const htest: Family = {
  name: "htest",
  test: (x) => typeof x.pValue === "number" && typeof x.method === "string" && (typeof x.statistic === "number" || x.statistic === undefined) && !num0(x.power),
  layout(x, ctx) {
    const { num, pval } = ctx;
    const used = new Set(["method", "statistic", "statisticName", "parameter", "parameterName", "pValue", "alternative", "nullValue", "nullValueName", "confInt", "confLevel", "estimate", "estimateNames"]);
    const head: Block[] = [{ type: "title", text: { term: x.method as string } }];
    // "t = 3.327, df = 14, p-value = 0.004987"
    const parts: Text[] = [];
    // (the names are terms: R's symbols such as "t" and "X-squared" have no entry and stay; worded names such as
    // "number of successes" are translated. Several parameters are named one by one, "num df = 4, denom df = 4", as R)
    const named = (name: unknown, fallback: string, value: number): Text => ({ join: [{ term: typeof name === "string" ? name : fallback }, ` = ${num(value)}`], sep: "" });
    if (num0(x.statistic)) parts.push(named(x.statisticName, "statistic", x.statistic));
    if (num0(x.parameter)) parts.push(named(Array.isArray(x.parameterName) ? x.parameterName[0] : x.parameterName, "parameter", x.parameter));
    else if (isNumArray(x.parameter)) {
      const ps = Array.from(x.parameter);
      const names = isStrArray(x.parameterName) && x.parameterName.length === ps.length ? x.parameterName : undefined;
      if (names !== undefined) ps.forEach((v, i) => parts.push(named(names[i], "parameter", v)));
      else parts.push({ join: [{ term: typeof x.parameterName === "string" ? x.parameterName : "parameter" }, ` = ${ps.map(num).join(", ")}`], sep: "" });
    }
    // below the floor the value is "< 0.0001": "p-value < 0.0001", not "p-value = < 0.0001" (as R's "p-value < 2.2e-16")
    parts.push({ join: [{ label: "pValue" }, (x.pValue as number) < P_FLOOR ? " " : " = ", pval(x.pValue as number)], sep: "" });
    head.push(line({ join: parts, sep: ", " }));
    if (typeof x.alternative === "string") {
      const alt = x.alternative;
      if (typeof x.nullValueName === "string" && num0(x.nullValue) && Object.hasOwn(en.messages, `alternative.${alt}`)) head.push(line(msg(`alternative.${alt}`, { name: { term: x.nullValueName }, value: num(x.nullValue) })));
      // (an alternative of its own, jonckheereTest's "increasing", is named as it is: there is no sentence for it, 1.44.2)
      else if (Object.hasOwn(en.messages, `alternative.${alt}.plain`)) head.push(line(msg(`alternative.${alt}.plain`)));
      else head.push(line(msg("alternative.other.plain", { alt: { term: alt } })));
    }
    if (isNumArray(x.confInt) && x.confInt.length === 2) {
      // (equivalence's tost keeps the level of its one-sided tests, 1 - alpha; its interval is of level 1 - 2 alpha)
      const tost = num0(x.confLevel) && num0(x.epsilon) && / TOST$/.test(x.method as string);
      const level = num0(x.confLevel) ? formatLevel(tost ? 2 * x.confLevel - 1 : x.confLevel) : "95";
      // two different limits that round to the same text (a tiny interval: "1  1") get digits until they differ
      const [lo, hi] = Array.from(x.confInt);
      let ends = [num(lo!), num(hi!)];
      for (let d = ctx.o.digits + 1; ends[0] === ends[1] && lo !== hi && Number.isFinite(lo) && Number.isFinite(hi) && d <= 15; d++) ends = [formatNumber(lo!, d), formatNumber(hi!, d)];
      head.push({ type: "fields", title: msg("confInt", { level }), rows: [{ label: "", value: ends.join("  ") }] });
    }
    const est = x.estimate;
    if (num0(est) || isNumArray(est)) {
      const values = num0(est) ? [est] : Array.from(est);
      // (metabias: the coefficient and its standard error)
      const pair = values.length === 2 && x.estimateNames === undefined && /test of funnel plot asymmetry/.test(x.method as string);
      const names = isStrArray(x.estimateNames) ? x.estimateNames : typeof x.estimateNames === "string" ? [x.estimateNames] : [];
      head.push({ type: "fields", title: msg("estimates"), rows: values.map((v, i) => ({ label: names[i] !== undefined ? { term: names[i]! } : { label: pair && i === 1 ? "SE" : "estimate" }, value: num(v) })) });
    }
    return { head, used };
  },
};

/** The explanations of the properties a test's layout shows */
export function htestExplanations(x: Obj): Block {
  const shown = ["statistic", "parameter", "pValue", "alternative", "confInt", "estimate"].filter((k) => x[k] !== undefined);
  return { type: "fields", title: msg("explanations"), rows: shown.map((k) => ({ label: { label: k }, value: { explain: k, family: "htest" } })) };
}

// ---------------------------------------------------------------------------------------------------------------
// aov with Error() strata (aovSummary): the table of each stratum under its name, as R's print

const aovStrata: Family = {
  name: "aovStrata",
  test: (x) => Array.isArray(x.strata) && x.strata.length > 0 && x.strata.every((s) => isObj(s) && typeof s.stratum === "string" && isStrArray(s.colNames) && isMatrix(s.table)),
  layout(x, ctx) {
    const head = (x.strata as Obj[]).flatMap((s): Block[] => {
      const t = objectTable(s, ctx);
      return t === undefined ? [] : [{ type: "title", text: s.stratum as string }, t];
    });
    return { head, used: new Set(["strata"]) };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Power calculations (power.t.test, pwr): the method as the title, the values, then the note

const power: Family = {
  name: "power",
  test: (x) => num0(x.power) && typeof x.method === "string" && /power calculation/i.test(x.method),
  layout(x) {
    return {
      head: [{ type: "title", text: { term: x.method as string } }],
      tail: typeof x.note === "string" && x.note !== "" ? [line(msg("noteLine", { note: { term: x.note } }))] : [],
      used: new Set(["method", "note"]),
    };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Fitted linear and generalized linear models (and other fits with named coefficients)

/** The scalars a fitted model shows without `full` (the rest is listed by name) */
const MODEL_FIELDS = new Set(["dfResidual", "sigma", "rSquared", "adjRSquared", "deviance", "nullDeviance", "dfNull", "aic", "bic", "AIC", "BIC", "loglik", "logLik", "nObs", "nobs", "n", "converged", "iter", "rss", "theta", "seTheta", "twoLogLik", "scale", "dispersion", "nevent", "rsq", "logtest", "waldtest", "sctest", "sigma2"]);

function coefficientTable(x: Obj, names: readonly string[], ctx: Ctx, title: Text = msg("coefficients")): Block | undefined {
  if (isObj(x.coefTable)) {
    let ct = x.coefTable;
    // aliased coefficients (NaN) have no row in the table (as R's coef(summary(fit))): their rows put back as "NA", as
    // R prints them, so that the other rows keep their standard errors and tests (they were left out with the columns;
    // before 1.44.2 the rows showed NaN)
    const aliased = new Set<number>();
    if (isNumArray(x.coefficients) && x.coefficients.length === names.length) {
      const b = Array.from(x.coefficients);
      const kept = b.flatMap((v, i) => (Number.isNaN(v) ? [] : [i]));
      if (kept.length < names.length && Object.values(ct).some((v) => isNumArray(v) && v.length === kept.length)) {
        ct = Object.fromEntries(Object.entries(ct).map(([k, v]) => {
          if (!isNumArray(v) || v.length !== kept.length) return [k, v];
          const full = new Array<number>(names.length).fill(NaN);
          kept.forEach((i, j) => (full[i] = v[j]!));
          return [k, full];
        }));
        b.forEach((v, i) => Number.isNaN(v) && aliased.add(i));
      }
    }
    const cols = Object.keys(ct).filter((k) => isNumArray(ct[k]) && (ct[k] as ArrayLike<number>).length === names.length);
    if (cols.length > 0) {
      const t = columnsBlock(ct, cols, names.length, [...names], ctx);
      return { ...t, cells: t.cells.map((row, i) => (aliased.has(i) ? row.map(() => "NA") : row)), title };
    }
  }
  if (isNumArray(x.coefficients)) return { type: "table", title, columns: [{ label: "estimate" }], rowNames: [...names], cells: Array.from(x.coefficients, (v) => [ctx.num(v)]) };
  return undefined;
}

function formulaLines(x: Obj, used: Set<string>): Block[] {
  const out: Block[] = [];
  if (typeof x.formula === "string") {
    out.push(line(msg("formula", { formula: x.formula })));
    used.add("formula");
  }
  if (typeof x.family === "string" && typeof x.link === "string") {
    out.push(line(msg("familyLink", { family: { term: x.family }, link: { term: x.link } })));
    used.add("family").add("link");
  }
  return out;
}

const model: Family = {
  name: "model",
  test: (x) => isStrArray(x.coefNames) && (isNumArray(x.coefficients) || isObj(x.coefTable)) && !isObj(x.logtest),
  layout(x, ctx) {
    const used = new Set(["coefNames", "coefTable", "coefficients"]);
    const head = formulaLines(x, used);
    const t = coefficientTable(x, x.coefNames as string[], ctx);
    if (t !== undefined) head.push(t);
    if (isObj(x.fStatistic) && num0(x.fPValue)) {
      const f = x.fStatistic;
      head.push(line(msg("fStatistic", { value: ctx.num(f.value as number), numdf: ctx.num(f.numdf as number), dendf: ctx.num(f.dendf as number), p: ctx.pval(x.fPValue) })));
      used.add("fStatistic").add("fPValue");
    }
    return { head, used, only: MODEL_FIELDS };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Mixed models (lmer, glmer): formula, criterion, random effects, fixed effects

const mixed: Family = {
  name: "mixed",
  test: (x) => isStrArray(x.fixefNames) && isObj(x.coefTable) && Array.isArray(x.varCorr),
  layout(x, ctx) {
    const { num } = ctx;
    const used = new Set(["fixefNames", "fixef", "coefTable", "varCorr", "REML", "REMLcrit", "AIC", "BIC", "logLik", "deviance", "df"]);
    const head = formulaLines(x, used);
    if (x.REML === true && num0(x.REMLcrit)) head.push(line(msg("remlCriterion", { value: num(x.REMLcrit) })));
    const fit = ["AIC", "BIC", "logLik", "deviance", "df"].filter((k) => num0(x[k]) && !(x.REML === true && k === "deviance"));
    if (fit.length > 0) head.push({ type: "table", columns: fit.map((k) => ({ label: k })), cells: [fit.map((k) => num(x[k] as number))] });
    // random effects: group, name, variance, standard deviation (and the correlations, as R prints them)
    const rows: Text[][] = [];
    const rowNames: string[] = [];
    let corr = false;
    for (const vc of x.varCorr as unknown[]) {
      if (!isObj(vc) || !isStrArray(vc.columns) || !isNumArray(vc.sd)) continue;
      const sd = vc.sd;
      vc.columns.forEach((c, j) => {
        const cr = isMatrix(vc.corr) && j > 0 ? Array.from(vc.corr[j]!).slice(0, j).map((v) => (Number.isNaN(v) ? "NaN" : num(v))).join(" ") : "";
        if (cr !== "") corr = true;
        rowNames.push(j === 0 && typeof vc.group === "string" ? vc.group : "");
        rows.push([c, num(sd[j]! * sd[j]!), num(sd[j]!), cr]);
      });
    }
    if (num0(x.sigma) && !(typeof x.family === "string" && x.family !== "gaussian")) {
      rowNames.push("Residual");
      rows.push(["", num(x.sigma * x.sigma), num(x.sigma), ""]);
      used.add("sigma");
    }
    if (rows.length > 0) {
      const columns: Text[] = [{ label: "name" }, { label: "variance" }, { label: "stdDev" }, ...(corr ? [{ label: "corr" }] : [])];
      head.push({ type: "table", title: msg("randomEffects"), columns, rowNames, cells: rows.map((r) => (corr ? r : r.slice(0, 3))) });
    }
    const t = coefficientTable(x, x.fixefNames as string[], ctx, msg("fixedEffects"));
    if (t !== undefined) head.push(t);
    return { head, used, only: new Set(["nObs", "singular", "nAGQ", "converged"]) };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Cox models: coefficients with exp(coef), the three tests

const coxph: Family = {
  name: "coxph",
  test: (x) => isStrArray(x.coefNames) && isNumArray(x.coefficients) && isNumArray(x.se) && isObj(x.logtest),
  layout(x, ctx) {
    const { num, pval } = ctx;
    const names = x.coefNames as string[];
    const b = x.coefficients as ArrayLike<number>;
    const se = x.se as ArrayLike<number>;
    const z = isNumArray(x.z) ? x.z : undefined;
    const p = isNumArray(x.p) ? x.p : undefined;
    const used = new Set(["coefNames", "coefficients", "se", "z", "p", "stdError", "zValue", "pValue", "lower", "upper", "logtest", "waldtest", "sctest", "loglik", "score", "wald", "var", "means", "linearPredictors"]);
    const head = formulaLines(x, used);
    // (with robust standard errors z, p and the limits are theirs: shown beside se(coef), as R's print)
    const robust = x.usedRobust === true && isNumArray(x.robustSe) ? x.robustSe : undefined;
    if (robust !== undefined) used.add("robustSe").add("usedRobust");
    head.push({
      type: "table",
      columns: [{ label: "coef" }, { label: "exp(coef)" }, { label: "se(coef)" }, ...(robust !== undefined ? [{ label: "robust se" }] : []), { label: "z" }, { label: "p" }],
      rowNames: [...names],
      cells: names.map((_, i) => [num(b[i]!), num(Math.exp(b[i]!)), num(se[i]!), ...(robust !== undefined ? [num(robust[i]!)] : []), z !== undefined ? num(z[i]!) : "", p !== undefined ? pval(p[i]!) : ""]),
    });
    for (const [k, m] of [["logtest", "likelihoodRatio"], ["waldtest", "waldTest"], ["sctest", "scoreTest"]] as const) {
      const t = x[k];
      if (isObj(t) && num0(t.statistic)) head.push(line(msg(m, { value: num(t.statistic), df: num(t.df as number), p: pval(t.pValue as number) })));
    }
    if (num0(x.n) && num0(x.nevent)) {
      head.push(line(msg("nEvents", { n: num(x.n), events: num(x.nevent) })));
      used.add("n").add("nevent");
    }
    return { head, used, only: new Set(["rsq", "concordance", "iter"]) };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Multinomial logistic regression (the fit, its summary and intervals): matrices by class and term

const MULTINOM_MATRICES = ["coefficients", "se", "zValue", "pValue", "oddsRatios", "lower", "upper"] as const;

const multinom: Family = {
  name: "multinom",
  test: (x) => isStrArray(x.levels) && isStrArray(x.columnNames) && (isMatrix(x.coefficients) || isMatrix(x.lower)),
  layout(x, ctx) {
    const terms = x.columnNames as string[];
    const classes = (x.levels as string[]).slice(1);
    const head: Block[] = [];
    const used = new Set(["levels", "columnNames", "parameterNames"]);
    for (const k of MULTINOM_MATRICES) {
      const v = x[k];
      if (!isMatrix(v) || v.length !== classes.length || v[0]!.length !== terms.length) continue;
      head.push(matrixBlock(v, classes, terms, ctx, k));
      used.add(k);
    }
    return { head, used };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Maximum likelihood (mle): the covariance matrix with the names of the free parameters

const mle: Family = {
  name: "mle",
  test: (x) => isObj(x.coef) && isStrArray(x.free) && isMatrix(x.vcov) && (x.vcov as unknown[]).length === (x.free as unknown[]).length,
  layout(x, ctx) {
    const free = x.free as string[];
    return { head: [matrixBlock(x.vcov as ArrayLike<number>[], free, free, ctx, "vcov")], used: new Set(["vcov"]) };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Predicted survival curves of a Cox model: the table of medians, as R's print of survfit

const survfitCoxph: Family = {
  name: "survfitCoxph",
  test: (x) => isObj(x.fit) && isMatrix(x.surv) && isMatrix(x.median) && (x.median as ArrayLike<number>[])[0]!.length === 3,
  layout(x, ctx) {
    const median = x.median as ArrayLike<number>[];
    // one row per curve, with strata per curve and stratum (the strata of the first curve first)
    const strata = isStrArray(x.strataNames) ? x.strataNames : undefined;
    const curves = strata === undefined ? median.length : median.length / strata.length;
    const rowNames = median.map((_, i) => {
      if (strata === undefined) return String(i + 1);
      const s = strata[i % strata.length]!;
      return curves === 1 ? s : `${Math.floor(i / strata.length) + 1}, ${s}`;
    });
    // (a median or limit not reached is NA, as R prints it)
    const cells = median.map((r) => Array.from(r, (v) => (Number.isNaN(v) ? "NA" : ctx.num(v))));
    return { head: [{ type: "table", columns: [{ label: "median" }, { label: "lower" }, { label: "upper" }], rowNames, cells }], used: new Set(["median", "strataNames"]) };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Survival curves (the table of records, events and medians) and log-rank tests

const survfit: Family = {
  name: "survfit",
  test: (x) => isNumArray(x.surv) && isObj(x.table) && isStrArray((x.table as Obj).colNames),
  layout(x, ctx) {
    const t = objectTable(x.table as Obj, ctx);
    return { head: t !== undefined ? [t] : [], used: new Set(["table"]), only: new Set() };
  },
};

const survdiff: Family = {
  name: "survdiff",
  test: (x) => isNumArray(x.obs) && isNumArray(x.exp) && num0(x.chisq),
  layout(x, ctx) {
    const { num, pval } = ctx;
    const obs = x.obs as ArrayLike<number>;
    const exp = x.exp as ArrayLike<number>;
    const n = isNumArray(x.n) ? x.n : undefined;
    const v = isMatrix(x.var) ? x.var : undefined;
    const names = isStrArray(x.groups) ? x.groups : Array.from({ length: obs.length }, (_, i) => String(i + 1));
    const head: Block[] = [{
      type: "table",
      columns: ["N", "Observed", "Expected", "(O-E)^2/E", ...(v !== undefined ? ["(O-E)^2/V"] : [])].map((c) => ({ label: c })),
      rowNames: names,
      cells: names.map((_, i) => {
        const d = obs[i]! - exp[i]!;
        return [n !== undefined ? num(n[i]!) : "", num(obs[i]!), num(exp[i]!), num((d * d) / exp[i]!), ...(v !== undefined ? [num((d * d) / v[i]![i]!)] : [])];
      }),
    }];
    head.push(line(msg("chisqLine", { value: num(x.chisq as number), df: num(x.df as number), p: pval((x.pValue ?? x.pvalue) as number) })));
    return { head, used: new Set(["n", "groups", "obs", "exp", "var", "chisq", "df", "pvalue", "pValue"]), only: new Set() };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// metafor's models (rma, rma.mv, ...): the model, heterogeneity, the test of moderators and the model results

const rma: Family = {
  name: "rma",
  test: (x) => isObj(x.beta) && namedMatrix(x.beta) !== undefined && num0(x.QE) && num0(x.k),
  layout(x, ctx) {
    const { num, pval } = ctx;
    const used = new Set(["beta", "se", "zval", "pval", "ci.lb", "ci.ub", "QE", "QEp", "QM", "QMp", "tau2", "se.tau2", "I2", "H2", "R2", "k", "p", "m", "method", "test", "level"]);
    const head: Block[] = [];
    const method = typeof x.method === "string" ? x.method : "";
    const fixed = /^(FE|EE|CE)$/.test(method);
    head.push({ type: "title", text: fixed ? msg("rmaFixed", { k: num(x.k as number) }) : msg("rmaRandom", { k: num(x.k as number), method }) });
    const rows: { label: Text; value: Text }[] = [];
    if (!fixed && num0(x.tau2)) rows.push({ label: { label: "tau2" }, value: num0(x["se.tau2"]) ? `${num(x.tau2)} (SE = ${num(x["se.tau2"])})` : num(x.tau2) });
    if (!fixed && num0(x.tau2)) rows.push({ label: { label: "tau" }, value: num(Math.sqrt(x.tau2)) });
    if (num0(x.I2)) rows.push({ label: { label: "I2" }, value: `${num(x.I2)}%` });
    if (num0(x.H2)) rows.push({ label: { label: "H2" }, value: num(x.H2) });
    if (num0(x.R2)) rows.push({ label: { label: "R2" }, value: `${num(x.R2)}%` });
    if (rows.length > 0) head.push({ type: "fields", rows });
    const p = num0(x.p) ? x.p : 1;
    head.push(line(msg("heterogeneityTest", { df: num((x.k as number) - p), value: num(x.QE as number), p: pval(x.QEp as number) })));
    // (with t tests of the coefficients, test = "t" or "knha", QM is an F statistic on (m, k - p) degrees of freedom)
    const tTests = x.test === "t" || x.test === "knha";
    if (num0(x.QM) && (p > 1 || x.intercept === false)) {
      const df = num0(x.m) ? num(x.m) : num(p);
      const rest = { value: num(x.QM), p: pval(x.QMp as number) };
      const df2 = isNumArray(x.QMdf) && Number.isFinite(x.QMdf[1]!) ? x.QMdf[1]! : (x.k as number) - p;
      head.push(line(tTests ? msg("moderatorsTestF", { df1: df, df2: num(df2), ...rest }) : msg("moderatorsTest", { df, ...rest })));
    }
    const m = namedMatrix(x.beta as Obj)!;
    const col = (k: string): ArrayLike<number> | undefined => (num0(x[k]) ? [x[k] as number] : isNumArray(x[k]) ? (x[k] as ArrayLike<number>) : undefined);
    const keys = ["se", "zval", "pval", "ci.lb", "ci.ub"].filter((k) => col(k)?.length === m.rows.length);
    head.push({
      type: "table",
      title: msg("modelResults"),
      columns: [{ label: "estimate" }, ...keys.map((k) => ({ label: k === "zval" && tTests ? "tval" : k }))],
      rowNames: m.rowNames ?? m.rows.map((_, i) => String(i + 1)),
      cells: m.rows.map((r, i) => [num(r[0]!), ...keys.map((k) => (isPName(k) ? pval(col(k)![i]!) : num(col(k)![i]!)))]),
    });
    return { head, used, only: new Set() };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Estimated marginal means (a reference grid): the grid with each row's estimate and standard error

/** Columns that emmSummary makes: it refuses a grid with a variable of one of these names */
const SUMMARY_COLUMNS = new Set(["SE", "df", "null", "t.ratio", "z.ratio", "p.value", "lower.CL", "upper.CL", "asymp.LCL", "asymp.UCL"]);

/**
 * The grid with its variables of the names above (a factor "SE") renamed, for the summary the layout reads by column,
 * and the names to show
 */
function withoutNameClash(grid: EmmGrid): { grid: EmmGrid; nameOf: (k: string) => string } {
  const clash = grid.variables.map((v) => v.name).filter((k) => SUMMARY_COLUMNS.has(k) || k === grid.estName || k === grid.invLabel);
  if (clash.length === 0) return { grid, nameOf: (k) => k };
  const mark = "\u0000";
  const rename = (k: string): string => (clash.includes(k) ? k + mark : k);
  return {
    grid: {
      ...grid,
      variables: grid.variables.map((v) => ({ ...v, name: rename(v.name) })),
      grid: Object.fromEntries(Object.entries(grid.grid).map(([k, v]) => [rename(k), v])),
      by: grid.by.map(rename),
      ...(grid.labelVars !== undefined && { labelVars: grid.labelVars.map(rename) }),
    },
    nameOf: (k) => (k.endsWith(mark) ? k.slice(0, -1) : k),
  };
}

const emmGrid: Family = {
  name: "emmGrid",
  test: (x) => x.emmGrid === true && isObj(x.grid) && isMatrix(x.linfct) && isNumArray(x.bhat) && isMatrix(x.cov),
  layout(x, ctx) {
    // (the numbers are emmSummary's, without tests or intervals: offsets, non-estimable rows, the type of the grid and
    // its back-transformation, and the grid's messages and warnings, as format(emmSummary(x)) shows them; `unreported`,
    // as the grid's warnings were passed to the handler when it was made)
    const { grid, nameOf } = withoutNameClash(x as unknown as EmmGrid);
    const summary = unreported(() => summariseGrid(grid, { infer: false }));
    const data = summary.data;
    const keys = summary.columns.slice(0, summary.columns.indexOf("SE") + 1);
    const vars = keys.slice(0, -2);
    const est = data[keys[keys.length - 2]!]!;
    const n = est.length;
    // (the grid's variables are the model's names, shown as they are; "contrast" is emmeans' own)
    const columns: Text[] = [...vars.map((k): Text => (k === "contrast" ? { label: k } : nameOf(k))), keys[keys.length - 2]!, { label: "SE" }];
    const cells = Array.from({ length: n }, (_, i) => [
      ...vars.map((k) => {
        const v = data[k]![i];
        return typeof v === "number" ? ctx.num(v) : String(v);
      }),
      Number.isNaN(est[i] as number) ? "nonEst" : ctx.num(est[i] as number),
      Number.isNaN(est[i] as number) ? "" : ctx.num(data.SE![i] as number),
    ]);
    const head: Block[] = [{ type: "table", columns, cells }];
    head.push({ type: "note", developer: true, text: "Degrees of freedom, confidence intervals and tests: format(emmSummary(x))" });
    const tail: Block[] = summary.messages.length > 0 ? [{ type: "list", title: { label: "messages" }, items: summary.messages.slice() }] : [];
    return { head, tail: [...tail, ...warningBlocks(summary as unknown as Obj)], used: new Set(Object.keys(x)), only: new Set() };
  },
};

/** emmSummary and the other summaries of emmeans: the columns in their order, then the messages */
const emmSummary: Family = {
  name: "emmSummary",
  test: (x) => isStrArray(x.columns) && isObj(x.data) && columnTable(x.data) !== undefined,
  layout(x, ctx) {
    const data = x.data as Obj;
    const keys = (x.columns as string[]).filter((k) => data[k] !== undefined);
    const n = columnTable(data)!.n;
    const t = columnsBlock(data, keys, n, undefined, ctx);
    // (the grid's variables are data: a covariate "pA" is not a p-value)
    const vars = columnsBlock(markData({ ...data }), keys, n, undefined, ctx);
    // (the columns before the estimate, which precedes "SE", are the grid's variables: the model's names, shown as they
    // are, except emmeans' own "contrast")
    const se = keys.indexOf("SE");
    const columns = t.columns.map((c, j): Text => (j < se - 1 && keys[j] !== "contrast" ? keys[j]! : c));
    const cells = t.cells.map((row, i) => row.map((c, j) => (j < se - 1 ? vars.cells[i]![j]! : c)));
    return { head: [{ type: "table", columns, cells }], used: new Set(["columns", "data"]) };
  },
};

/** The standard errors of n coefficients from the covariance matrix of those estimated (mask true; all without one) */
function stdErrors(v: readonly ArrayLike<number>[], mask: unknown, n: number): number[] {
  const free = isBoolArray(mask) && mask.length === n ? mask : undefined;
  let j = 0;
  return Array.from({ length: n }, (_, i) => {
    if (free !== undefined && !free[i]) return 0;
    const k = free === undefined ? i : j++;
    return Math.sqrt(v[k]?.[k] ?? NaN);
  });
}

// ---------------------------------------------------------------------------------------------------------------
// ARIMA fits: coefficients with standard errors, sigma², log-likelihood and AIC

const arima: Family = {
  name: "arima",
  test: (x) => isNumArray(x.coef) && isStrArray(x.coefNames) && isMatrix(x.varCoef) && num0(x.sigma2),
  layout(x, ctx) {
    const { num } = ctx;
    const names = x.coefNames as string[];
    const b = x.coef as ArrayLike<number>;
    const v = x.varCoef as ArrayLike<number>[];
    const head: Block[] = [{
      type: "table",
      title: msg("coefficients"),
      columns: [...names],
      rowNames: ["coef", "s.e."],
      // (varCoef covers the coefficients estimated, `mask`; a fixed one has s.e. 0, as R's print)
      cells: [Array.from(b, num), stdErrors(v, x.mask, names.length).map(num)],
    }];
    head.push(line(msg("arimaFit", { sigma2: num(x.sigma2 as number), loglik: num(x.loglik as number), aic: num(x.aic as number) })));
    return { head, used: new Set(["coef", "coefNames", "varCoef", "mask", "sigma2", "loglik", "aic"]), only: new Set(["method", "nobs"]) };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Principal components: standard deviations, rotation

const prcomp: Family = {
  name: "prcomp",
  test: (x) => isNumArray(x.sdev) && isMatrix(x.rotation),
  layout(x, ctx) {
    const sdev = x.sdev as ArrayLike<number>;
    const rot = x.rotation as ArrayLike<number>[];
    const pcs = Array.from({ length: rot[0]!.length }, (_, j) => `PC${j + 1}`);
    const vars = isStrArray(x.varNames) && x.varNames.length === rot.length ? x.varNames : undefined;
    return {
      head: [
        { type: "fields", title: msg("standardDeviations"), rows: [{ label: "", value: Array.from(sdev, ctx.num).join("  ") }] },
        { ...matrixBlock(rot, vars, pcs, ctx), title: msg("rotation") },
      ],
      used: new Set(["sdev", "rotation", "varNames"]),
      only: new Set(["center", "scale"]),
    };
  },
};

/** The families in the order they are tried (the first that fits is used) */
// ---------------------------------------------------------------------------------------------------------------
// R's arrays: tapply's { dim, dimnames, values } and the contingency tables { counts, dim, names, levels } (xtabs,
// addmargins, propTable, marginTable): one dimension as a named row, two as a table (values in column-major order, as
// R), more as one row per cell. The dimensions' names head the table. Before 1.44.2 the level names were left out,
// and the values too past four

const rArray: Family = {
  name: "rArray",
  test: (x) => {
    const vals = x.values ?? x.counts;
    const dn = x.dimnames ?? x.levels;
    return isNumArray(x.dim) && x.dim.length > 0 && Array.isArray(dn) && dn.length === x.dim.length && Array.isArray(vals) &&
      vals.length === Array.from(x.dim).reduce((a, b) => a * b, 1) && (dn as unknown[]).every((d, i) => Array.isArray(d) && d.length === (x.dim as ArrayLike<number>)[i]);
  },
  layout(x, ctx) {
    const dim = Array.from(x.dim as ArrayLike<number>);
    const counts = x.values === undefined;
    const levels = ((x.dimnames ?? x.levels) as unknown[][]).map((d) => d.map(String));
    const vals = (x.values ?? x.counts) as unknown[];
    const dimNames = isStrArray(x.names) && x.names.length === dim.length ? x.names : undefined;
    const cell = (v: unknown): Text => (typeof v === "number" ? ctx.num(v) : v === null || v === undefined ? "" : scalarText(v, ctx));
    const used = new Set(["dim", "dimnames", "values", "counts", "levels", "names"]);
    // (the title: the dimensions' names, rows \ columns, as the corner of R's print; the data's names, not labels)
    const title = dimNames !== undefined && dimNames.some((n) => n !== "") ? { title: dim.length === 2 ? `${dimNames[0]} \\ ${dimNames[1]}` : dimNames.join(" × ") } : {};
    if (dim.length === 1) return { head: [{ type: "table", ...title, columns: levels[0]!, cells: [vals.map(cell)] }], used };
    if (dim.length === 2) {
      const [r, c] = dim as [number, number];
      return { head: [{ type: "table", ...title, columns: levels[1]!, rowNames: levels[0]!, cells: Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => cell(vals[i + j * r]))) }], used };
    }
    const rows: Text[][] = vals.map((v, k) => {
      let rest = k;
      const at = dim.map((d, a) => { const i = rest % d; rest = (rest - i) / d; return levels[a]![i]!; });
      return [...at, cell(v)];
    });
    const heads: Text[] = dim.map((_, a) => (dimNames?.[a] ? dimNames[a]! : `[${a + 1}]`));
    return { head: [{ type: "table", columns: [...heads, { label: counts ? "counts" : "value" }], cells: rows }], used };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// medpolish: the overall, row and column effects, then the residuals. Its row effects, column effects and trace can
// have one length (a 3 x 3 table and 3 iterations), and the rule of parallel columns joined them in one table as if
// they were rows of one thing (1.44.2)

const medpolish: Family = {
  name: "medpolish",
  test: (x) => num0(x.overall) && isNumArray(x.row) && isNumArray(x.col) && isMatrix(x.residuals) && isNumArray(x.trace),
  layout(x, ctx) {
    const { num } = ctx;
    const vec = (k: string): Text => Array.from(x[k] as ArrayLike<number>, num).join(", ");
    return {
      head: [
        { type: "fields", rows: [{ label: { label: "overall" }, value: num(x.overall as number) }, { label: { label: "rowEffects" }, value: vec("row") }, { label: { label: "colEffects" }, value: vec("col") }] },
        matrixBlock(x.residuals as ArrayLike<number>[], undefined, undefined, ctx, "residuals"),
      ],
      used: new Set(["overall", "row", "col", "residuals"]),
    };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// GLM summaries: named coefficient rows; covariance matrices remain available through full output

const glmSummary: Family = {
  name: "glmSummary",
  test: (x) => {
    const names = x.coefNames;
    return Array.isArray(names) && names.every((v) => typeof v === "string") &&
      isNumArray(x.estimate) && isNumArray(x.stdError) && isNumArray(x.statistic) && isNumArray(x.pValue) &&
      [x.estimate, x.stdError, x.statistic, x.pValue].every((v) => (v as ArrayLike<number>).length === names.length);
  },
  layout(x, ctx) {
    const names = x.coefNames as string[];
    const estimate = x.estimate as ArrayLike<number>;
    const se = x.stdError as ArrayLike<number>;
    const statistic = x.statistic as ArrayLike<number>;
    const p = x.pValue as ArrayLike<number>;
    const statisticName = typeof x.statisticName === "string" ? x.statisticName : "statistic";
    const head: Block[] = [{
      type: "table",
      title: msg("coefficients"),
      columns: [{ label: "estimate" }, { label: "stdError" }, { term: statisticName }, { label: "pValue" }],
      rowNames: [...names],
      cells: names.map((_, i) => [ctx.num(estimate[i]!), ctx.num(se[i]!), ctx.num(statistic[i]!), ctx.pval(p[i]!)]),
    }];
    // Older serialized GlmSummary values do not carry the fit metadata added in 1.47.0.
    if (typeof x.family === "string" && typeof x.dispersion === "number" &&
        typeof x.nullDeviance === "number" && typeof x.dfNull === "number" &&
        typeof x.deviance === "number" && typeof x.dfResidual === "number" &&
        typeof x.aic === "number" && typeof x.iter === "number") {
      const dispersionMessage = statisticName === "t value" ? "glmDispersionEstimated" :
        (x.family === "binomial" || x.family === "poisson") ? "glmDispersionFixed" : "glmDispersionGiven";
      head.push(
        line(msg(dispersionMessage, { family: String(x.family), value: ctx.num(x.dispersion) })),
        line(msg("glmDeviance", {
          null: ctx.num(x.nullDeviance), nullDf: ctx.num(x.dfNull),
          residual: ctx.num(x.deviance), residualDf: ctx.num(x.dfResidual),
        })),
        line(msg("glmAicIterations", {
          aic: Number.isNaN(x.aic) ? "NA" : ctx.num(x.aic), iter: ctx.num(x.iter),
        })),
      );
    }
    return {
      head,
      // The covariance matrices are intentionally not consumed: the generic walk keeps them out of the brief
      // display but makes them available with { full: true }.
      used: new Set(["family", "nullDeviance", "dfNull", "deviance", "aic", "iter", "dispersion", "coefNames", "estimate", "stdError", "statistic", "pValue", "statisticName", "dfResidual"]),
    };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Forecasts: point forecasts and the lower/upper interval for each requested level

const forecast: Family = {
  name: "forecast",
  test: (x) => {
    if (!isNumArray(x.mean) || !isMatrix(x.lower) || !isMatrix(x.upper) || !isNumArray(x.level)) return false;
    const mean = x.mean, lower = x.lower, upper = x.upper, level = x.level;
    return lower.length === mean.length && upper.length === mean.length &&
      lower.every((r) => r.length === level.length) && upper.every((r) => r.length === level.length);
  },
  layout(x, ctx) {
    const mean = x.mean as ArrayLike<number>;
    const lower = x.lower as ArrayLike<number>[];
    const upper = x.upper as ArrayLike<number>[];
    const levels = Array.from(x.level as ArrayLike<number>);
    const timeNames = (v: unknown): string[] | undefined =>
      (isNumArray(v) || isStrArray(v)) && v.length === mean.length ? Array.from(v, String) : undefined;
    const index = timeNames(x.time) ?? timeNames(x.index) ?? Array.from({ length: mean.length }, (_, i) => String(i + 1));
    const columns: Text[] = [{ msg: "forecastPoint" }];
    for (const level of levels) {
      const label = String(level);
      columns.push({ msg: "forecastLower", params: { level: label } }, { msg: "forecastUpper", params: { level: label } });
    }
    return {
      head: [{
        type: "table",
        columns,
        rowNames: index,
        cells: Array.from(mean, (v, i) => [ctx.num(v), ...levels.flatMap((_, j) => [ctx.num(lower[i]![j]!), ctx.num(upper[i]![j]!)])]),
      }],
      used: new Set(["mean", "lower", "upper", "level", "time", "index"]),
    };
  },
};


// ---------------------------------------------------------------------------------------------------------------
// Cumulative-incidence estimates at requested times (timepoints)

const timepoints: Family = {
  name: "timepoints",
  test: (x) => {
    if (!Array.isArray(x.curveNames) || !x.curveNames.every((v) => typeof v === "string") || !isNumArray(x.times) || !Array.isArray(x.est) || !Array.isArray(x.var)) return false;
    const rows = x.curveNames.length, cols = x.times.length;
    const matrix = (v: unknown): v is number[][] => Array.isArray(v) && v.length === rows && v.every((r) => isNumArray(r) && r.length === cols);
    return matrix(x.est) && matrix(x.var);
  },
  layout(x, ctx) {
    const names = x.curveNames as string[];
    const times = x.times as number[];
    const table = (key: "est" | "var", title: string): Block => ({
      type: "table", title: msg(title), columns: times.map(String), rowNames: [...names],
      cells: (x[key] as number[][]).map((row) => row.map((v) => Number.isNaN(v) ? "NA" : ctx.num(v))),
    });
    return {
      head: [table("est", "timepointsEstimates"), table("var", "timepointsVariances")],
      tail: warningBlocks(x),
      used: new Set(["curveNames", "times", "est", "var", "warnings"]),
    };
  },
};

const cuminc: Family = {
  name: "cuminc",
  test: (x) => Array.isArray(x.curves) && x.curves.every((c) => isObj(c) && typeof c.name === "string" &&
    isNumArray(c.time) && isNumArray(c.est) && isNumArray(c.var) && c.time.length === c.est.length && c.time.length === c.var.length),
  layout(x, ctx) {
    const curves = x.curves as Obj[];
    const tests = Array.isArray(x.tests) ? x.tests.filter(isObj) : [];
    const head: Block[] = [];
    if (tests.length) head.push({ type: "table", title: msg("cumincTests"),
      columns: [{ label: "statistic" }, { label: "pValue" }, { label: "df" }],
      rowNames: tests.map((t) => String(t.cause ?? "")),
      cells: tests.map((t) => [ctx.num(t.stat as number), ctx.pval(t.pValue as number), ctx.num(t.df as number)]) });
    const times = [...new Set(curves.flatMap((c) => Array.from(c.time as ArrayLike<number>).filter((t) => t !== 0)))].sort((a,b) => a-b);
    const names = curves.map((c) => String(c.name));
    for (const [key, title] of [["est","cumincEstimates"],["var","cumincVariances"]] as const) {
      head.push({ type: "table", title: msg(title), columns: times.map(String), rowNames: names,
        cells: curves.map((c) => { const at = new Map(Array.from(c.time as ArrayLike<number>, (t,i) => [t,i]));
          return times.map((t) => { const i=at.get(t); return i===undefined ? "" : ctx.num((c[key] as ArrayLike<number>)[i]!); }); }) });
    }
    return { head, tail: warningBlocks(x), used: new Set(["curves","tests","warnings"]) };
  },
};

const metaSubgroup: Family = {
  name: "metaSubgroup",
  test: (x) => {
    const levels = x.levels;
    return isStrArray(levels) &&
      ["k.w","TE.common.w","seTE.common.w","lower.common.w","upper.common.w","TE.random.w","seTE.random.w","lower.random.w","upper.random.w","Q.w","I2.w","tau2.w"]
        .every((k) => isNumArray(x[k]) && (x[k] as ArrayLike<number>).length === levels.length) &&
      num0(x["Q.b.common"]) && num0(x["Q.b.random"]);
  },
  layout(x, ctx) {
    const levels=x.levels as string[];
    const measure=measureLabel(x,ctx);
    const ratio=backtransforms(x,ctx);
    const trans=(v:number)=>ratio?Math.exp(v):v;
    const ci=(lo:number,hi:number)=>`[${ctx.num(trans(lo))}; ${ctx.num(trans(hi))}]`;
    const common:Block={type:"table",title:msg("subgroupCommon"),
      columns:[{label:"k"},{term:measure},{label:"confInt"},{label:"Q"},{label:"I2"}],
      rowNames:[...levels],cells:levels.map((_,i)=>[
        ctx.num((x["k.w"] as ArrayLike<number>)[i]!),
        ctx.num(trans((x["TE.common.w"] as ArrayLike<number>)[i]!)),
        ci((x["lower.common.w"] as ArrayLike<number>)[i]!, (x["upper.common.w"] as ArrayLike<number>)[i]!),
        ctx.num((x["Q.w"] as ArrayLike<number>)[i]!),
        `${ctx.num(100*(x["I2.w"] as ArrayLike<number>)[i]!)}%`,
      ])};
    const random:Block={type:"table",title:msg("subgroupRandom"),
      columns:[{label:"k"},{term:measure},{label:"confInt"},{label:"tau2"},{label:"tau"}],
      rowNames:[...levels],cells:levels.map((_,i)=>[
        ctx.num((x["k.w"] as ArrayLike<number>)[i]!),
        ctx.num(trans((x["TE.random.w"] as ArrayLike<number>)[i]!)),
        ci((x["lower.random.w"] as ArrayLike<number>)[i]!, (x["upper.random.w"] as ArrayLike<number>)[i]!),
        ctx.num((x["tau2.w"] as ArrayLike<number>)[i]!),
        ctx.num(Math.sqrt((x["tau2.w"] as ArrayLike<number>)[i]!)),
      ])};
    return {head:[
      common,random,
      {type:"table",title:msg("subgroupTests"),columns:[{label:"statistic"},{label:"df"},{label:"pValue"}],
       rowNames:[msg("subgroupBetweenCommon"),msg("subgroupWithinCommon"),msg("subgroupBetweenRandom")],
       cells:[
        [ctx.num(x["Q.b.common"] as number),ctx.num(x["df.Q.b"] as number),ctx.pval(x["pval.Q.b.common"] as number)],
        [ctx.num(x["Q.w.common"] as number),ctx.num(x["df.Q.w"] as number),ctx.pval(x["pval.Q.w.common"] as number)],
        [ctx.num(x["Q.b.random"] as number),ctx.num(x["df.Q.b"] as number),ctx.pval(x["pval.Q.b.random"] as number)],
       ]},
    ],tail:warningBlocks(x),used:new Set(Object.keys(x))};
  },
};

function measureLabel(x: Obj, ctx: Ctx): string {
  ctx.exponentiateUsed = true;
  return exponentiatedMeasureLabel(typeof x.sm === "string" ? x.sm : undefined, ctx.o.exponentiate);
}
function backtransforms(x: Obj, ctx: Ctx): boolean {
  ctx.exponentiateUsed = true;
  return shouldExponentiate(typeof x.sm === "string" ? x.sm : undefined, ctx.o.exponentiate);
}

// Network meta-analysis (netmeta, netsplit; 1.48.0, rStats Studio's feedback on 1.47.0): their layout stays the generic
// one, on a copy with the estimates and their limits exponentiated where `exponentiate` says so (the standard errors,
// z and p as they are), as netmeta's print, summary and netsplit with backtransf (experiments/w148/b9/03-netmeta-
// backtransf.txt: OR 0.8092 [0.6833; 0.9583] for exp(-0.2117)). The input contrasts TE stay on their scale, as
// summary.netmeta's "Original data".
const isTreatmentMatrix = (v: unknown): v is Obj & { values: number[][] } => isObj(v) && isStrArray(v.rows) && isStrArray(v.cols) && isMatrix(v.values);
const NETMETA_EFFECTS = ["TE.common", "lower.common", "upper.common", "TE.random", "lower.random", "upper.random", "lower.predict", "upper.predict", "TE.direct.common", "TE.direct.random"];
const NETSPLIT_PARTS = ["direct.random", "indirect.random", "compare.random", "direct.common", "indirect.common", "compare.common"];
const isNetmeta = (x: Obj): boolean => isStrArray(x.trts) && num0(x.k) && NETMETA_EFFECTS.every((k) => isTreatmentMatrix(x[k]));
const isNetsplit = (x: Obj): boolean => NETSPLIT_PARTS.every((k) => isObj(x[k]) && isStrArray((x[k] as Obj).comparison) && isNumArray((x[k] as Obj).TE));

/** A netmeta or netsplit result on the scale `exponentiate` gives, labelled with its measure; undefined for any other value */
export function networkOnScale(x: Obj, ctx: Ctx): Obj | undefined {
  const net = isNetmeta(x);
  if (!net && !isNetsplit(x)) return undefined;
  const sm = typeof x.sm === "string" && x.sm !== "" ? x.sm : undefined;
  const ratio = backtransforms({ sm }, ctx);
  const label = measureLabel({ sm }, ctx);
  // (the measure first, as netmeta prints it in its column heads: "OR", "lnOR" with never, "exp(TE)" for a fit without
  // sm exponentiated; a fit without sm on its scale shows none)
  const shown = sm !== undefined || ratio;
  const { sm: _sm, ...rest } = x;
  const out: Obj = shown ? { sm: label, ...rest } : rest;
  if (!ratio) return out;
  const exp = (v: ArrayLike<number>): number[] => Array.from(v, Math.exp);
  if (net) for (const k of NETMETA_EFFECTS) { const m = x[k] as Obj & { values: number[][] }; out[k] = { ...m, values: m.values.map(exp) }; }
  else for (const k of NETSPLIT_PARTS) {
    const p = x[k] as Obj;
    out[k] = { ...p, TE: exp(p.TE as ArrayLike<number>), lower: exp(p.lower as ArrayLike<number>), upper: exp(p.upper as ArrayLike<number>) };
  }
  return out;
}

function warningBlocks(x: Obj): Block[] {
  const warnings=Array.isArray(x.warnings)?x.warnings.filter((w):w is string=>typeof w==="string" && w!==""):[];
  return warnings.length?[{type:"list",title:{label:"warnings"},items:warnings}]:[];
}

function metaSummary(x: Obj, ctx: Ctx): Block[] {
  const ratio = backtransforms(x,ctx);
  const trans = (v: number): number => ratio ? Math.exp(v) : v;
  const measure = measureLabel(x,ctx);
  const pooled = ["common", "random"] as const;
  const rows = pooled.filter((p) => num0(x[`TE.${p}`]) && num0(x[`lower.${p}`]) && num0(x[`upper.${p}`]));
  const head: Block[] = [];
  if (num0(x.k)) head.push(line(msg("numberStudies", { k: ctx.num(x.k) })));
  const het = [x["tau2"],x["lower.tau2"],x["upper.tau2"],x["tau"],x["lower.tau"],x["upper.tau"],x["I2"],x["lower.I2"],x["upper.I2"],x["H"],x["lower.H"],x["upper.H"]];
  // the estimates are shown also when an interval is NaN (every meta-analysis of two studies)
  if (["tau2", "tau", "I2", "H"].every((k) => typeof x[k] === "number" && Number.isFinite(x[k])) && het.every((v) => typeof v === "number")) {
    const ci = (lo: number, hi: number, scale = 1, unit = ""): string => (Number.isNaN(lo) && Number.isNaN(hi) ? "" : `[${ctx.num(scale * lo)}${unit}; ${ctx.num(scale * hi)}${unit}]`);
    head.push({type:"table",title:msg("heterogeneity"),columns:[{label:"estimate"},{label:"confInt"}],
      rowNames:[{label:"tau2"},{label:"tau"},{label:"I2"},{label:"H"}],
      cells:[
        [ctx.num(x.tau2 as number),ci(x["lower.tau2"] as number, x["upper.tau2"] as number)],
        [ctx.num(x.tau as number),ci(x["lower.tau"] as number, x["upper.tau"] as number)],
        [`${ctx.num(100*(x.I2 as number))}%`,ci(x["lower.I2"] as number, x["upper.I2"] as number, 100, "%")],
        [ctx.num(x.H as number),ci(x["lower.H"] as number, x["upper.H"] as number)],
      ]});
  }
  if ([x["Q"],x["df.Q"],x["pval.Q"]].every((v) => typeof v === "number" && Number.isFinite(v))) {
    head.push(line(msg("metaHeterogeneityTest", { df: ctx.num(x["df.Q"] as number), value: ctx.num(x.Q as number), p: ctx.pval(x["pval.Q"] as number) })));
  }
  const hasPrediction = [x["seTE.predict"], x["lower.predict"], x["upper.predict"]].every((v) => typeof v === "number" && Number.isFinite(v));
  if (rows.length || hasPrediction) {
    const pooledRows = rows.map((p) => ({
      name: msg(p === "common" ? "commonEffectModel" : "randomEffectsModel"),
      effect: ctx.num(trans(x[`TE.${p}`] as number)),
      se: typeof x[`seTE.${p}`] === "number" ? ctx.num(x[`seTE.${p}`] as number) : "",
      interval: `[${ctx.num(trans(x[`lower.${p}`] as number))}; ${ctx.num(trans(x[`upper.${p}`] as number))}]`,
      statistic: typeof x[`statistic.${p}`] === "number" ? ctx.num(x[`statistic.${p}`] as number) : "",
      pValue: typeof x[`pval.${p}`] === "number" ? ctx.pval(x[`pval.${p}`] as number) : "",
    }));
    if (hasPrediction) pooledRows.push({
      name: msg("prediction"),
      effect: "",
      se: ctx.num(x["seTE.predict"] as number),
      interval: `[${ctx.num(trans(x["lower.predict"] as number))}; ${ctx.num(trans(x["upper.predict"] as number))}]`,
      statistic: "",
      pValue: "",
    });
    head.push({ type: "table", title: msg("pooledEstimates"),
      columns: [{ term: measure }, { label: "SE" }, { label: "confInt" }, { label: "statistic" }, { label: "pValue" }],
      rowNames: pooledRows.map((r) => r.name),
      cells: pooledRows.map((r) => [r.effect, r.se, r.interval, r.statistic, r.pValue]) });
  }
  const effects = x.TE, standardErrors = x.seTE, studyLabels = x.studlab;
  if (isNumArray(effects) && isNumArray(standardErrors)) {
    const labels = isStrArray(studyLabels) && studyLabels.length === effects.length ? studyLabels : Array.from(effects, (_, i) => String(i + 1));
    const wc = isNumArray(x["w.common"]) && x["w.common"].length === effects.length ? x["w.common"] : undefined;
    const wr = isNumArray(x["w.random"]) && x["w.random"].length === effects.length ? x["w.random"] : undefined;
    // meta prints the normalized percentage weights (%W), not the raw inverse-variance weights retained in the result.
    const weightPercentages = (weights: ArrayLike<number>): string[] => {
      let max = 0;
      for (const value of Array.from(weights)) if (Number.isFinite(value) && value > max) max = value;
      let total = 0;
      if (max > 0) for (const value of Array.from(weights)) if (Number.isFinite(value) && value > 0) total += value / max;
      return Array.from(weights, (value) => (!(max > 0) || !Number.isFinite(value) || !(total > 0)
        ? ctx.num(value) : `${ctx.num(100 * (value / max) / total)}%`));
    };
    const wcPercent = wc ? weightPercentages(wc) : undefined;
    const wrPercent = wr ? weightPercentages(wr) : undefined;
    const columns: Text[] = [{ term: measure }, { label: "SE" }, ...(wc ? [{ label: "w.common" }] : []), ...(wr ? [{ label: "w.random" }] : [])];
    head.push({ type: "table", title: msg("studyEstimates"),
      columns,
      rowNames: [...labels],
      cells: Array.from(effects, (v, i) => [ctx.num(trans(v)), ctx.num(standardErrors[i]!), ...(wcPercent ? [wcPercent[i]!] : []), ...(wrPercent ? [wrPercent[i]!] : [])]) });
  }
  const details: { label: Text; value: Text }[] = [];
  if (typeof x.methodTau === "string") details.push({ label: { label: "methodTau" }, value: { term: x.methodTau } });
  if (typeof x.methodRandomCi === "string") details.push({ label: { label: "methodRandomCi" }, value: { term: x.methodRandomCi } });
  if (typeof x.methodTauCi === "string") details.push({ label: { label: "methodTauCi" }, value: { term: x.methodTauCi } });
  if (typeof x.levelMa === "number") details.push({ label: { label: "levelMa" }, value: ctx.num(x.levelMa) });
  if (details.length) head.push({ type: "fields", title: msg("metaMethods"), rows: details });
  return head;
}

const meta: Family = {
  name: "meta",
  test: (x) => num0(x.k) && isNumArray(x.TE) && isNumArray(x.seTE) &&
    num0(x["TE.common"]) && num0(x["TE.random"]) && num0(x["lower.common"]) && num0(x["upper.common"]),
  layout(x, ctx) {
    return { head: metaSummary(x, ctx), tail: warningBlocks(x), used: new Set(Object.keys(x)) };
  },
};

const metaInfluence: Family = {
  name: "metaInfluence",
  test: (x) => {
    const studyLabels = x.studlab;
    return (x.action === "omit" || x.action === "add") && isStrArray(studyLabels) && ["TE","seTE","lower","upper","pval","tau2","I2"].every((k) =>
      isNumArray(x[k]) && (x[k] as ArrayLike<number>).length === studyLabels.length);
  },
  layout(x, ctx) {
    const names=x.studlab as string[];
    const hasK=isNumArray(x.k) && (x.k as ArrayLike<number>).length===names.length &&
      Array.from(x.k as ArrayLike<number>).every((v)=>Number.isInteger(v)&&v>=0);
    const measure=measureLabel(x,ctx);
    const ratio=backtransforms(x,ctx);
    const trans=(v:number)=>ratio?Math.exp(v):v;
    return { head:[{type:"table",columns:[{term:measure},{label:"stdError"},{label:"confInt"},{label:"pValue"},{label:"tau2"},{label:"tau"},{label:"I2"}],
      rowNames:names.map((name,i)=>x.action==="omit"?msg("omittingStudy",{study:name}):hasK?msg("addingStudy",{study:name,k:ctx.num((x.k as ArrayLike<number>)[i]!)}):msg("addingStudyNoK",{study:name})),
      cells:names.map((_,i)=>{const tau2=(x.tau2 as ArrayLike<number>)[i]!,i2=(x.I2 as ArrayLike<number>)[i]!;const k=hasK?(x.k as ArrayLike<number>)[i]:undefined;const showHet=k===undefined||k>=2;return [ctx.num(trans((x.TE as ArrayLike<number>)[i]!)),ctx.num((x.seTE as ArrayLike<number>)[i]!),
        `[${ctx.num(trans((x.lower as ArrayLike<number>)[i]!))}; ${ctx.num(trans((x.upper as ArrayLike<number>)[i]!))}]`,ctx.pval((x.pval as ArrayLike<number>)[i]!),showHet?ctx.num(tau2):".",showHet?ctx.num(Math.sqrt(tau2)):".",showHet?`${ctx.num(100*i2)}%`:"." ];})}],
      tail:warningBlocks(x),used:new Set(Object.keys(x))};
  },
};

const trimfill: Family = {
  name:"trimfill",
  test:(x)=>num0(x.k0) && (x.side==="left" || x.side==="right") && isObj(x.meta) &&
    isNumArray(x.TE) && isNumArray(x.seTE) && isBoolArray(x.filled),
  layout(x,ctx) {
    const summary=metaSummary(x.meta as Obj,ctx);
    const first=summary[0]?.type==="line"?[summary[0]]:[];
    const rest=first.length?summary.slice(1):summary;
    return {head:[...first,line(msg("trimfillNote",{k0:ctx.num(x.k0 as number),side:{label:String(x.side)}})),...rest],
      tail:warningBlocks(x),used:new Set(Object.keys(x))};
  },
};

export const FAMILIES: readonly Family[] = [power, htest, aovStrata, glmSummary, forecast, timepoints, cuminc, metaSubgroup, trimfill, metaInfluence, meta, mixed, multinom, mle, coxph, survfitCoxph, survfit, survdiff, rma, emmGrid, emmSummary, arima, prcomp, rArray, medpolish, model];
