// The layouts of format() for the families of results that R prints in a set form, recognised by their shape: tests,
// power calculations, fitted linear and generalized linear models, mixed models, Cox models, survival curves and
// log-rank tests, metafor's models, estimated marginal means, ARIMA fits and principal components. Each layout shows
// the family's main parts and names what it used; the generic walk adds the rest. Written for rStats.js (no ported
// code).
import { en } from "./locale.js";
import { columnsBlock, matrixBlock, objectTable } from "./generic.js";
import { formatNumber, P_FLOOR } from "./number.js";
import { columnTable, isMatrix, isNumArray, isObj, isPName, isStrArray, namedMatrix, scalarText } from "./shape.js";
import { rowsCovariance } from "../models/emmeans.js";
const num0 = (x) => typeof x === "number";
const line = (text) => ({ type: "line", text });
const msg = (m, params) => (params !== undefined ? { msg: m, params } : { msg: m });
// ---------------------------------------------------------------------------------------------------------------
// Tests (R's htest)
const htest = {
    name: "htest",
    test: (x) => typeof x.pValue === "number" && typeof x.method === "string" && (typeof x.statistic === "number" || x.statistic === undefined) && !num0(x.power),
    layout(x, ctx) {
        const { num, pval } = ctx;
        const used = new Set(["method", "statistic", "statisticName", "parameter", "parameterName", "pValue", "alternative", "nullValue", "nullValueName", "confInt", "confLevel", "estimate", "estimateNames"]);
        const head = [{ type: "title", text: { term: x.method } }];
        // "t = 3.327, df = 14, p-value = 0.004987"
        const parts = [];
        // (the names are terms: R's symbols such as "t" and "X-squared" have no entry and stay; worded names such as
        // "number of successes" are translated. Several parameters are named one by one, "num df = 4, denom df = 4", as R)
        const named = (name, fallback, value) => ({ join: [{ term: typeof name === "string" ? name : fallback }, ` = ${num(value)}`], sep: "" });
        if (num0(x.statistic))
            parts.push(named(x.statisticName, "statistic", x.statistic));
        if (num0(x.parameter))
            parts.push(named(Array.isArray(x.parameterName) ? x.parameterName[0] : x.parameterName, "parameter", x.parameter));
        else if (isNumArray(x.parameter)) {
            const ps = Array.from(x.parameter);
            const names = isStrArray(x.parameterName) && x.parameterName.length === ps.length ? x.parameterName : undefined;
            if (names !== undefined)
                ps.forEach((v, i) => parts.push(named(names[i], "parameter", v)));
            else
                parts.push({ join: [{ term: typeof x.parameterName === "string" ? x.parameterName : "parameter" }, ` = ${ps.map(num).join(", ")}`], sep: "" });
        }
        // below the floor the value is "< 0.0001": "p-value < 0.0001", not "p-value = < 0.0001" (as R's "p-value < 2.2e-16")
        parts.push({ join: [{ label: "pValue" }, x.pValue < P_FLOOR ? " " : " = ", pval(x.pValue)], sep: "" });
        head.push(line({ join: parts, sep: ", " }));
        if (typeof x.alternative === "string") {
            const alt = x.alternative;
            if (typeof x.nullValueName === "string" && num0(x.nullValue) && Object.hasOwn(en.messages, `alternative.${alt}`))
                head.push(line(msg(`alternative.${alt}`, { name: { term: x.nullValueName }, value: num(x.nullValue) })));
            // (an alternative of its own, jonckheereTest's "increasing", is named as it is: there is no sentence for it, 1.44.2)
            else if (Object.hasOwn(en.messages, `alternative.${alt}.plain`))
                head.push(line(msg(`alternative.${alt}.plain`)));
            else
                head.push(line(msg("alternative.other.plain", { alt: { term: alt } })));
        }
        if (isNumArray(x.confInt) && x.confInt.length === 2) {
            const level = num0(x.confLevel) ? num(100 * x.confLevel) : "95";
            // two different limits that round to the same text (a tiny interval: "1  1") get digits until they differ
            const [lo, hi] = Array.from(x.confInt);
            let ends = [num(lo), num(hi)];
            for (let d = ctx.o.digits + 1; ends[0] === ends[1] && lo !== hi && Number.isFinite(lo) && Number.isFinite(hi) && d <= 15; d++)
                ends = [formatNumber(lo, d), formatNumber(hi, d)];
            head.push({ type: "fields", title: msg("confInt", { level }), rows: [{ label: "", value: ends.join("  ") }] });
        }
        const est = x.estimate;
        if (num0(est) || isNumArray(est)) {
            const values = num0(est) ? [est] : Array.from(est);
            const names = isStrArray(x.estimateNames) ? x.estimateNames : typeof x.estimateNames === "string" ? [x.estimateNames] : [];
            head.push({ type: "fields", title: msg("estimates"), rows: values.map((v, i) => ({ label: names[i] !== undefined ? { term: names[i] } : { label: "estimate" }, value: num(v) })) });
        }
        return { head, used };
    },
};
/** The explanations of the properties a test's layout shows */
export function htestExplanations(x) {
    const shown = ["statistic", "parameter", "pValue", "alternative", "confInt", "estimate"].filter((k) => x[k] !== undefined);
    return { type: "fields", title: msg("explanations"), rows: shown.map((k) => ({ label: { label: k }, value: { explain: k, family: "htest" } })) };
}
// ---------------------------------------------------------------------------------------------------------------
// Power calculations (power.t.test, pwr): the method as the title, the values, then the note
const power = {
    name: "power",
    test: (x) => num0(x.power) && typeof x.method === "string" && /power calculation/i.test(x.method),
    layout(x) {
        return {
            head: [{ type: "title", text: { term: x.method } }],
            tail: typeof x.note === "string" && x.note !== "" ? [line(msg("noteLine", { note: { term: x.note } }))] : [],
            used: new Set(["method", "note"]),
        };
    },
};
// ---------------------------------------------------------------------------------------------------------------
// Fitted linear and generalized linear models (and other fits with named coefficients)
/** The scalars a fitted model shows without `full` (the rest is listed by name) */
const MODEL_FIELDS = new Set(["dfResidual", "sigma", "rSquared", "adjRSquared", "deviance", "nullDeviance", "dfNull", "aic", "bic", "AIC", "BIC", "loglik", "logLik", "nObs", "nobs", "n", "converged", "iter", "rss", "theta", "seTheta", "twoLogLik", "scale", "dispersion", "nevent", "rsq", "logtest", "waldtest", "sctest", "sigma2"]);
function coefficientTable(x, names, ctx, title = msg("coefficients")) {
    if (isObj(x.coefTable)) {
        let ct = x.coefTable;
        // aliased coefficients (NaN) have no row in the table (as R's coef(summary(fit))): their rows put back as "NA", as
        // R prints them, so that the other rows keep their standard errors and tests (they were left out with the columns;
        // before 1.44.2 the rows showed NaN)
        const aliased = new Set();
        if (isNumArray(x.coefficients) && x.coefficients.length === names.length) {
            const b = Array.from(x.coefficients);
            const kept = b.flatMap((v, i) => (Number.isNaN(v) ? [] : [i]));
            if (kept.length < names.length && Object.values(ct).some((v) => isNumArray(v) && v.length === kept.length)) {
                ct = Object.fromEntries(Object.entries(ct).map(([k, v]) => {
                    if (!isNumArray(v) || v.length !== kept.length)
                        return [k, v];
                    const full = new Array(names.length).fill(NaN);
                    kept.forEach((i, j) => (full[i] = v[j]));
                    return [k, full];
                }));
                b.forEach((v, i) => Number.isNaN(v) && aliased.add(i));
            }
        }
        const cols = Object.keys(ct).filter((k) => isNumArray(ct[k]) && ct[k].length === names.length);
        if (cols.length > 0) {
            const t = columnsBlock(ct, cols, names.length, [...names], ctx);
            return { ...t, cells: t.cells.map((row, i) => (aliased.has(i) ? row.map(() => "NA") : row)), title };
        }
    }
    if (isNumArray(x.coefficients))
        return { type: "table", title, columns: [{ label: "estimate" }], rowNames: [...names], cells: Array.from(x.coefficients, (v) => [ctx.num(v)]) };
    return undefined;
}
function formulaLines(x, used) {
    const out = [];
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
const model = {
    name: "model",
    test: (x) => isStrArray(x.coefNames) && (isNumArray(x.coefficients) || isObj(x.coefTable)) && !isObj(x.logtest),
    layout(x, ctx) {
        const used = new Set(["coefNames", "coefTable", "coefficients"]);
        const head = formulaLines(x, used);
        const t = coefficientTable(x, x.coefNames, ctx);
        if (t !== undefined)
            head.push(t);
        if (isObj(x.fStatistic) && num0(x.fPValue)) {
            const f = x.fStatistic;
            head.push(line(msg("fStatistic", { value: ctx.num(f.value), numdf: ctx.num(f.numdf), dendf: ctx.num(f.dendf), p: ctx.pval(x.fPValue) })));
            used.add("fStatistic").add("fPValue");
        }
        return { head, used, only: MODEL_FIELDS };
    },
};
// ---------------------------------------------------------------------------------------------------------------
// Mixed models (lmer, glmer): formula, criterion, random effects, fixed effects
const mixed = {
    name: "mixed",
    test: (x) => isStrArray(x.fixefNames) && isObj(x.coefTable) && Array.isArray(x.varCorr),
    layout(x, ctx) {
        const { num } = ctx;
        const used = new Set(["fixefNames", "fixef", "coefTable", "varCorr", "REML", "REMLcrit", "AIC", "BIC", "logLik", "deviance", "df"]);
        const head = formulaLines(x, used);
        if (x.REML === true && num0(x.REMLcrit))
            head.push(line(msg("remlCriterion", { value: num(x.REMLcrit) })));
        const fit = ["AIC", "BIC", "logLik", "deviance", "df"].filter((k) => num0(x[k]) && !(x.REML === true && k === "deviance"));
        if (fit.length > 0)
            head.push({ type: "table", columns: fit.map((k) => ({ label: k })), cells: [fit.map((k) => num(x[k]))] });
        // random effects: group, name, variance, standard deviation (and the correlations, as R prints them)
        const rows = [];
        const rowNames = [];
        let corr = false;
        for (const vc of x.varCorr) {
            if (!isObj(vc) || !isStrArray(vc.columns) || !isNumArray(vc.sd))
                continue;
            const sd = vc.sd;
            vc.columns.forEach((c, j) => {
                const cr = isMatrix(vc.corr) && j > 0 ? Array.from(vc.corr[j]).slice(0, j).map((v) => (Number.isNaN(v) ? "NaN" : num(v))).join(" ") : "";
                if (cr !== "")
                    corr = true;
                rowNames.push(j === 0 && typeof vc.group === "string" ? vc.group : "");
                rows.push([c, num(sd[j] * sd[j]), num(sd[j]), cr]);
            });
        }
        if (num0(x.sigma) && !(typeof x.family === "string" && x.family !== "gaussian")) {
            rowNames.push("Residual");
            rows.push(["", num(x.sigma * x.sigma), num(x.sigma), ""]);
            used.add("sigma");
        }
        if (rows.length > 0) {
            const columns = [{ label: "name" }, { label: "variance" }, { label: "stdDev" }, ...(corr ? [{ label: "corr" }] : [])];
            head.push({ type: "table", title: msg("randomEffects"), columns, rowNames, cells: rows.map((r) => (corr ? r : r.slice(0, 3))) });
        }
        const t = coefficientTable(x, x.fixefNames, ctx, msg("fixedEffects"));
        if (t !== undefined)
            head.push(t);
        return { head, used, only: new Set(["nObs", "singular", "nAGQ", "converged"]) };
    },
};
// ---------------------------------------------------------------------------------------------------------------
// Cox models: coefficients with exp(coef), the three tests
const coxph = {
    name: "coxph",
    test: (x) => isStrArray(x.coefNames) && isNumArray(x.coefficients) && isNumArray(x.se) && isObj(x.logtest),
    layout(x, ctx) {
        const { num, pval } = ctx;
        const names = x.coefNames;
        const b = x.coefficients;
        const se = x.se;
        const z = isNumArray(x.z) ? x.z : undefined;
        const p = isNumArray(x.p) ? x.p : undefined;
        const used = new Set(["coefNames", "coefficients", "se", "z", "p", "stdError", "zValue", "pValue", "lower", "upper", "logtest", "waldtest", "sctest", "loglik", "score", "wald", "var", "means", "linearPredictors"]);
        const head = formulaLines(x, used);
        head.push({
            type: "table",
            columns: [{ label: "coef" }, { label: "exp(coef)" }, { label: "se(coef)" }, { label: "z" }, { label: "p" }],
            rowNames: [...names],
            cells: names.map((_, i) => [num(b[i]), num(Math.exp(b[i])), num(se[i]), z !== undefined ? num(z[i]) : "", p !== undefined ? pval(p[i]) : ""]),
        });
        for (const [k, m] of [["logtest", "likelihoodRatio"], ["waldtest", "waldTest"], ["sctest", "scoreTest"]]) {
            const t = x[k];
            if (isObj(t) && num0(t.statistic))
                head.push(line(msg(m, { value: num(t.statistic), df: num(t.df), p: pval(t.pValue) })));
        }
        if (num0(x.n) && num0(x.nevent)) {
            head.push(line(msg("nEvents", { n: num(x.n), events: num(x.nevent) })));
            used.add("n").add("nevent");
        }
        return { head, used, only: new Set(["rsq", "concordance", "iter"]) };
    },
};
// ---------------------------------------------------------------------------------------------------------------
// Survival curves (the table of records, events and medians) and log-rank tests
const survfit = {
    name: "survfit",
    test: (x) => isNumArray(x.surv) && isObj(x.table) && isStrArray(x.table.colNames),
    layout(x, ctx) {
        const t = objectTable(x.table, ctx);
        return { head: t !== undefined ? [t] : [], used: new Set(["table"]), only: new Set() };
    },
};
const survdiff = {
    name: "survdiff",
    test: (x) => isNumArray(x.obs) && isNumArray(x.exp) && num0(x.chisq),
    layout(x, ctx) {
        const { num, pval } = ctx;
        const obs = x.obs;
        const exp = x.exp;
        const n = isNumArray(x.n) ? x.n : undefined;
        const v = isMatrix(x.var) ? x.var : undefined;
        const names = isStrArray(x.groups) ? x.groups : Array.from({ length: obs.length }, (_, i) => String(i + 1));
        const head = [{
                type: "table",
                columns: ["N", "Observed", "Expected", "(O-E)^2/E", ...(v !== undefined ? ["(O-E)^2/V"] : [])].map((c) => ({ label: c })),
                rowNames: names,
                cells: names.map((_, i) => {
                    const d = obs[i] - exp[i];
                    return [n !== undefined ? num(n[i]) : "", num(obs[i]), num(exp[i]), num((d * d) / exp[i]), ...(v !== undefined ? [num((d * d) / v[i][i])] : [])];
                }),
            }];
        head.push(line(msg("chisqLine", { value: num(x.chisq), df: num(x.df), p: pval((x.pValue ?? x.pvalue)) })));
        return { head, used: new Set(["n", "groups", "obs", "exp", "var", "chisq", "df", "pvalue", "pValue"]), only: new Set() };
    },
};
// ---------------------------------------------------------------------------------------------------------------
// metafor's models (rma, rma.mv, ...): the model, heterogeneity, the test of moderators and the model results
const rma = {
    name: "rma",
    test: (x) => isObj(x.beta) && namedMatrix(x.beta) !== undefined && num0(x.QE) && num0(x.k),
    layout(x, ctx) {
        const { num, pval } = ctx;
        const used = new Set(["beta", "se", "zval", "pval", "ci.lb", "ci.ub", "QE", "QEp", "QM", "QMp", "tau2", "se.tau2", "I2", "H2", "R2", "k", "p", "m", "method", "test", "level"]);
        const head = [];
        const method = typeof x.method === "string" ? x.method : "";
        const fixed = /^(FE|EE|CE)$/.test(method);
        head.push({ type: "title", text: fixed ? msg("rmaFixed", { k: num(x.k) }) : msg("rmaRandom", { k: num(x.k), method }) });
        const rows = [];
        if (!fixed && num0(x.tau2))
            rows.push({ label: { label: "tau2" }, value: num0(x["se.tau2"]) ? `${num(x.tau2)} (SE = ${num(x["se.tau2"])})` : num(x.tau2) });
        if (!fixed && num0(x.tau2))
            rows.push({ label: { label: "tau" }, value: num(Math.sqrt(x.tau2)) });
        if (num0(x.I2))
            rows.push({ label: { label: "I2" }, value: `${num(x.I2)}%` });
        if (num0(x.H2))
            rows.push({ label: { label: "H2" }, value: num(x.H2) });
        if (num0(x.R2))
            rows.push({ label: { label: "R2" }, value: `${num(x.R2)}%` });
        if (rows.length > 0)
            head.push({ type: "fields", rows });
        const p = num0(x.p) ? x.p : 1;
        head.push(line(msg("heterogeneityTest", { df: num(x.k - p), value: num(x.QE), p: pval(x.QEp) })));
        if (num0(x.QM) && (p > 1 || x.intercept === false))
            head.push(line(msg("moderatorsTest", { df: num0(x.m) ? num(x.m) : num(p), value: num(x.QM), p: pval(x.QMp) })));
        const m = namedMatrix(x.beta);
        const col = (k) => (num0(x[k]) ? [x[k]] : isNumArray(x[k]) ? x[k] : undefined);
        const keys = ["se", "zval", "pval", "ci.lb", "ci.ub"].filter((k) => col(k)?.length === m.rows.length);
        head.push({
            type: "table",
            title: msg("modelResults"),
            columns: [{ label: "estimate" }, ...keys.map((k) => ({ label: k === "zval" && x.test === "t" ? "tval" : k }))],
            rowNames: m.rowNames ?? m.rows.map((_, i) => String(i + 1)),
            cells: m.rows.map((r, i) => [num(r[0]), ...keys.map((k) => (isPName(k) ? pval(col(k)[i]) : num(col(k)[i])))]),
        });
        return { head, used, only: new Set() };
    },
};
// ---------------------------------------------------------------------------------------------------------------
// Estimated marginal means (a reference grid): the grid with each row's estimate and standard error
const emmGrid = {
    name: "emmGrid",
    test: (x) => x.emmGrid === true && isObj(x.grid) && isMatrix(x.linfct) && isNumArray(x.bhat) && isMatrix(x.cov),
    layout(x, ctx) {
        const { num } = ctx;
        const grid = x.grid;
        const L = x.linfct.map((r) => Array.from(r));
        const bhat = Array.from(x.bhat);
        const est = L.map((l) => l.reduce((s, v, j) => (v === 0 ? s : s + v * bhat[j]), 0));
        let se;
        try {
            const { W, s } = rowsCovariance(x, L);
            se = W.map((r, i) => s[i] * Math.sqrt(r[i]));
        }
        catch {
            se = undefined;
        }
        const cols = columnTable(grid);
        const gkeys = cols?.keys ?? [];
        const n = L.length;
        const estName = typeof x.estName === "string" ? x.estName : "estimate";
        // (the grid's variables are the model's names, shown as they are; "contrast" is emmeans' own)
        const columns = [...gkeys.map((k) => (k === "contrast" ? { label: k } : k)), { label: estName }, ...(se !== undefined ? [{ label: "SE" }] : [])];
        const cells = Array.from({ length: n }, (_, i) => [
            ...gkeys.map((k) => {
                const v = grid[k][i];
                return typeof v === "number" ? num(v) : String(v);
            }),
            Number.isNaN(est[i]) ? "nonEst" : num(est[i]),
            ...(se !== undefined ? [Number.isNaN(est[i]) ? "" : num(se[i])] : []),
        ]);
        const head = [{ type: "table", columns, cells }];
        head.push({ type: "note", developer: true, text: "Degrees of freedom, confidence intervals and tests: format(emmSummary(x))" });
        return { head, used: new Set(Object.keys(x)), only: new Set() };
    },
};
/** emmSummary and the other summaries of emmeans: the columns in their order, then the messages */
const emmSummary = {
    name: "emmSummary",
    test: (x) => isStrArray(x.columns) && isObj(x.data) && columnTable(x.data) !== undefined,
    layout(x, ctx) {
        const data = x.data;
        const keys = x.columns.filter((k) => data[k] !== undefined);
        const n = columnTable(data).n;
        const t = columnsBlock(data, keys, n, undefined, ctx);
        // (the columns before the estimate, which precedes "SE", are the grid's variables: the model's names, shown as they
        // are, except emmeans' own "contrast")
        const se = keys.indexOf("SE");
        const columns = t.columns.map((c, j) => (j < se - 1 && keys[j] !== "contrast" ? keys[j] : c));
        return { head: [{ type: "table", columns, cells: t.cells }], used: new Set(["columns", "data"]) };
    },
};
// ---------------------------------------------------------------------------------------------------------------
// ARIMA fits: coefficients with standard errors, sigma², log-likelihood and AIC
const arima = {
    name: "arima",
    test: (x) => isNumArray(x.coef) && isStrArray(x.coefNames) && isMatrix(x.varCoef) && num0(x.sigma2),
    layout(x, ctx) {
        const { num } = ctx;
        const names = x.coefNames;
        const b = x.coef;
        const v = x.varCoef;
        const head = [{
                type: "table",
                title: msg("coefficients"),
                columns: [...names],
                rowNames: ["coef", "s.e."],
                cells: [Array.from(b, num), names.map((_, i) => num(Math.sqrt(v[i]?.[i] ?? NaN)))],
            }];
        head.push(line(msg("arimaFit", { sigma2: num(x.sigma2), loglik: num(x.loglik), aic: num(x.aic) })));
        return { head, used: new Set(["coef", "coefNames", "varCoef", "sigma2", "loglik", "aic"]), only: new Set(["method", "nobs"]) };
    },
};
// ---------------------------------------------------------------------------------------------------------------
// Principal components: standard deviations, rotation
const prcomp = {
    name: "prcomp",
    test: (x) => isNumArray(x.sdev) && isMatrix(x.rotation),
    layout(x, ctx) {
        const sdev = x.sdev;
        const rot = x.rotation;
        const pcs = Array.from({ length: rot[0].length }, (_, j) => `PC${j + 1}`);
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
const rArray = {
    name: "rArray",
    test: (x) => {
        const vals = x.values ?? x.counts;
        const dn = x.dimnames ?? x.levels;
        return isNumArray(x.dim) && x.dim.length > 0 && Array.isArray(dn) && dn.length === x.dim.length && Array.isArray(vals) &&
            vals.length === Array.from(x.dim).reduce((a, b) => a * b, 1) && dn.every((d, i) => Array.isArray(d) && d.length === x.dim[i]);
    },
    layout(x, ctx) {
        const dim = Array.from(x.dim);
        const counts = x.values === undefined;
        const levels = (x.dimnames ?? x.levels).map((d) => d.map(String));
        const vals = (x.values ?? x.counts);
        const dimNames = isStrArray(x.names) && x.names.length === dim.length ? x.names : undefined;
        const cell = (v) => (typeof v === "number" ? ctx.num(v) : v === null || v === undefined ? "" : scalarText(v, ctx));
        const used = new Set(["dim", "dimnames", "values", "counts", "levels", "names"]);
        // (the title: the dimensions' names, rows \ columns, as the corner of R's print; the data's names, not labels)
        const title = dimNames !== undefined && dimNames.some((n) => n !== "") ? { title: dim.length === 2 ? `${dimNames[0]} \\ ${dimNames[1]}` : dimNames.join(" × ") } : {};
        if (dim.length === 1)
            return { head: [{ type: "table", ...title, columns: levels[0], cells: [vals.map(cell)] }], used };
        if (dim.length === 2) {
            const [r, c] = dim;
            return { head: [{ type: "table", ...title, columns: levels[1], rowNames: levels[0], cells: Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => cell(vals[i + j * r]))) }], used };
        }
        const rows = vals.map((v, k) => {
            let rest = k;
            const at = dim.map((d, a) => { const i = rest % d; rest = (rest - i) / d; return levels[a][i]; });
            return [...at, cell(v)];
        });
        const heads = dim.map((_, a) => (dimNames?.[a] ? dimNames[a] : `[${a + 1}]`));
        return { head: [{ type: "table", columns: [...heads, { label: counts ? "counts" : "value" }], cells: rows }], used };
    },
};
// ---------------------------------------------------------------------------------------------------------------
// medpolish: the overall, row and column effects, then the residuals. Its row effects, column effects and trace can
// have one length (a 3 x 3 table and 3 iterations), and the rule of parallel columns joined them in one table as if
// they were rows of one thing (1.44.2)
const medpolish = {
    name: "medpolish",
    test: (x) => num0(x.overall) && isNumArray(x.row) && isNumArray(x.col) && isMatrix(x.residuals) && isNumArray(x.trace),
    layout(x, ctx) {
        const { num } = ctx;
        const vec = (k) => Array.from(x[k], num).join(", ");
        return {
            head: [
                { type: "fields", rows: [{ label: { label: "overall" }, value: num(x.overall) }, { label: { label: "rowEffects" }, value: vec("row") }, { label: { label: "colEffects" }, value: vec("col") }] },
                matrixBlock(x.residuals, undefined, undefined, ctx, "residuals"),
            ],
            used: new Set(["overall", "row", "col", "residuals"]),
        };
    },
};
export const FAMILIES = [power, htest, mixed, coxph, survfit, survdiff, rma, emmGrid, emmSummary, arima, prcomp, rArray, medpolish, model];
