// Reference grids for estimated marginal means (1.23.0): the model of an lm, aov, glm, lmer or glmer fit as emmeans
// sees it (coefficients, their covariance, the degrees of freedom, the link and the response transformation, the
// model matrix of new rows), and the reference grid of R's ref_grid (the factors at their levels, the covariates
// reduced, `at`, `cov.keep`, `nuisance`, `offset`).
//
// Written for rStats.js (no ported code) from oracle/emmeans-behaviour.md (log 0-6) and emmeans' documentation
// (ref_grid, emmeans; R. V. Lenth, emmeans: Estimated Marginal Means, aka Least-Squares Means).
// generated: na-normalize.mjs (import)
import { subsetOf } from "./wholeData.js";
import { nameSource } from "./formulaExpr.js";
import { naOptions } from "../internal/missing.js";
import { median } from "../internal/denseHelpers.js";
import { chol2invColumns } from "../internal/scaledInverse.js";
import { ldexp } from "../internal/summary.js";
import { deparseFormula, parseFormula, splitBarTerms } from "./formula.js";
import { exprVariables } from "./formulaExpr.js";
import { formulaInfoOf, predictionMatrix } from "./formulaPredict.js";
import { familyOf, glmSummary, scaledView } from "./glm.js";
import { glmerInternals } from "./glmer.js";
import { rowValues } from "./glmerStructure.js";
import { fixedPartDesign } from "./mixedStructure.js";
import { kenwardRoger } from "./kenwardRoger.js";
import { lm, predict as lmPredict, qrWeightExponent } from "./lm.js";
import { lmerInternals } from "./lmer.js";
import { lmerSatterthwaite, tTestOf } from "./lmerTest.js";
import { mixedFixedRows } from "./mixedPredict.js";
import { compareCodePoints, modelFrame } from "./modelFrame.js";
import { columnScale, rowBasis } from "./emmLinalg.js";
import { covarianceOfDesign, designBasis, ILL_CONDITIONED } from "./designBasis.js";
import { NO_NULL, nullBasisOf, stackedNullBasis, symInv } from "./emmEstimable.js";
import { jacobianCovariance, ordinalLinkName, ordinalParts, ordinalRowsFor, ORDINAL_MODES } from "./emmOrdinal.js";
import { linkCdf, linkLogDensity } from "./clmCore.js";
/**
 * The cache of the model of a fit, kept with the fit (attachState: the model holds functions; a fit of another module
 * gets no field of its own)
 */
const MODEL = "emmModel";
export const COV_BASIS = "covBasis";
/** The model of a fit (cached with the fit; `fn` is that of this call, not of the one that made the model: 1.49.3) */
export function emmModelOf(fn, fit) {
    const cached = typeof fit === "object" && fit !== null ? stateOf(fit, MODEL) : undefined;
    if (cached !== undefined)
        return cached.fn === fn ? cached : { ...cached, fn };
    const m = buildModel(fn, fit);
    attachState(fit, MODEL, m);
    return m;
}
/** Whether an object is a reference grid (or a result of emmeans or contrast) */
export const isEmmGrid = (x) => typeof x === "object" && x !== null && x.emmGrid === true;
function buildModel(fn, fit) {
    if (typeof fit !== "object" || fit === null)
        throw new TypeError(`${fn}: the first argument must be a fitted model (lm, aov, glm, lmer or glmer)`);
    const f = fit;
    const op = ordinalParts(fit);
    if (op !== undefined)
        return ordinalModel(fn, op);
    if ("REML" in f && "theta" in f && "fixef" in f)
        return mixedModel(fn, fit, false);
    if ("nAGQ" in f && "fixef" in f)
        return mixedModel(fn, fit, true);
    // metafor's fits prepared by emmprep (1.27.0)
    if ("emmprep" in f && f.emmprep === true)
        return rmaModel(fn, fit);
    const info = formulaInfoOf(fit);
    // Cox models (1.26.0): coxph from a formula, coxme
    if (info !== undefined && info.data !== undefined && info.rows !== undefined && "nevent" in f && "coefNames" in f && ("varCorr" in f || "logtest" in f)) {
        return coxModel(fn, fit, info, "varCorr" in f);
    }
    if (info === undefined || info.data === undefined || info.rows === undefined) {
        throw new TypeError(`${fn}: the fit must be an lm, aov, glm, lmer or glmer fit from a formula (a copy of an lmer or glmer fit is not one)`);
    }
    if ("linearPredictors" in f && "family" in f)
        return glmModel(fn, fit, info);
    if ("responseNames" in f && "residualSSP" in f)
        return manovaModel(fn, fit, info);
    if ("coefNames" in f && "aov" in f)
        return lmModel(fn, fit, info);
    throw new TypeError(`${fn}: the fit must be an lm, aov, glm, lmer or glmer fit from a formula`);
}
/**
 * The model of a meta-analysis fit prepared by emmprep: the moderators' formula and data, the coefficients and their
 * covariance, df Inf (z) or the fit's (t), the back-transformation of the measure (log for ratios, logit for log odds)
 */
function rmaModel(fn, o) {
    const info = formulaInfoOf(o.fit);
    if (info === undefined || info.data === undefined || info.rows === undefined)
        throw new TypeError(`${fn}: the fit's moderators must be a formula with data (and no redundant predictors)`);
    const p = o.beta.length;
    if (info.colNames.length !== p)
        throw new TypeError(`${fn}: the fit's coefficients do not match its formula's model matrix`);
    const data = dataAtRows(info.data, info.rows);
    const link = o.transform === "log" ? linkTransform("log", Math.exp, Math.exp)
        : o.transform === "logit" ? linkTransform("logit", (e) => 1 / (1 + Math.exp(-e)), (e) => { const q = Math.exp(-Math.abs(e)); return q / ((1 + q) * (1 + q)); }) : undefined;
    const cov = o.vb.map((r) => r.slice());
    const covExp = new Array(p).fill(0);
    return {
        kind: "rma", fn, bhat: o.beta.slice(), coefNames: info.colNames, cov, covExp, sd: 1, nullBasis: NO_NULL, data, rhs: info.rhs,
        rowsOf: (nd) => predictionMatrix(info, nd), staticOffset: 0,
        df: (rows) => rows.map(() => o.df), covFor: () => ({ cov, sd: 1, covExp }),
        ...(link === undefined ? {} : { link }),
        invLabel: "response", terms: termsOf(info.rhs, termLabelsOf(info.rhs, data)), sigma: o.sigma, xlevels: info.xlevels,
    };
}
/** The case weights of the rows a coxme fit used, if it has any */
function coxmeWeights(fit) {
    const given = fit.formulaParts?.options.weights;
    if (given === undefined || fit.rows === undefined)
        return undefined;
    const data = fit.formulaParts.data;
    const n = typeof given === "string" ? (data[given]?.length ?? 0) : given.length;
    const all = rowValues(given, data, n, "weights");
    return fit.rows.map((i) => all[i]);
}
/**
 * The model of a Cox fit (1.26.0): the linear predictor without an intercept on the log hazard-ratio scale (the link
 * log, df Inf). coxph's rows are those of the model matrix; coxme's are centred at the fit's means, as emmeans' (log
 * 7.5)
 */
function coxModel(fn, fit, info, centred) {
    if (fit.frailty !== undefined)
        throw new TypeError(`${fn}: a coxph fit with a frailty term is not supported (use coxme)`);
    const p = fit.coefficients.length;
    // (the variance in units when the fit has it: covariates of 1e±300 give variances outside the doubles)
    const units = fit.varUnits;
    const cov = units?.unit ?? (centred ? fit.vcov : fit.var).map((r) => r.map((v) => (Number.isFinite(v) ? v : 0)));
    const covExp = units?.exp ?? new Array(p).fill(0);
    const ic = info.colNames.indexOf("(Intercept)");
    const keep = info.colNames.map((_, j) => j).filter((j) => j !== ic);
    if (keep.length !== p)
        throw new TypeError(`${fn}: the fit's columns do not match its formula (strata() in an interaction is not supported)`);
    const data = dataAtRows(info.data, info.rows);
    const aliased = fit.coefficients.map((b) => Number.isNaN(b));
    // a dependence among the columns may need a constant (A2 + B2 - A2:B2 = 1 with an empty cell), which the baseline
    // hazard absorbs: with aliased columns the constant is a column of the model, its coefficient 0 without variance, so
    // that the rows of a mean carry it and estimability is that of the model with an intercept
    const constant = aliased.some(Boolean) ? [1] : [];
    const rowsOf = (nd) => {
        const r = predictionMatrix(info, nd);
        return { x: r.x.map((row) => [...constant, ...keep.map((j, k) => row[j] - (centred ? fit.means[k] : 0))]), offset: r.offset };
    };
    const link = linkTransform("log", Math.exp, Math.exp);
    const pad = (v, zero) => [...constant.map(() => zero), ...v];
    const covAll = constant.length === 0 ? cov : [new Array(p + 1).fill(0), ...cov.map((r) => [0, ...r])];
    // (nearly collinear covariates: the covariance in the orthogonal basis of the fit, which rowsCovariance uses)
    if (units?.basis !== undefined) {
        const wide = (m, corner) => constant.length === 0 ? m.map((r) => r.slice()) : [[corner, ...new Array(p).fill(0)], ...m.map((r) => [0, ...r])];
        attachState(covAll, COV_BASIS, { r: wide(units.basis.r, 1), unit: wide(units.basis.unit, 0) });
    }
    const exps = pad(covExp, 0);
    // the weights of the rows used (the grid's frequencies are of the cases): coxph keeps them with the rows used, coxme
    // the data and the option as given (an array or a column name), its `rows` the rows of that data
    const weights = fit.residualInputs?.options?.weights ?? coxmeWeights(fit);
    return {
        kind: "cox",
        fn,
        bhat: pad(fit.coefficients.map((b) => (Number.isNaN(b) ? 0 : b)), 0),
        coefNames: pad(fit.coefNames, "(Intercept)"),
        cov: covAll,
        covExp: exps,
        sd: 1,
        nullBasis: aliased.some(Boolean) ? nullBasisOf(rowsOf(data).x, [false, ...aliased]) : NO_NULL,
        data,
        ...(weights === undefined || weights.length !== info.rows.length ? {} : { rowWeights: [...weights] }),
        rhs: info.rhs,
        rowsOf,
        staticOffset: 0,
        df: (rows) => rows.map(() => Infinity),
        covFor: () => ({ cov: covAll, sd: 1, covExp: exps }),
        ...(link === undefined ? {} : { link }),
        invLabel: "response",
        terms: termsOf(info.rhs, termLabelsOf(info.rhs, data)).filter((t) => !/^strata\(/.test(t.label)),
        sigma: NaN,
        xlevels: info.xlevels,
    };
}
/** The model of an ordinal fit (clm, clmm, polr): asymptotic (df Inf); the grid is made by the mode (buildGrid) */
function ordinalModel(fn, op) {
    const { info, bhat, coefNames, cov, covExp, data, rhs, terms, xlevels, weights, rows } = op;
    return {
        ...(weights === undefined || weights.length !== rows.length ? {} : { rowWeights: [...weights] }),
        kind: "ordinal", bhat, coefNames, cov, covExp, sd: 1, nullBasis: NO_NULL, data, rhs,
        rowsOf: (nd) => { const r = info.rows(nd); return { x: r.x, offset: r.offset }; },
        staticOffset: 0,
        df: (rows) => rows.map(() => Infinity),
        covFor: () => ({ cov, sd: 1, covExp }),
        invLabel: "cum.prob", terms, sigma: NaN, fn, ordinal: info, xlevels,
    };
}
/** The rows of a model matrix that the fit uses: those of positive weight */
const weighted = (x, w) => (w === undefined ? x : x.filter((_, i) => w[i] > 0));
/** The data at the rows used */
function dataAtRows(data, rows) {
    return Object.fromEntries(Object.entries(data).map(([k, col]) => [k, col instanceof Float64Array ? Float64Array.from(rows, (i) => col[i]) : rows.map((i) => col[i])]));
}
/**
 * The unscaled covariance (R'R)⁻¹ of a pivoted QR of rank r, in the original column order (aliased: 0), as the
 * matrix and the column exponents: (R'R)⁻¹_ab = cov_ab 2^(−e_a − e_b) (`shift`: the weights' exponent of lm, even)
 */
function unscaledFromQR(qrm, pivot, rank, p, shift) {
    const R = qrm.slice(0, rank).map((row) => row.slice(0, rank));
    const { inv, e } = rank > 0 ? chol2invColumns(R) : { inv: [], e: [] };
    const cov = Array.from({ length: p }, () => new Array(p).fill(0));
    const covExp = new Array(p).fill(0);
    // the factor itself is kept with the matrix, and rowsCovariance takes the variance of l'b as |R^-T l|^2: the entries
    // of the inverse can be 1e14 times the variance of a mean (a covariate near 1e6 with a spread of 0.1), and l' V l
    // then has 2 digits (1.52.1, given#2400032896; D1110). The pivoting only moves the aliased columns to the end, so
    // that the factor is upper triangular in the original order too; an aliased column has the variance 0
    const r = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_b, j) => (i === j ? 1 : 0)));
    const unit = Array.from({ length: p }, () => new Array(p).fill(0));
    for (let a = 0; a < rank; a++) {
        covExp[pivot[a]] = e[a] + shift / 2;
        unit[pivot[a]][pivot[a]] = 1;
        for (let b = 0; b < rank; b++) {
            cov[pivot[a]][pivot[b]] = inv[a][b];
            r[pivot[a]][pivot[b]] = b < a ? 0 : ldexp(R[a][b], -e[b]);
        }
    }
    if (pivot.slice(0, rank).every((v, k) => k === 0 || v > pivot[k - 1]))
        attachState(cov, COV_BASIS, { r, unit });
    return { cov, covExp };
}
/** The terms of a fit's fixed part: labels and the data variables of each */
function termsOf(rhs, labels) {
    const varsByLabel = new Map();
    const walk = (n) => {
        if (n.type === "var")
            varsByLabel.set(n.name, n.expr === undefined ? [n.name] : exprVariables(n.expr));
        else if (n.type === "binary") {
            walk(n.left);
            walk(n.right);
        }
        else if (n.type === "unary" || n.type === "paren" || n.type === "Error")
            walk(n.arg);
    };
    walk(rhs);
    return labels.map((label) => {
        const vars = [];
        for (const part of label.split(":"))
            for (const v of varsByLabel.get(part) ?? [part])
                if (!vars.includes(v))
                    vars.push(v);
        return { label, variables: vars };
    });
}
/** The base of log(y, base) written as a number or as exp(number); undefined for anything else */
function constantBase(e) {
    let v;
    if (e.t === "paren")
        return constantBase(e.arg);
    if (e.t === "num")
        v = e.v;
    else if (e.t === "call" && e.fn === "exp" && e.args.length === 1 && e.args[0].value.t === "num")
        v = Math.exp(e.args[0].value.v);
    return v !== undefined && v > 0 && v !== 1 && Number.isFinite(v) ? v : undefined;
}
/** A response transformation of the formula's left-hand side (log(y), sqrt(y), log(y + c), ...), log 3.6 */
function responseTransformOf(e) {
    if (e === undefined || e.t !== "call")
        return undefined;
    const name = e.fn;
    const args = e.args.map((a) => a.value);
    let arg = args[0];
    if (arg === undefined)
        return undefined;
    while (arg.t === "paren")
        arg = arg.arg;
    // the constant added inside: y + c (or c + y)
    let c = 0;
    if (arg.t !== "name") {
        if (arg.t === "bin" && (arg.op === "+" || arg.op === "-")) {
            const [l, r] = [arg.l, arg.r];
            if (l.t === "name" && r.t === "num")
                c = arg.op === "+" ? r.v : -r.v;
            else if (r.t === "name" && l.t === "num" && arg.op === "+")
                c = l.v;
            else if (name !== "I")
                return undefined;
        }
        else if (name !== "I")
            return undefined;
    }
    const shifted = (base) => (c === 0 ? base : `${base}(mu ${c > 0 ? "+" : "-"} ${Math.abs(c)})`);
    // the back-transformation of a logarithm of base b: b^x - c, its derivatives (ln b)^k b^x
    const logOf = (base) => {
        const label = base === Math.E ? "log" : base === 2 ? "log2" : base === 10 ? "log10" : `log(base ${base})`;
        const ln = base === Math.E ? 1 : base === 2 ? Math.LN2 : base === 10 ? Math.LN10 : Math.log(base);
        const pow = base === Math.E ? Math.exp : (x) => base ** x;
        return {
            name: c === 0 ? label : shifted(label), linkinv: (x) => pow(x) - c, muEta: (x) => ln * pow(x),
            d2: (x) => ln ** 2 * pow(x), d3: (x) => ln ** 3 * pow(x), ...(c === 0 ? { ratio: "ratio" } : {}), logBase: base,
        };
    };
    switch (name) {
        case "log": {
            if (args.length === 1)
                return logOf(Math.E);
            const base = args.length === 2 ? constantBase(args[1]) : undefined;
            return base === undefined ? undefined : logOf(base);
        }
        case "log2":
            return logOf(2);
        case "log10":
            return logOf(10);
        case "log1p":
            if (c !== 0)
                return undefined;
            return { name: "log1p", linkinv: (x) => Math.expm1(x), muEta: (x) => Math.exp(x), d2: Math.exp, d3: Math.exp };
        case "sqrt":
            // (R's inverse of the sqrt transformation is max(0, x)^2: 0 below 0, with derivative and bias adjustment 0 there;
            // at the kink 0 its second derivative, a central difference, is 1, the mean of the two sides, so a bias-adjusted
            // 0 is sigma^2 / 2: experiments/check1351-emmixed-sqrtneg1.R, -null1.R)
            return {
                name: c === 0 ? "sqrt" : shifted("sqrt"), linkinv: (x) => (x > 0 ? x * x : x <= 0 ? 0 : NaN) - c,
                muEta: (x) => (x > 0 ? 2 * x : x <= 0 ? 0 : NaN), d2: (x) => (x > 0 ? 2 : x === 0 ? 1 : x < 0 ? 0 : NaN), d3: () => 0,
            };
        case "exp":
            if (c !== 0)
                return undefined;
            return { name: "exp", linkinv: (x) => Math.log(x), muEta: (x) => 1 / x, d2: (x) => -1 / (x * x), d3: (x) => 2 / (x * x * x) };
        case "I":
            return { name: "identity", linkinv: (x) => x, muEta: () => 1, d2: () => 0, d3: () => 0 };
        default:
            return undefined;
    }
}
/** A glm or glmer link as a transformation */
function linkTransform(name, linkinv, muEta) {
    if (name === "identity")
        return undefined;
    const t = { name, linkinv, muEta };
    if (name === "log") {
        t.ratio = "ratio";
        t.logInv = (e) => e;
        t.dLogInv = () => 1;
    }
    if (name === "logit") {
        t.ratio = "odds.ratio";
        // log μ = −log(1 + e^−η), d log μ / dη = 1 − μ = plogis(−η)
        t.logInv = (e) => (e > 0 ? -Math.log1p(Math.exp(-e)) : e - Math.log1p(Math.exp(e)));
        t.dLogInv = (e) => (e > 0 ? Math.exp(-e) / (1 + Math.exp(-e)) : 1 / (1 + Math.exp(e)));
        t.logitInv = (e) => e;
        t.dLogitInv = () => 1;
    }
    if (name === "inverse" || name === "1/mu^2")
        t.decreasing = true;
    const d = LINK_DERIVATIVES[name];
    if (d !== undefined) {
        t.d2 = d[0];
        t.d3 = d[1];
    }
    return t;
}
const dnorm01 = (x) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
/** logistic(η) and 1 − logistic(η) without cancellation */
const logistic2 = (e) => {
    const q = Math.exp(-Math.abs(e));
    return e >= 0 ? [1 / (1 + q), q / (1 + q)] : [q / (1 + q), 1 / (1 + q)];
};
/** The derivatives of a named link's inverse (regrid's new scales) */
export function linkDerivatives(name) {
    const d = LINK_DERIVATIVES[name];
    return { d2: d[0], d3: d[1] };
}
/** The second and third derivatives of the inverse links (the bias adjustment, 1.35.0) */
const LINK_DERIVATIVES = {
    log: [Math.exp, Math.exp],
    logit: [
        (e) => {
            const [p, q] = logistic2(e);
            return p * q * (q - p);
        },
        (e) => {
            const [p, q] = logistic2(e);
            return p * q * (1 - 6 * p * q);
        },
    ],
    probit: [(e) => -e * dnorm01(e), (e) => (e * e - 1) * dnorm01(e)],
    cauchit: [(e) => (-2 * e) / (Math.PI * (1 + e * e) ** 2), (e) => (6 * e * e - 2) / (Math.PI * (1 + e * e) ** 3)],
    cloglog: [
        (e) => Math.exp(e - Math.exp(e)) * (1 - Math.exp(e)),
        (e) => Math.exp(e - Math.exp(e)) * ((1 - Math.exp(e)) ** 2 - Math.exp(e)),
    ],
    inverse: [(e) => 2 / (e * e * e), (e) => -6 / (e * e * e * e)],
    "1/mu^2": [(e) => 0.75 * e ** -2.5, (e) => -1.875 * e ** -3.5],
    sqrt: [() => 2, () => 0],
};
function labelOfFamily(family) {
    if (family === "binomial" || family === "quasibinomial")
        return "prob";
    if (family === "poisson" || family === "quasipoisson")
        return "rate";
    return "response";
}
function parsedRhs(formula, mixed, cbind = mixed) {
    const parsed = parseFormula(formula, false, mixed, cbind);
    const rhs = mixed ? splitBarTerms(parsed.rhs).fixed : parsed.rhs;
    return { rhs: rhs ?? { type: "num", value: 1, text: "1" }, responseExpr: parsed.responseExpr };
}
/**
 * A multivariate linear model (manova fit, R's mlm): the coefficients stacked by response, their covariance
 * Σ ⊗ (X'X)⁻¹ with Σ the residual covariance, the df the residual df (log 6)
 */
function manovaModel(fn, fit, info) {
    const data = dataAtRows(info.data, info.rows);
    const X = predictionMatrix(info, data).x;
    const p = X[0]?.length ?? 0;
    const k = fit.responseNames.length;
    const scales = Array.from({ length: p }, (_, j) => columnScale(X.map((r) => r[j])));
    const Xs = X.map((r) => r.map((v, j) => v / scales[j]));
    // aliased columns (NaN coefficients of a rank-deficient design, as with nested factors): left out of the inverse,
    // their coefficients 0 and the estimability checked with the null basis, as for lm
    const aliased = Array.from({ length: p }, (_, a) => Number.isNaN(fit.coefficients[a][0]));
    const keep = aliased.map((al, a) => (al ? -1 : a)).filter((a) => a >= 0);
    // (nearly collinear columns, a year and its square: from their orthogonal basis, as X'X has lost half of the digits)
    const own = designBasis(Xs.map((r) => keep.map((a) => r[a])));
    const invK = own.smallest < ILL_CONDITIONED && own.aliased.size === 0
        ? covarianceOfDesign(own.r, keep.map((_, i) => keep.map((_b, j) => (i === j ? 1 / X.length : 0))))
        : symInv(keep.map((a) => keep.map((b) => Xs.reduce((s, r) => s + r[a] * r[b], 0))));
    // ((X'X)⁻¹ in the units of the scaled columns, the scales (powers of 2) as the grid's covExp: unscaled, a covariate
    // of 1e-300 overflowed the inverse; 1.35.1, fuzz1351-emmeans-new)
    const inv = Array.from({ length: p }, () => new Array(p).fill(0));
    keep.forEach((a, i) => keep.forEach((b, j) => {
        inv[a][b] = invK[i][j];
    }));
    const covExp = Array.from({ length: k * p }, (_, i) => Math.log2(scales[i % p]));
    const df = fit.residualDf;
    const sigma = fit.residualSSP.map((r) => r.map((v) => v / df));
    const cov = Array.from({ length: k * p }, (_, i) => Array.from({ length: k * p }, (_, j) => sigma[Math.floor(i / p)][Math.floor(j / p)] * inv[i % p][j % p]));
    const bhat = [];
    for (let j = 0; j < k; j++)
        for (let a = 0; a < p; a++)
            bhat.push(aliased[a] ? 0 : fit.coefficients[a][j]);
    let nullBasis = NO_NULL;
    if (aliased.some(Boolean)) {
        // (the null basis of each response's block)
        nullBasis = stackedNullBasis(nullBasisOf(X, aliased), k);
    }
    const coefNames = fit.responseNames.flatMap((r) => fit.coefficientNames.map((c) => `${r}:${c}`));
    return {
        kind: "lm",
        fn,
        bhat,
        coefNames,
        cov,
        covExp,
        sd: 1,
        nullBasis,
        data,
        rhs: info.rhs,
        rowsOf: (nd) => predictionMatrix(info, nd),
        staticOffset: 0,
        df: (rows) => rows.map(() => df),
        covFor: () => ({ cov, sd: 1, covExp }),
        invLabel: "response",
        terms: termsOf(info.rhs, fit.termNames),
        sigma: NaN,
        responses: [...fit.responseNames],
        xlevels: info.xlevels,
    };
}
function lmModel(fn, fit, info) {
    const p = fit.coefNames.length;
    const aliased = fit.coefficients.map((b) => Number.isNaN(b));
    const shift = qrWeightExponent(fit.qr);
    const { cov, covExp } = unscaledFromQR(fit.qr.qr, fit.qr.pivot, fit.rank, p, shift);
    const { responseExpr } = parsedRhs(fit.formula, false);
    const data = dataAtRows(info.data, info.rows);
    const df = fit.dfResidual;
    return {
        kind: "lm",
        fn,
        bhat: fit.coefficients.map((b) => (Number.isNaN(b) ? 0 : b)),
        coefNames: fit.coefNames,
        cov,
        covExp,
        sd: fit.sigma,
        nullBasis: aliased.some(Boolean) ? nullBasisOf(weighted(fit.x, fit.weights), aliased) : NO_NULL,
        data,
        ...(fit.weights === undefined ? {} : { rowWeights: fit.weights }),
        rhs: info.rhs,
        rowsOf: (nd) => predictionMatrix(info, nd),
        staticOffset: 0,
        df: (rows) => rows.map(() => df),
        covFor: () => ({ cov, sd: fit.sigma, covExp }),
        ...(responseTransformOf(responseExpr) === undefined ? {} : { responseTransform: responseTransformOf(responseExpr) }),
        invLabel: "response",
        terms: termsOf(info.rhs, fit.termLabels),
        sigma: fit.sigma,
        xlevels: info.xlevels,
    };
}
function glmModel(fn, fit, info) {
    const p = fit.coefficients.length;
    const aliased = fit.coefficients.map((b) => Number.isNaN(b));
    const sum = unreported(() => glmSummary(fit));
    // the unscaled covariance with its column exponents kept apart, as lm's (1.35.0, BUG-emmeans-1: summary's
    // covUnscaled, the entries times 2^(−e_a − e_b), overflowed for a covariate times 1e−300, so that the standard
    // errors were NaN or Infinity); from the decomposition of the fit that summary uses (scaledView: the same columns,
    // a response divided by a power of 2, whose scale is in summary's dispersion)
    const scaled = scaledView(fit).fit;
    const { cov, covExp } = scaled.qr === undefined ? { cov: Array.from({ length: p }, () => new Array(p).fill(0)), covExp: new Array(p).fill(0) } : unscaledFromQR(scaled.qr.qr, scaled.qr.pivot, scaled.rank, p, 0);
    const sd = Math.sqrt(sum.dispersion);
    const fam = familyOf(fit);
    const { responseExpr } = parsedRhs(fit.formula, false, true);
    const data = dataAtRows(info.data, info.rows);
    // the df: the residual df for gaussian and Gamma, Inf for the others (log 3.5: quasipoisson too)
    // (log 7.1: inverse.gaussian and quasibinomial Inf too)
    const tFamily = fit.family === "gaussian" || fit.family === "Gamma";
    const df = tFamily ? fit.dfResidual : Infinity;
    // the offset of the fit that is not an offset() term: the fit's offset minus the formula's offsets at its rows
    const formulaOffset = predictionMatrix(info, data).offset;
    const total = fit.model.offset;
    let staticOffset = 0;
    const rowOffsets = total.map((o, i) => o - (formulaOffset[i] ?? 0));
    if (total.length > 0) {
        // (over the rows of positive weight, as the covariates' means: 1.49.2)
        let s = 0, count = 0;
        rowOffsets.forEach((v, i) => { if (fit.priorWeights[i] !== 0) {
            s += v;
            count++;
        } });
        staticOffset = count > 0 ? s / count : 0;
    }
    const link = linkTransform(fit.link, (e) => fam.linkinv(e), (e) => fam.muEta(e));
    const rt = responseTransformOf(responseExpr);
    return {
        kind: "glm",
        fn,
        bhat: fit.coefficients.map((b) => (Number.isNaN(b) ? 0 : b)),
        coefNames: fit.model.columnNames,
        cov,
        covExp,
        sd,
        nullBasis: aliased.some(Boolean) ? nullBasisOf(weighted(fit.model.x, fit.priorWeights), aliased) : NO_NULL,
        data,
        ...(fit.priorWeights.length === (Object.values(data)[0]?.length ?? -1) ? { rowWeights: fit.priorWeights } : {}),
        rhs: info.rhs,
        rowsOf: (nd) => predictionMatrix(info, nd),
        staticOffset,
        ...(fit.model.hasOffset ? { rowOffsets } : {}),
        df: (rows) => rows.map(() => df),
        covFor: () => ({ cov, sd, covExp }),
        ...(link === undefined ? {} : { link }),
        ...(rt === undefined ? {} : { responseTransform: rt }),
        invLabel: labelOfFamily(fit.family),
        terms: termsOf(info.rhs, termLabelsOf(info.rhs, data)),
        // (R's sigma(fit) for the gaussian family, the bias adjustment's default; NA for the others, as R: log135 1.6)
        sigma: fit.family === "gaussian" ? sd : NaN,
        xlevels: info.xlevels,
    };
}
/** The term labels of a right-hand side (from the design of the fit's data) */
function termLabelsOf(rhs, data) {
    const d = modelTerms(rhs, data);
    return d;
}
import { termsOf as formulaTerms } from "./formula.js";
import { unreported } from "../internal/warnings.js";
import { attachState, stateOf } from "../internal/fitState.js";
import { maxOf, minOf } from "../internal/extremes.js";
import { inheritUsage } from "../internal/dataUsage.js";
// Generated by `node scripts/option-keys.mjs --write` from the option types; do not edit (begin)
import { checkOptions, notOptions, checkOptionChoice } from "../internal/checkOptions.js";
const REF_GRID_KEYS = /* @__PURE__ */ new Set([
    "at", "covReduce", "covKeep", "nuisance", "wtNuis", "offset", "lmerDf", "df", "type", "regrid", "multName", "mode",
    "rescale", "nesting", "sigma", "biasAdjust", "multLevs", "counterfactuals",
]);
const REF_GRID_WT_NUIS_VALUES = ["equal", "proportional"];
const REF_GRID_LMER_DF_VALUES = ["asymptotic", "kenward-roger", "satterthwaite"];
const REF_GRID_TYPE_VALUES = ["link", "response"];
// Generated by `node scripts/option-keys.mjs --write` (end)
function modelTerms(rhs, data) {
    const t = formulaTerms({ response: undefined, rhs }, Object.keys(data), rhs);
    return t.termLabels;
}
function mixedModel(fn, fit, generalised) {
    const internals = generalised ? glmerInternals(fit) : lmerInternals(fit);
    const s = internals.structure;
    const data = subsetOf(dataAtRows(internals.snapshot, s.rows), internals.snapshot);
    const { rhs, responseExpr } = parsedRhs(fit.formula, true);
    const p = fit.fixefNames.length;
    // the covariance as σ² × C (lmer) or 1 × vcov (glmer)
    const sigma = generalised ? 1 : fit.sigma;
    const sd = sigma;
    // (a glmer fit on an orthogonal basis of nearly collinear columns: the covariance there, which rowsCovariance uses)
    const onBasis = generalised ? internals.fixedBasis : undefined;
    const cov = fit.vcov.map((r) => r.map((v) => v / (sd * sd)));
    if (onBasis !== undefined)
        attachState(cov, COV_BASIS, { r: onBasis.r, unit: onBasis.vcov });
    const lfit = fit;
    let krCache;
    const kr = () => (krCache ??= unreported(() => kenwardRoger(lfit)));
    const df = (rows, method = "kenward-roger") => {
        if (generalised || method === "asymptotic")
            return rows.map(() => Infinity);
        if (method === "kenward-roger")
            return rows.map((r) => (r.every((v) => v === 0) ? NaN : kr().ddf([r])));
        const sat = lmerSatterthwaite(lfit);
        return rows.map((r) => (r.every((v) => v === 0) ? NaN : tTestOf(sat, r, 0).df));
    };
    const zeroExp = new Array(p).fill(0);
    const covFor = (method = "kenward-roger") => {
        if (generalised || method !== "kenward-roger")
            return { cov, sd, covExp: zeroExp };
        return { cov: kr().vcovAdj.map((r) => r.map((v) => v / (sd * sd))), sd, covExp: zeroExp };
    };
    let link;
    let invLabel = "response";
    if (generalised) {
        const g = fit;
        const fam = glmerInternals(g).structure.family;
        link = linkTransform(g.link, (e) => fam.linkinv(e), (e) => fam.muEta(e));
        invLabel = labelOfFamily(g.family);
    }
    const rt = responseTransformOf(responseExpr);
    // the prior weights of the rows used, which the grid's frequencies sum, as lm's and glm's (glmer: after the family
    // has read the response, so that the trials of cbind() count)
    const priorWeights = generalised ? internals.structure.weights : internals.weights;
    // the fit's factor levels, from its fixed part's design with its `levels` option, as its predictions (experiments/debug144-log.md E1)
    const levelOpt = internals.options.levels;
    const fd = fixedPartDesign(fit.formula, data, levelOpt === undefined ? {} : { levels: levelOpt }, generalised).fixedDesign;
    const xlevels = {};
    fd.terms.variables.forEach((v, i) => {
        const fv = fd.frame.variables[i];
        if (i !== fd.terms.response && fv?.kind === "factor")
            xlevels[v] = fv.levels;
    });
    // glmer's and lmer's offset argument: an array enters the grid as its mean, as glm's; a column name is read from the
    // grid's rows, filled with the column's mean when the grid does not have it (experiments/debug144-log.md E2, E3; lmer
    // 1.48.0, as emmeans: experiments/w148/b3/02-lmer-weights-downstream.txt)
    const givenOffset = internals.options.offset;
    let staticOffset = 0;
    let rowOffsets;
    let offsetColumn;
    let offsetMean = 0;
    if (givenOffset !== undefined) {
        const nAll = Object.values(internals.snapshot)[0]?.length ?? 0;
        const all = rowValues(givenOffset, internals.snapshot, nAll, "offset");
        // (over the rows of positive weight, as the covariates' means: 1.49.2)
        let sum = 0, count = 0;
        s.rows.forEach((row, i) => { if (priorWeights?.[i] !== 0) {
            sum += all[row];
            count++;
        } });
        const mean = count > 0 ? sum / count : 0;
        if (typeof givenOffset === "string") {
            offsetColumn = givenOffset;
            offsetMean = mean;
        }
        else {
            staticOffset = mean;
            rowOffsets = s.rows.map((i) => all[i]);
        }
    }
    const fixedRows = (nd) => {
        if (offsetColumn === undefined || Object.hasOwn(nd, offsetColumn))
            return mixedFixedRows(fit, generalised, nd);
        const nRows = Object.values(nd)[0]?.length ?? 0;
        return mixedFixedRows(fit, generalised, { ...nd, [offsetColumn]: new Array(nRows).fill(offsetMean) });
    };
    // A fit that dropped columns of X (rank deficiency): the model in all the columns, the dropped ones with coefficient
    // 0 and variance 0, and the null basis of X (the estimability of the grid's rows, as lm's: a cell of y ~ A * B + (1 |
    // S) without data is not estimable; 1.34.1, BUG-emmixed-13: it got the prediction of the kept columns)
    const probe = s.messages.some((m) => m.includes("rank deficient")) ? fixedRows(data) : undefined;
    const pf = probe?.fullNames.length ?? p;
    if (probe !== undefined && pf > p) {
        const keptIdx = probe.kept;
        const aliased = probe.fullNames.map((_, j) => !keptIdx.includes(j));
        const widen = (v) => {
            const out = new Array(pf).fill(0);
            keptIdx.forEach((j, k) => {
                out[j] = v[k];
            });
            return out;
        };
        const widenCov = (c) => {
            const out = Array.from({ length: pf }, () => new Array(pf).fill(0));
            keptIdx.forEach((a, i) => keptIdx.forEach((b, j) => {
                out[a][b] = c[i][j];
            }));
            return out;
        };
        const widenAll = (c) => {
            const out = widenCov(c);
            const own = stateOf(c, COV_BASIS);
            if (own !== undefined) {
                const r = widenCov(own.r);
                aliased.forEach((a, j) => a && (r[j][j] = 1));
                attachState(out, COV_BASIS, { r, unit: widenCov(own.unit) });
            }
            return out;
        };
        const narrow = (r) => keptIdx.map((j) => r[j]);
        const fullExp = new Array(pf).fill(0);
        return {
            ...mixedModelParts(),
            bhat: widen(fit.fixef),
            coefNames: [...probe.fullNames],
            cov: widenAll(cov),
            covExp: fullExp,
            // (the rows of positive weight, `data` being those of the fit: a column is dropped for them)
            nullBasis: nullBasisOf(priorWeights?.length === probe.xFull.length ? weighted(probe.xFull, [...priorWeights]) : probe.xFull, aliased),
            rowsOf: (nd) => {
                const r = fixedRows(nd);
                return { x: r.xFull, offset: r.offset };
            },
            df: (rows, method) => df(rows.map(narrow), method),
            covFor: (method) => {
                const c = covFor(method);
                return { cov: widenAll(c.cov), sd: c.sd, covExp: fullExp };
            },
        };
    }
    return {
        ...mixedModelParts(),
        bhat: [...fit.fixef],
        coefNames: fit.fixefNames,
        cov,
        covExp: zeroExp,
        nullBasis: NO_NULL,
        rowsOf: (nd) => fixedRows(nd),
        df,
        covFor,
    };
    /** The parts of the model that do not depend on the columns */
    function mixedModelParts() {
        return {
            kind: generalised ? "glmer" : "lmer",
            fn,
            sd,
            data,
            ...(priorWeights === undefined || priorWeights.length !== s.rows.length ? {} : { rowWeights: [...priorWeights] }),
            rhs,
            staticOffset,
            ...(rowOffsets === undefined ? {} : { rowOffsets }),
            ...(link === undefined ? {} : { link }),
            ...(rt === undefined ? {} : { responseTransform: rt }),
            invLabel,
            terms: termsOf(rhs, s.xTermLabels),
            sigma: generalised ? NaN : fit.sigma,
            xlevels,
        };
    }
}
/** The place of a value among a variable's levels (0 for one level: a predicted covariate has other values in the grid) */
export const levelIndex = (v, value) => (v.levels.length === 1 ? 0 : v.levels.indexOf(value));
/** The variables of a right-hand side's terms (the data variables inside calls), in order of appearance */
export function gridVariables(rhs) {
    const out = [];
    const add = (name, factorCall) => {
        const e = out.find((v) => v.name === name);
        if (e === undefined)
            out.push({ name, factorCall });
        else if (factorCall)
            e.factorCall = true;
    };
    const walk = (n) => {
        if (n.type === "var") {
            if (n.expr === undefined)
                add(n.name, false);
            else {
                const isFactor = n.expr.t === "call" && (n.expr.fn === "factor" || n.expr.fn === "as.factor" || n.expr.fn === "ordered");
                for (const v of exprVariables(n.expr))
                    add(v, isFactor);
            }
        }
        else if (n.type === "binary") {
            walk(n.left);
            if (n.op !== "^")
                walk(n.right);
        }
        else if (n.type === "unary" || n.type === "paren" || n.type === "Error")
            walk(n.arg);
    };
    walk(rhs);
    return out;
}
/** The mean with a correction pass (accurate for values with a large common part) */
export function accurateMean(x) {
    const n = x.length;
    if (n === 0)
        return NaN;
    // the mean of x / 2^k (no overflow of the sum), then the mean of the residuals
    const top = maxOf(x.map(Math.abs));
    const k = Number.isFinite(top) && top > 2 ** 1000 ? Math.ceil(Math.log2(top)) - 1000 : 0;
    let s = 0;
    for (const v of x)
        s += ldexp(v, -k);
    let m = s / n;
    let r = 0;
    for (const v of x)
        r += ldexp(v, -k) - m;
    m += r / n;
    return ldexp(m, k);
}
function reduce(name, values, how) {
    if (typeof how === "function") {
        const r = how(values);
        return Array.isArray(r) ? r : [r];
    }
    if (how === "mean")
        return [accurateMean(values)];
    if (how === "median")
        return [median(values)];
    if (how === "range")
        return [minOf(values), maxOf(values)];
    throw new RangeError(`invalid covReduce for '${name}': ${String(how)}`);
}
/** The levels of a factor variable of the data (as the fit's model frame orders them) */
function factorLevels(data, name, fitLevels) {
    const mf = modelFrame(data, [name], {});
    const v = mf.variables[0];
    // (the levels present, in the fit's order, e.g. its `levels` option: experiments/debug144-log.md E1)
    if (v.kind === "factor" && fitLevels !== undefined)
        return [...fitLevels.filter((l) => v.levels.includes(l)), ...v.levels.filter((l) => !fitLevels.includes(l))];
    if (v.kind === "factor")
        return v.levels;
    // a numeric variable kept as a factor (cov.keep, factor()): its distinct values, increasing, or in the order of the
    // fit's levels option (1.46.0), as R's factor(x, levels = ...)
    const present = [...new Set(Array.from(data[name], (x) => x).filter((x) => x !== null && !Number.isNaN(x)))].sort((a, b) => a - b).map(String);
    return fitLevels === undefined ? present : [...fitLevels.filter((l) => present.includes(l)), ...present.filter((l) => !fitLevels.includes(l))];
}
const isNumericColumn = (col) => {
    if (col instanceof Float64Array)
        return true;
    return col.every((v) => v === null || typeof v === "number");
};
/**
 * The reference grid of a fitted model: every combination of the levels of its factors with its covariates reduced
 * (by default to their means over the rows of positive weight; a covariate with at most two distinct values is kept as a factor), as R's
 * `ref_grid(fit)`. The rows are ordered with the first variable varying fastest; `weights` are the frequencies of the
 * rows' factor combinations in the data. Summaries give R's `prediction` (see {@link emmSummary}). Equivalent to `emmeans::ref_grid()` in R.
 *
 * @param fit A fitted model from a formula (lm, aov, glm, manova, lmer, glmer, clm, clmm, polr, coxph or coxme) or
 *   the result of {@link emmprep} (the object returned, not a copy).
 * @param options See {@link RefGridOptions}.
 * @returns The grid.
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10], g: ["a", "a", "b", "b", "c", "c"], x: [1, 2, 1, 3, 2, 4] };
 * const rg = refGrid(lm("y ~ g + x", d));
 * rg.grid; // { g: ["a", "b", "c"], x: [2.1667, 2.1667, 2.1667] }
 * ```
 *
 * @category Estimated marginal means
 */
export function refGrid(fit, options = {}) {
    if (options === null || (typeof options !== "object" && options !== undefined) || arguments[2] instanceof Set)
        options = notOptions(options, arguments, "refGrid", ["covKeep", "covReduce", "biasAdjust"]); // generated: option-keys.mjs
    checkOptions(options, REF_GRID_KEYS, "refGrid"); // generated: option-keys.mjs
    checkOptionChoice(options, "wtNuis", REF_GRID_WT_NUIS_VALUES, "refGrid"); // generated: option-keys.mjs
    checkOptionChoice(options, "lmerDf", REF_GRID_LMER_DF_VALUES, "refGrid", []); // generated: option-keys.mjs
    checkOptionChoice(options, "type", REF_GRID_TYPE_VALUES, "refGrid", []); // generated: option-keys.mjs
    options = naOptions(options, ["rescale"]); // generated: na-normalize.mjs
    const g = buildGrid("refGrid", fit, options);
    REFERENCE_GRIDS.add(g);
    return inheritUsage(g, [fit]);
}
/**
 * @internal The grids returned by refGrid (and regrid of them), whose summaries show neither intervals nor tests by
 * default, as R's `summary(ref_grid(fit))` (1.35.1, check1351 emmixed log)
 */
export const REFERENCE_GRIDS = /* @__PURE__ */ new WeakSet();
/**
 * regrid() of src/models/emmeans.ts, which sets it when it is loaded (internal: buildGrid's `regrid` option, without
 * an import cycle between the two modules, which changed the order in which the type checker resolves their option
 * types)
 */
export const gridHooks = {};
/** The `warnings` of the fit a grid is made from (none when it has no such array) */
function fitWarnings(fit) {
    const w = fit.warnings;
    return Array.isArray(w) ? [...new Set(w.filter((m) => typeof m === "string"))] : [];
}
/** The reference grid (see refGrid); `fn` names the caller in messages */
export function buildGrid(fn, fit, options, extra = {}) {
    const fitted = emmModelOf(fn, fit);
    const data = fitted.data;
    // (T and F in a call, scale(x, F), are the constants where the data have no such column)
    const isConstant = (v) => (v === "T" || v === "F") && !Object.hasOwn(data, v);
    const model = fitted.terms.some((t) => t.variables.some(isConstant))
        ? { ...fitted, terms: fitted.terms.map((t) => ({ ...t, variables: t.variables.filter((v) => !isConstant(v)) })) }
        : fitted;
    const ord = model.ordinal;
    if (ord === undefined && (options.mode !== undefined || options.rescale !== undefined))
        throw new RangeError(`${fn}: 'mode' and 'rescale' are for ordinal fits (clm, clmm, polr)`);
    const mode = options.mode ?? "latent";
    if (ord !== undefined && !ORDINAL_MODES.includes(mode))
        throw new RangeError(`${fn}: 'mode' should be one of ${ORDINAL_MODES.map((m) => `"${m}"`).join(", ")}`);
    if (ord !== undefined && mode === "scale" && ord.scaleRhs === undefined)
        throw new RangeError(`${fn}: mode "scale" needs a clm fit with a scale model`);
    const rescale = options.rescale ?? [0, 1];
    if (rescale.length !== 2 || !rescale.every((v) => Number.isFinite(v)))
        throw new RangeError(`${fn}: 'rescale' must be two finite numbers`);
    // (the ordinal pseudo-factor: cut for the thresholds, the response for prob)
    const pseudoName = ord === undefined ? undefined : mode === "linear.predictor" || mode === "cum.prob" || mode === "exc.prob" ? "cut" : mode === "prob" ? ord.response : undefined;
    const vars = gridVariables(ord !== undefined && mode === "scale" ? ord.scaleRhs : model.rhs).filter((v) => !isConstant(v.name));
    // (one value alone as a list of one, as R's vectors)
    const at = Object.fromEntries(Object.entries(options.at ?? {}).map(([k, v]) => [k, typeof v === "object" && v !== null ? v : [v]]));
    for (const name of Object.keys(at)) {
        if (name === pseudoName)
            continue;
        if (!vars.some((v) => v.name === name))
            throw new RangeError(`${fn}: '${name}' in 'at' is not a variable of the model`);
    }
    const keepN = typeof options.covKeep === "number" ? options.covKeep : 2;
    const keepNames = Array.isArray(options.covKeep) ? options.covKeep.filter((v) => typeof v === "string") : [];
    const keepNumbers = Array.isArray(options.covKeep) ? options.covKeep.filter((v) => typeof v === "number") : [];
    const keepThreshold = Array.isArray(options.covKeep) ? (keepNumbers.length > 0 ? maxOf(keepNumbers) : 0) : keepN;
    const nuisance = typeof options.nuisance === "string" ? [options.nuisance] : options.nuisance ?? [];
    const gvars = [];
    // A row of weight 0 is not in the fit: nor are its covariates in their means (1.49.2; R's emmeans counts them)
    const { rowWeights } = model;
    const zeroWeights = rowWeights !== undefined && rowWeights.length === (Object.values(data)[0]?.length ?? 0) && rowWeights.some((w) => w === 0) && rowWeights.some((w) => w > 0);
    const counts = (i) => !zeroWeights || rowWeights[i] !== 0;
    for (const v of vars) {
        const col = data[v.name];
        if (col === undefined)
            throw new RangeError(`${fn}: variable '${v.name}' not found in the fit's data`);
        // a numeric column is a factor when the formula says factor() or the fit's levels option made it one (its xlevels;
        // 1.46.0: it had been reduced to its mean, then "new level" in the prediction, while R's factor column works)
        const numeric = isNumericColumn(col) && !v.factorCall && model.xlevels?.[v.name] === undefined;
        if (!numeric) {
            const levels = factorLevels(data, v.name, model.xlevels?.[v.name]);
            const lv = Object.hasOwn(at, v.name) ? at[v.name].map((x) => String(x)) : isNumericColumn(col) ? levels.map(Number) : levels;
            if (Object.hasOwn(at, v.name))
                for (const l of lv)
                    if (!levels.includes(String(l)))
                        throw new RangeError(`${fn}: '${String(l)}' is not a level of '${v.name}'`);
            gvars.push({ name: v.name, levels: isNumericColumn(col) && Object.hasOwn(at, v.name) ? lv.map(Number) : lv, counted: true, numeric: isNumericColumn(col), factor: true });
            continue;
        }
        const values = Array.from(col).filter((x, i) => x !== null && !Number.isNaN(x) && counts(i));
        if (extra.covAt !== undefined && Object.hasOwn(extra.covAt, v.name)) {
            gvars.push({ name: v.name, levels: extra.covAt[v.name], counted: false, numeric: true });
            continue;
        }
        if (Object.hasOwn(at, v.name)) {
            gvars.push({ name: v.name, levels: at[v.name].map(Number), counted: false, numeric: true });
            continue;
        }
        const distinct = [...new Set(values)].sort((a, b) => a - b);
        if (keepNames.includes(v.name) || (distinct.length <= keepThreshold && !(options.covReduce !== undefined && typeof options.covReduce === "object" && Object.hasOwn(options.covReduce, v.name)))) {
            gvars.push({ name: v.name, levels: distinct, counted: true, numeric: true });
            continue;
        }
        const how = options.covReduce === undefined ? "mean" : typeof options.covReduce === "object" ? (options.covReduce[v.name] ?? "mean") : options.covReduce;
        // a two-sided formula "z ~ B": the covariate takes the value the regression of it on B predicts at each row of the
        // grid (R's cov.reduce = z ~ B; one-sided is an error, names of functions are not accepted by R either)
        if (typeof how === "string" && how.includes("~")) {
            const parts = how.split("~");
            if (parts.length !== 2 || parts[0].trim() === "" || parts[1].trim() === "")
                throw new RangeError(`${fn}: formulas in 'covReduce' must be two-sided, as "z ~ B"`);
            gvars.push({ name: v.name, levels: [accurateMean(values)], counted: false, numeric: true, regressOn: how });
            continue;
        }
        gvars.push({ name: v.name, levels: reduce(v.name, values, how), counted: false, numeric: true });
    }
    // the factor(s) of a multivariate response: one (multName), or the dimensions of multLevs (1.35.0, log135 2.3)
    let multVars;
    if (model.responses !== undefined) {
        if (options.multLevs !== undefined) {
            if (options.multName !== undefined)
                throw new RangeError(`${fn}: give either 'multName' or 'multLevs', not both`);
            const entries = Object.entries(options.multLevs);
            if (entries.length === 0 || entries.some(([, lv]) => !Array.isArray(lv) || lv.length === 0))
                throw new RangeError(`${fn}: 'multLevs' must name one or more factors, each with its levels`);
            for (const [nm, lv] of entries) {
                if (gvars.some((v) => v.name === nm))
                    throw new RangeError(`${fn}: the factor '${nm}' of 'multLevs' is a variable of the model`);
                if (new Set(lv.map(String)).size !== lv.length)
                    throw new RangeError(`${fn}: the levels of '${nm}' in 'multLevs' must be distinct`);
            }
            const total = entries.reduce((k, [, lv]) => k * lv.length, 1);
            if (total !== model.responses.length)
                throw new RangeError(`${fn}: 'multLevs' has ${total} combinations of levels, the response ${model.responses.length} columns`);
            for (const [nm, lv] of entries)
                gvars.push({ name: nm, levels: [...lv], counted: true, numeric: false });
            multVars = entries.map(([nm]) => nm);
        }
        else {
            const nm = options.multName ?? "rep.meas";
            gvars.push({ name: nm, levels: [...model.responses], counted: true, numeric: false });
            multVars = [nm];
        }
    }
    else if (options.multLevs !== undefined)
        throw new RangeError(`${fn}: 'multLevs' is for multivariate responses (manova fits)`);
    if (pseudoName !== undefined) {
        const all = pseudoName === "cut" ? ord.cuts : ord.categories;
        const given = at[pseudoName];
        if (given !== undefined)
            for (const l of given)
                if (!all.includes(String(l)))
                    throw new RangeError(`${fn}: '${String(l)}' is not a level of '${pseudoName}'`);
        const pv = { name: pseudoName, levels: (given ?? all).map(String), counted: true, numeric: false };
        // (cut varies slowest; the response's categories fastest, as R's grids)
        if (pseudoName === "cut")
            gvars.push(pv);
        else
            gvars.unshift(pv);
    }
    for (const nm of nuisance) {
        const g = gvars.find((v) => v.name === nm);
        if (g === undefined || !g.counted)
            throw new RangeError(`${fn}: nuisance '${nm}' must be a factor of the model`);
    }
    // counterfactuals (G-computation, 1.35.0): a grid of the observations' mean predictions (log135 3)
    if (options.counterfactuals !== undefined) {
        const cfNames = typeof options.counterfactuals === "string" ? [options.counterfactuals] : [...options.counterfactuals];
        if (cfNames.length === 0)
            throw new RangeError(`${fn}: 'counterfactuals' names no variable`);
        if (ord !== undefined || model.responses !== undefined)
            throw new RangeError(`${fn}: 'counterfactuals' is not supported for ordinal and multivariate fits`);
        if (nuisance.length > 0 || (options.nesting !== undefined && options.nesting !== null) || options.regrid !== undefined)
            throw new RangeError(`${fn}: 'counterfactuals' cannot be combined with 'nuisance', 'nesting' or 'regrid'`);
        const cfVars = cfNames.map((nm) => {
            const v = gvars.find((x) => x.name === nm);
            if (v === undefined)
                throw new RangeError(`${fn}: counterfactual '${nm}' is not a variable of the model`);
            // (a factor or a kept covariate has an "actual_" factor of the same levels: those of `at` leave the other
            // observations out, as R: log135 4.5)
            return { name: nm, levels: v.levels, numeric: v.numeric, ...(v.counted ? { actual: v.levels } : {}) };
        });
        // (the other variables keep their observed values in every row: values given for them would have no effect)
        const unused = Object.keys(at).filter((nm) => !cfNames.includes(nm));
        if (unused.length > 0)
            throw new RangeError(`${fn}: 'at' has no effect on ${unused.map((nm) => `'${nm}'`).join(", ")} with 'counterfactuals': variables that are not counterfactuals keep their observed values`);
        if (gridHooks.counterfactuals === undefined)
            throw new Error(`${fn}: 'counterfactuals' needs src/models/emmeans.ts`);
        const g = gridHooks.counterfactuals(fn, model, cfVars, gvars.map((v) => v.name), options, fitWarnings(fit));
        if (options.df !== undefined)
            g.df = options.df;
        return g;
    }
    // the nesting (given, or detected: log124 2, 2b)
    const factorNames = gvars.filter((v) => v.factor === true).map((v) => v.name);
    // (covariates with two values or more in the grid count as factors in the terms' rule, as R: y ~ A + B + A:x with x
    // at two values has x %in% A; 1.35.0, NEW-emmixed-6 and the joint tests of y ~ A:x, feat135-emmfix log 1.3)
    const covNames = gvars.filter((v) => v.factor !== true && v.numeric && v.levels.length > 1).map((v) => v.name);
    // (a covariate kept as a factor, cov.keep, its grid values the data's: a factor of the data's rule too, and its nests
    // restricted to the data's combinations, as emmeans: "x %in% (A*B)" for y ~ A + B + x with cov.keep = "x" and x
    // distinct; 1.47.0 W4, fuzz1351-gaps-emm). The nesting of a kept covariate is found by the data's rule among the
    // factors that are not nuisance factors (emmeans: y ~ A + B + x with nuisance B and cov.keep x nests x in A, where a
    // nuisance factor that is a factor's nest or grouping factor stays an error, test/emmeans124edge.test.ts)
    const keptNames = gvars.filter((v) => v.factor !== true && v.counted && v.numeric && v.levels.length > 1).map((v) => v.name);
    const keptNesting = () => {
        if (keptNames.length === 0)
            return {};
        const names = [...factorNames.filter((n) => !nuisance.includes(n)), ...keptNames];
        const nest = detectNesting(model, data, names, gvars.map((v) => v.name).filter((n) => names.includes(n)));
        return Object.fromEntries(Object.entries(nest).filter(([n]) => keptNames.includes(n)));
    };
    const nestGiven = options.nesting !== undefined;
    const nesting = options.nesting === null ? {} : nestGiven ? parseNesting(fn, options.nesting, gvars.map((v) => v.name)) : { ...detectNesting(model, data, factorNames, gvars.map((v) => v.name).filter((n) => factorNames.includes(n) || covNames.includes(n))), ...keptNesting() };
    for (const nm of nuisance) {
        if (Object.hasOwn(nesting, nm) || Object.values(nesting).some((gs) => gs.includes(nm)))
            throw new RangeError(`${fn}: nuisance '${nm}' cannot be a nested or a grouping factor`);
    }
    // the combinations of each nested factor with its grouping factors that occur in the data
    // (a covariate's values are the grid's, not the data's: every combination of a nest with a covariate is kept)
    const nestSets = Object.entries(nesting).filter(([n, gs]) => ![n, ...gs].some((x) => covNames.includes(x) && !keptNames.includes(x))).map(([n, gs]) => {
        const vs = [n, ...gs];
        const set = new Set();
        const nD = Object.values(data)[0]?.length ?? 0;
        for (let i = 0; i < nD; i++)
            set.add(vs.map((x) => keyText(data[x][i])).join("\u0000"));
        return { vs, set };
    });
    // the rows: every combination, the first variable fastest (with nesting, those in the nests)
    const nAll = gvars.reduce((n, v) => n * v.levels.length, 1);
    const grid = Object.fromEntries(gvars.map((v) => [v.name, []]));
    const codes = [];
    for (let r = 0; r < nAll; r++) {
        let k = r;
        const c = gvars.map((v) => {
            const ci = k % v.levels.length;
            k = Math.floor(k / v.levels.length);
            return ci;
        });
        if (nestSets.length > 0) {
            const val = (x) => String(gvars.find((v) => v.name === x).levels[c[gvars.findIndex((v) => v.name === x)]]);
            if (!nestSets.every((ns) => ns.set.has(ns.vs.map(val).join("\u0000"))))
                continue;
        }
        codes.push(c);
        gvars.forEach((v, j) => grid[v.name].push(v.levels[c[j]]));
    }
    const nRows = codes.length;
    // the frequencies of the counted variables' combinations
    const excludedNames = multVars ?? (pseudoName === undefined ? [] : [pseudoName]);
    const counted = gvars.map((v, j) => (v.counted && !excludedNames.includes(v.name) ? j : -1)).filter((j) => j >= 0);
    const freq = new Map();
    const nData = Object.values(data)[0]?.length ?? 0;
    for (let i = 0; i < nData; i++) {
        const key = counted.map((j) => {
            const val = data[gvars[j].name][i];
            return typeof val === "boolean" ? (val ? "TRUE" : "FALSE") : String(val);
        }).join("\u0000");
        freq.set(key, (freq.get(key) ?? 0) + (model.rowWeights?.[i] ?? 1));
    }
    const weights = codes.map((c) => freq.get(counted.map((j) => String(gvars[j].levels[c[j]])).join("\u0000")) ?? 0);
    // the model matrix of the rows
    const newdata = Object.fromEntries(gvars.filter((v) => !excludedNames.includes(v.name)).map((v) => {
        const col = grid[v.name];
        if (v.numeric)
            return [v.name, col.map(Number)];
        const orig = data[v.name];
        const isBool = !(orig instanceof Float64Array) && orig.some((x) => typeof x === "boolean");
        return [v.name, isBool ? col.map((x) => x === "TRUE") : col.map(String)];
    }));
    // covariates reduced by a formula: the regression of each on its right side, predicted at the rows of the grid (in
    // the order of the variables, a later one may use an earlier one; experiments/w148/b5/05-d0843.txt)
    for (const v of gvars) {
        if (v.regressOn === undefined)
            continue;
        const rhs = v.regressOn.split("~")[1].trim();
        const used = [...rhs.matchAll(new RegExp(nameSource, "gu"))].map((m) => m[0]);
        for (const u of used)
            if (data[u] === undefined || newdata[u] === undefined)
                throw new RangeError(`${fn}: the variable '${u}' in the 'covReduce' formula of '${v.name}' is not a variable of the grid`);
        const fit = lm(`${v.name} ~ ${rhs}`, data, !zeroWeights ? {} : { weights: rowWeights.map((w) => (w === 0 ? 0 : 1)) });
        // (the grid holds the predicted values, as R's)
        const values = lmPredict(fit, newdata).fit;
        newdata[v.name] = values;
        grid[v.name] = values;
    }
    // (`covShift`: the step of the trends in a covariate, the predicted ones staying at the values predicted before it, as R)
    for (const [name, step] of Object.entries(extra.covShift ?? {})) {
        const values = grid[name].map((x) => x + step);
        newdata[name] = values;
        grid[name] = values;
        const v = gvars.find((x) => x.name === name);
        if (v.regressOn === undefined)
            v.levels = v.levels.map((x) => x + step);
    }
    let { x, offset: rowOffset } = ord === undefined ? model.rowsOf(newdata) : { x: [], offset: new Array(nRows).fill(0) };
    // ordinal fits, modes latent and linear.predictor: `offset` takes the place of the model's offset in
    // eta = (theta - x beta - o) / exp(log scale), before rescaling; the probability modes leave it out (D1549)
    const replacesOrdinalOffset = ord !== undefined && options.offset !== undefined && (mode === "latent" || mode === "linear.predictor");
    if (multVars !== undefined) {
        // the row of response j: the model-matrix row in the j-th block of the stacked coefficients (j the combination of
        // the multivariate factors' levels, the first fastest)
        const k = model.responses.length;
        const p0 = x[0]?.length ?? 0;
        const mv = multVars.map((nm) => gvars.find((v) => v.name === nm));
        x = x.map((row, r) => {
            let j = 0;
            let mult = 1;
            for (const v of mv) {
                j += v.levels.indexOf(grid[v.name][r]) * mult;
                mult *= v.levels.length;
            }
            const out = new Array(k * p0).fill(0);
            row.forEach((v, a) => {
                out[j * p0 + a] = v;
            });
            return out;
        });
        rowOffset = rowOffset.map(() => 0);
    }
    let ordinalResult;
    if (ord !== undefined) {
        const ordRows = ord.rows(newdata, mode === "scale");
        if (replacesOrdinalOffset && ord.centredScale === true && options.offset !== 0)
            throw new RangeError("emmeans: 'offset' is not supported for a clm fit whose scale covariate lies far from 0; subtract its origin in the data");
        if (replacesOrdinalOffset)
            ordRows.offset = ordRows.offset.map(() => options.offset);
        ordinalResult = ordinalRowsFor(ord, mode, model.bhat, ordRows, pseudoName === undefined ? [] : grid[pseudoName], rescale);
        if (ordinalResult.linear) {
            x = ordinalResult.linfct;
            rowOffset = ordinalResult.offset;
        }
        else {
            x = ordinalResult.jac;
            rowOffset = rowOffset.map(() => 0);
        }
    }
    let offset = rowOffset.map((o) => o + model.staticOffset);
    // (a probability mode's grid gets its offsets from ordinalGrid: 0)
    if (options.offset !== undefined && !replacesOrdinalOffset)
        offset = offset.map(() => options.offset);
    let g = {
        emmGrid: true,
        variables: gvars.map((v) => ({ name: v.name, levels: v.levels })),
        grid,
        weights,
        offset,
        linfct: x,
        by: [],
        estName: "prediction",
        estType: "prediction",
        adjust: "none",
        famSize: nRows,
        invLabel: model.invLabel,
        avgdOver: [],
        lmerDf: options.lmerDf ?? "kenward-roger",
        level: 0.95,
        notes: [],
        // (the fit's warnings; an emmprep object carries those of its meta-analysis)
        warnings: fitWarnings(fit),
        model,
        bhat: model.bhat,
        ...model.covFor(options.lmerDf),
        nullBasis: model.nullBasis,
        regridded: false,
        sigma: options.sigma ?? model.sigma,
        // (R does not list the ordinal pseudo-factor when `at` leaves it one level, log 7)
        factorVars: gvars.filter((v) => v.counted && !(v.name === pseudoName && v.levels.length === 1)).map((v) => v.name),
    };
    const predicted = gvars.filter((v) => v.regressOn !== undefined).map((v) => v.name);
    if (predicted.length > 0)
        g.predicted = predicted;
    if (Object.keys(nesting).length > 0) {
        g.nesting = nesting;
        // (R's note when the nesting is detected, log124 2.1)
        if (!nestGiven)
            g.messages = [`NOTE: A nesting structure was detected in the fitted model:\n    ${nestingText(nesting)}`];
    }
    const tran = combinedTransform(model);
    if (tran !== undefined)
        g.tran = tran;
    if (ord !== undefined && ordinalResult !== undefined) {
        g = ordinalGrid(g, ord, mode, ordinalResult);
        // (rows not estimable from the location design, as R: NA; not for mode "scale")
        const nonEst = mode === "scale" ? undefined : ord.nonEstimable?.(newdata);
        if (nonEst?.some(Boolean))
            g = { ...g, linfct: g.linfct.map((l, i) => (nonEst[i] ? l.map(() => NaN) : l)) };
    }
    if (options.df !== undefined)
        g.df = options.df;
    if (options.type !== undefined)
        g.type = options.type;
    if (options.biasAdjust !== undefined)
        g.biasAdjust = options.biasAdjust;
    if (multVars !== undefined)
        g.multVars = multVars;
    if (nuisance.length > 0)
        g = averageOut(g, nuisance, options.wtNuis ?? "equal");
    // (`regrid`: the grid's predictions back-transformed before any averaging, as R; 1.34.1, BUG-emmixed-1: it was
    // accepted and ignored)
    if (options.regrid !== undefined) {
        if (gridHooks.regrid === undefined)
            throw new Error(`${fn}: 'regrid' needs src/models/emmeans.ts`);
        const before = g;
        g = gridHooks.regrid(g, options.regrid, options.biasAdjust);
        // the bias adjustment of `biasAdjust` with `regrid` in the same call (1.48.0 A1, W3 plot-2;
        // experiments/w148/a1/10-emm-regrid-sigma.txt): where the regrid made it (a transformation and a valid sigma), the
        // regridded grid's summaries do not make it again (emmeans does: e.g. a poisson rate times (1 + sigma^2/2) twice,
        // D1560; its own regrid() afterwards does not); where it did not (no transformation to undo, as an ordinal grid's
        // latent mode, or no valid sigma), the grid keeps the sigma for its summaries, as emmeans (which then adjusts the
        // back-transformation of the new scale, or warns once more without a valid sigma)
        const adjusted = before.tran !== undefined && options.biasAdjust === true && Number.isFinite(before.sigma) && before.sigma >= 0;
        g = adjusted ? { ...g, biasAdjust: false } : { ...g, sigma: before.sigma };
    }
    return g;
}
/** An ordinal grid: the link of linear.predictor, the log of scale, the implied regrid of the other modes */
function ordinalGrid(g, ord, mode, r) {
    const linkTran = { name: ordinalLinkName(ord.link), linkinv: (e) => linkCdf(e, ord.link), muEta: (e) => Math.exp(linkLogDensity(e, ord.link)) };
    if (r.linear) {
        if (mode === "linear.predictor")
            return { ...g, tran: linkTran, invLabel: "cum.prob" };
        if (mode === "scale")
            return { ...g, tran: { name: "log", linkinv: Math.exp, muEta: Math.exp, ratio: "ratio" }, invLabel: "response" };
        return g;
    }
    const n = r.values.length;
    const out = {
        ...g,
        linfct: Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))),
        offset: new Array(n).fill(0),
        bhat: r.values.slice(),
        cov: jacobianCovariance(r.jac, g.cov.map((row) => row.map((v) => v * g.sd * g.sd)), g.covExp),
        covExp: new Array(n).fill(0),
        sd: 1,
        nullBasis: NO_NULL,
        regridded: true,
        rowDf: new Array(n).fill(Infinity),
        estName: mode === "latent" ? "prediction" : mode === "linear.predictor" ? "prediction" : mode,
        // (for emtrends: the values' Jacobian in the model's coefficients; 1.47.0 W4)
        valueBase: { bhat: g.bhat, jac: r.jac, cov: g.cov, covExp: g.covExp, sd: g.sd, nullBasis: g.nullBasis },
    };
    delete out.tran;
    if (mode === "linear.predictor") {
        out.tran = linkTran;
        out.invLabel = "cum.prob";
    }
    return out;
}
/** A data value as the grid's level text (booleans as R's TRUE and FALSE) */
export const keyText = (val) => (typeof val === "boolean" ? (val ? "TRUE" : "FALSE") : String(val));
/** R's text of a nesting: "state %in% country, city %in% (country*state)" */
export function nestingText(nest) {
    return Object.entries(nest).map(([n, gs]) => `${n} %in% ${gs.length > 1 ? `(${gs.join("*")})` : gs[0]}`).join(", ");
}
/** Orders a nesting by the grid's variables (the nested factors, and each one's grouping factors) */
function orderedNesting(nest, names) {
    const out = {};
    for (const n of names)
        if (nest[n] !== undefined && nest[n].size > 0)
            out[n] = names.filter((x) => nest[n].has(x));
    return out;
}
/** The nesting given as R's strings ("B %in% A, C %in% (A*B)") or a record */
function parseNesting(fn, given, names) {
    const nest = {};
    const add = (n, gs) => {
        for (const x of [n, ...gs])
            if (!names.includes(x))
                throw new RangeError(`${fn}: nonexistent variable '${x}' in 'nesting'`);
        for (const x of gs)
            if (x === n)
                throw new RangeError(`${fn}: '${n}' cannot be nested in itself`);
        if (gs.length === 0)
            throw new RangeError(`${fn}: no grouping factor for '${n}' in 'nesting'`);
        for (const x of gs)
            (nest[n] ??= new Set()).add(x);
    };
    if (typeof given === "string" || Array.isArray(given)) {
        const parts = (typeof given === "string" ? [given] : [...given]).flatMap((t) => t.split(","));
        for (const part of parts) {
            const m = /^\s*([^\s%]+)\s*%in%\s*\(?([^()]*)\)?\s*$/.exec(part);
            if (m === null)
                throw new RangeError(`${fn}: 'nesting' must be of the form "A %in% B" or "A %in% (B*C)": '${part.trim()}'`);
            add(m[1], m[2].split(/[*:+]/).map((x) => x.trim()).filter((x) => x !== ""));
        }
    }
    else {
        for (const [n, gs] of Object.entries(given))
            add(n, typeof gs === "string" ? [gs] : [...gs]);
    }
    return orderedNesting(nest, names);
}
/**
 * The nesting found in a model (log124 2b.5-2b.6): from the data, a factor A is nested in B when every level of A in
 * the data occurs with a single level of B (B with two levels or more; of two relabelings, the first in the second
 * only); from the terms, the variables `termVars` (the factors, and the covariates with two values or more in the grid:
 * 1.35.0, feat135-emmfix log 1.3) of an interaction without a main effect are nested in the term's variables that
 * have one.
 */
function detectNesting(m, data, factors, termVars = factors) {
    const nest = {};
    const nD = Object.values(data)[0]?.length ?? 0;
    const col = (x) => Array.from({ length: nD }, (_, i) => String(data[x][i]));
    const cols = Object.fromEntries(factors.map((f) => [f, col(f)]));
    for (const a of factors) {
        for (const b of factors) {
            if (a === b || nest[b]?.has(a))
                continue;
            const with1 = new Map();
            cols[a].forEach((la, i) => (with1.get(la) ?? with1.set(la, new Set()).get(la)).add(cols[b][i]));
            if (new Set(cols[b]).size < 2)
                continue;
            if ([...with1.values()].every((s) => s.size === 1))
                (nest[a] ??= new Set()).add(b);
        }
    }
    const mains = new Set(m.terms.filter((t) => t.variables.length === 1).map((t) => t.variables[0]));
    for (const t of m.terms) {
        const fv = t.variables.filter((v) => termVars.includes(v));
        if (fv.length < 2)
            continue;
        const present = fv.filter((v) => mains.has(v));
        const absent = fv.filter((v) => !mains.has(v));
        if (present.length === 0 || absent.length === 0)
            continue;
        for (const a of absent)
            for (const b of present)
                (nest[a] ??= new Set()).add(b);
    }
    return orderedNesting(nest, termVars);
}
/** The link and the response transformation as one (a response transformation of a glm applies after its link) */
export function combinedTransform(m) {
    if (m.link !== undefined && m.responseTransform !== undefined) {
        const a = m.link;
        const b = m.responseTransform;
        const [a2, a3] = transformDerivatives(a);
        const [b2, b3] = transformDerivatives(b);
        return {
            name: a.name,
            linkinv: (e) => b.linkinv(a.linkinv(e)),
            muEta: (e) => b.muEta(a.linkinv(e)) * a.muEta(e),
            // (the chain rule: h = b ∘ a, h'' = b''(a) a'² + b'(a) a'', h''' = b''' a'³ + 3 b'' a' a'' + b' a''')
            d2: (e) => {
                const u = a.linkinv(e);
                const a1 = a.muEta(e);
                return b2(u) * a1 * a1 + b.muEta(u) * a2(e);
            },
            d3: (e) => {
                const u = a.linkinv(e);
                const a1 = a.muEta(e);
                return b3(u) * a1 ** 3 + 3 * b2(u) * a1 * a2(e) + b.muEta(u) * a3(e);
            },
            ...(a.decreasing === undefined ? {} : { decreasing: a.decreasing }),
        };
    }
    return m.link ?? m.responseTransform;
}
/**
 * The second and third derivatives of a transformation's inverse (the bias adjustment of the back-transformation,
 * 1.35.0): the closed forms where the transformation has them, else central differences of dμ/dη (power links, the
 * ordinal links)
 */
export function transformDerivatives(t) {
    if (t.d2 !== undefined && t.d3 !== undefined)
        return [t.d2, t.d3];
    const step = (e) => 1e-4 * Math.max(1, Math.abs(e));
    const d2 = (e) => {
        const h = step(e);
        return (t.muEta(e + h) - t.muEta(e - h)) / (2 * h);
    };
    const d3 = (e) => {
        const h = 10 * step(e);
        return (t.muEta(e + h) - 2 * t.muEta(e) + t.muEta(e - h)) / (h * h);
    };
    return [d2, d3];
}
/** Averages a grid over some of its variables (the nuisance factors) and drops them */
function averageOut(g, drop, wt) {
    // (a covariate predicted by a formula can depend on them: no single value is left, and R drops its column too)
    const keep = g.variables.filter((v) => !drop.includes(v.name) && g.predicted?.includes(v.name) !== true);
    const nKeep = keep.reduce((n, v) => n * v.levels.length, 1);
    const p = g.linfct[0]?.length ?? 0;
    const lin = Array.from({ length: nKeep }, () => new Array(p).fill(0));
    const off = new Array(nKeep).fill(0);
    const wsum = new Array(nKeep).fill(0);
    const wts = new Array(nKeep).fill(0);
    // the marginal frequencies of the dropped combinations
    const dropKey = (r) => drop.map((d) => String(g.grid[d][r])).join("\u0000");
    const keepIndex = (r) => {
        let idx = 0;
        let mult = 1;
        for (const v of keep) {
            idx += levelIndex(v, g.grid[v.name][r]) * mult;
            mult *= v.levels.length;
        }
        return idx;
    };
    const marg = new Map();
    // (by the power of two of the largest frequency: no overflow of the sums for weights near 1e308, exact)
    const wTop = Math.max(0, maxOf(g.weights.filter(Number.isFinite)));
    const wShift = wTop > 0 ? -Math.floor(Math.log2(wTop)) : 0;
    g.linfct.forEach((_, r) => marg.set(dropKey(r), (marg.get(dropKey(r)) ?? 0) + ldexp(g.weights[r], wShift)));
    g.linfct.forEach((row, r) => {
        const k = keepIndex(r);
        const w = wt === "equal" ? 1 : marg.get(dropKey(r));
        row.forEach((v, j) => {
            lin[k][j] += w * v;
        });
        off[k] += w * g.offset[r];
        wsum[k] += w;
        wts[k] += g.weights[r];
    });
    const grid = Object.fromEntries(keep.map((v) => [v.name, new Array(nKeep)]));
    for (let r = 0; r < nKeep; r++) {
        let k = r;
        for (const v of keep) {
            grid[v.name][r] = v.levels[k % v.levels.length];
            k = Math.floor(k / v.levels.length);
        }
    }
    const out = {
        ...g,
        variables: keep,
        grid,
        weights: wts,
        offset: off.map((o, k) => o / wsum[k]),
        linfct: lin.map((row, k) => row.map((v) => v / wsum[k])),
        avgdOver: [...g.avgdOver, ...drop],
        nuisance: [...(g.nuisance ?? []), ...drop],
    };
    delete out.predicted;
    if (g.nesting === undefined)
        return out;
    // (with nesting: only the combinations in the nests)
    const kept = wsum.map((v, k) => (v > 0 ? k : -1)).filter((k) => k >= 0);
    return {
        ...out,
        grid: Object.fromEntries(Object.entries(out.grid).map(([n, c]) => [n, kept.map((k) => c[k])])),
        weights: kept.map((k) => out.weights[k]),
        offset: kept.map((k) => out.offset[k]),
        linfct: kept.map((k) => out.linfct[k]),
    };
}
export { averageOut, rowBasis, compareCodePoints, deparseFormula };
