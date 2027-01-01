// The R code of the other functions of survival times (rCode): parametric regression, conditional logistic regression,
// concordance, competing risks, restricted means and time-dependent ROC curves; and of the design-based glm and the
// design matrices.
//
// Written for rStats.js (no ported code) from the help pages of survival (survreg, predict.survreg, residuals.survreg,
// clogit, concordance, survSplit), cmprsk (crr, predict.crr, timepoints), survRM2 (rmst2), survivalROC, timeROC, survey
// (svydesign, svyglm) and stats (model.matrix, naresid, dfbetas).
import { groupCode, sampleCode } from "./data.js";
import { eventCode, modelFrameCode, newDataCode } from "./frame.js";
import { familyCode } from "./glm.js";
import { callOf, isObject, naActionOption, optionsOf, rowValuesCode } from "./options.js";
import { flag, kindCode, none, num, oneOf, simple } from "./simple.js";
import { arrays, covariates, statusCode, survivalPackage } from "./survival.js";
import { isRef, isVector, operand, rArg, rCall, ref } from "./text.js";
const code = (v, kind, key, draft) => kindCode(v, kind, key, draft, key);
function written(table, options, draft, prefix = "") {
    return Object.entries(table).filter(([key]) => options[key] !== undefined).map(([key, a]) => {
        const text = kindCode(options[key], a.kind, key, draft, `${prefix}${key}`);
        return text === undefined ? undefined : rArg(a.name, a.code === undefined ? text : a.code(text, options[key]));
    });
}
const keys = (...names) => Object.fromEntries(names.map((k) => [k, "written"]));
const levelsOf = (levels, name) => (isObject(levels) ? levels[name] : undefined);
const labels = (v, option, draft) => groupCode(v, undefined, draft, option);
const ofFit = (r, options, more = {}) => simple({ r, args: ["fit"], ...(options === undefined ? {} : { options }), data: [0], ...more });
const survivalSetup = { packages: ["survival"], setup: ["library(survival)"] };
const SURVREG = {
    dist: oneOf("dist", "weibull", "exponential", "lognormal", "loglogistic", "extreme", "logistic", "gaussian", "loggaussian", "rayleigh", "t"),
    scale: num("scale"), init: { kind: "sample", name: "init" }, parms: num("parms"), df: num("parms"), robust: flag("robust"),
};
const SURVREG_CONTROL = { maxiter: num("maxiter"), relTolerance: num("rel.tolerance"), tolerChol: num("toler.chol") };
const survreg = {
    arity: 4,
    options: { ...keys(...Object.keys(SURVREG), "type", "levels", "time2", "weights", "offset", "strata", "control", ...Object.keys(SURVREG_CONTROL).map((k) => `control.${k}`), "cluster", "intercept", "confLevel", "naAction"), contrasts: "refused" },
    optionsAt: (args) => (typeof args[0] === "string" ? 2 : 3),
    write(args, draft) {
        const formula = typeof args[0] === "string";
        const options = optionsOf(args[formula ? 2 : 3], draft);
        if (options === undefined)
            return undefined;
        const { type, levels, time2, weights, offset, strata, control, cluster, intercept, confLevel, naAction, contrasts } = options;
        if (options.df !== undefined && options.parms !== undefined)
            return draft.refuse("option", "give 'df' or 'parms', not both", { option: "df" });
        if (contrasts !== undefined)
            return draft.refuse("option", "survreg has no argument for contrasts: set them on the factor in R, contrasts(data$g) <- contr.sum(3)", { option: "contrasts" });
        if (control !== undefined && !isObject(control))
            return draft.refuse("value", "'control' must be an object", { option: "control" });
        survivalPackage(draft);
        const settings = written(SURVREG_CONTROL, control ?? {}, draft, "control.");
        if (confLevel !== undefined)
            draft.note("different-in-r", "the intervals are those of confint(fit, level = ) in R.", { option: "confLevel" });
        draft.note("different-in-r", "for a row whose probability underflows (an outlier, data in extreme units) R puts -200 for its log-likelihood, and stops at another fit.", { difference: "D1300" });
        const shared = [...written(SURVREG, options, draft), settings.length === 0 ? "" : settings.includes(undefined) ? undefined : rArg("control", rCall("survreg.control", settings))];
        if (formula) {
            for (const [option, v] of Object.entries({ type, time2, offset, strata, cluster, intercept }))
                if (v !== undefined)
                    return draft.refuse("option", `with a formula, '${option}' is in the formula`, { option });
            const frame = modelFrameCode(args[0], args[1], { levels, columns: typeof weights === "string" ? [weights] : [], allowed: ["Surv", "strata", "cluster"], survival: true }, draft);
            return frame && callOf("survreg", [frame.formula, rArg("data", frame.data), weights === undefined ? "" : rArg("weights", rowValuesCode(weights)), naActionOption(naAction, draft), ...shared]);
        }
        if (naAction !== undefined)
            return draft.refuse("option", "'naAction' belongs to the form with a formula", { option: "naAction" });
        const [time, event, x] = args;
        const kind = type === undefined ? "right" : type;
        if (!["right", "left", "interval", "interval2"].includes(kind))
            return draft.refuse("value", "unknown 'type'", { option: "type" });
        if (time2 !== undefined && (kind === "right" || kind === "left"))
            return draft.refuse("option", "'time2' belongs to the types \"interval\" and \"interval2\"", { option: "time2" });
        const matrix = x === undefined ? { terms: "1", columns: [] } : covariates(x, draft);
        const more = matrix?.columns.map(([name, c]) => [name, c]) ?? [];
        const terms = [matrix?.terms ?? ""];
        if (intercept === false)
            terms.push("0");
        const second = time2 === undefined ? undefined : sampleCode(time2, "time2", draft);
        if (time2 !== undefined)
            more.push(["time2", second]);
        for (const [option, v, term] of [["offset", offset, "offset(off)"], ["strata", strata, "strata(stratum)"]]) {
            if (v === undefined)
                continue;
            terms.push(term);
            more.push([option === "offset" ? "off" : "stratum", option === "offset" ? sampleCode(v, "offset", draft) : labels(v, "strata", draft)]);
        }
        const eventLevels = levelsOf(levels, "event");
        const status = event === undefined ? undefined : kind === "interval" ? sampleCode(event, "event", draft) : statusCode(event, eventLevels === undefined ? undefined : { status: eventLevels }, draft);
        const columns = [["time", sampleCode(time, "time", draft)], ...(event === undefined ? [] : [["status", status]]), ...more];
        if (matrix === undefined || columns.some(([, c]) => c === undefined) || draft.unsupported.length > 0)
            return undefined;
        const surv = ["time", ...(time2 === undefined ? [] : ["time2"]), ...(event === undefined || kind === "interval2" ? [] : ["status"]), ...(kind === "right" ? [] : [`type = "${kind}"`])];
        const used = columns.filter(([name]) => name !== "status" || kind !== "interval2");
        return callOf("survreg", [
            `Surv(${surv.join(", ")}) ~ ${terms.join(" + ")}`, rArg("data", rCall("list", used.map(([name, c]) => rArg(name, c)))),
            weights === undefined ? "" : rArg("weights", sampleCode(weights, "weights", draft) ?? ""), cluster === undefined ? "" : rArg("cluster", labels(cluster, "cluster", draft) ?? ""), ...shared,
        ]);
    },
};
const survregPredict = {
    arity: 2,
    options: { ...keys("type", "p", "newX", "newStrata", "seFit", "newdata"), newOffset: "refused" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        const name = kindCode(fit, "fit", "fit", draft);
        if (options === undefined || name === undefined)
            return undefined;
        const { newX, newStrata, newOffset, newdata } = options;
        if (newOffset !== undefined)
            return draft.refuse("different-in-r", "R leaves the offset of the new data out of the prediction.", { option: "newOffset", difference: "D0656" });
        let frame = "";
        if (newdata !== undefined)
            frame = newDataCode(newdata, draft);
        else if (newX !== undefined) {
            if (isRef(newX))
                return draft.refuse("form", "the new covariates must be written out", { option: "newX" });
            const columns = covariates(newX, draft)?.columns.map(([k, c]) => rArg(k, c));
            if (newStrata !== undefined)
                columns?.push(rArg("stratum", labels(newStrata, "newStrata", draft) ?? ""));
            frame = columns && rCall("data.frame", columns);
        }
        else if (newStrata !== undefined)
            return draft.refuse("option", "'newStrata' goes with 'newX'", { option: "newStrata" });
        survivalPackage(draft);
        // (R's default is the response)
        const type = kindCode(options.type ?? "lp", ["lp", "linear", "link", "response", "quantile", "uquantile"], "type", draft, "type");
        return callOf("predict", [name, frame && rArg("newdata", frame), type && rArg("type", type === '"link"' ? '"lp"' : type), ...written({ p: { kind: "numbers", name: "p" }, seFit: flag("se.fit") }, options, draft)]);
    },
};
const clogit = {
    arity: 4,
    options: keys("method", "levels", "confLevel", "control", "control.eps", "control.iterMax"),
    write([y, x, strata, given], draft) {
        const options = optionsOf(given, draft);
        const matrix = covariates(x, draft);
        if (options === undefined || matrix === undefined)
            return undefined;
        const { levels, confLevel, control } = options;
        const response = statusCode(y, levelsOf(levels, "y") === undefined ? undefined : { status: levelsOf(levels, "y") }, draft);
        const groups = labels(strata, "strata", draft);
        if (control !== undefined && !isObject(control))
            return draft.refuse("value", "'control' must be an object", { option: "control" });
        const settings = written({ eps: num("eps"), iterMax: num("iter.max") }, control ?? {}, draft, "control.");
        if (response === undefined || groups === undefined || settings.includes(undefined))
            return undefined;
        if (confLevel !== undefined)
            draft.note("different-in-r", "the intervals belong to the summary in R: summary(fit, conf.int = ).", { option: "confLevel" });
        survivalPackage(draft);
        const data = rCall(isRef(x) ? "list" : "data.frame", [rArg("y", response), ...matrix.columns.map(([name, c]) => rArg(name, c)), rArg("stratum", groups)]);
        return callOf("clogit", [`y ~ ${matrix.terms} + strata(stratum)`, rArg("data", data), ...written({ method: oneOf("method", "exact", "approximate", "breslow") }, options, draft), settings.length === 0 ? "" : rArg("control", rCall("coxph.control", settings))]);
    },
};
const concordance = {
    arity: 4,
    options: keys("reverse", "weights", "strata"),
    optionsAt: (args) => (args.length <= 2 ? 1 : 3),
    write(args, draft) {
        const ofModel = args.length <= 2;
        const options = optionsOf(args[ofModel ? 1 : 3], draft);
        if (options === undefined)
            return undefined;
        const { weights, strata } = options;
        survivalPackage(draft);
        const reverse = written({ reverse: flag("reverse") }, options, draft);
        if (ofModel) {
            if (options.reverse !== undefined)
                return draft.refuse("option", "R takes no 'reverse' for a fit", { option: "reverse" });
            const other = weights !== undefined ? "weights" : strata !== undefined ? "strata" : undefined;
            if (other !== undefined)
                return draft.refuse("option", `R takes the ${other} from the fit`, { option: other });
            return callOf("concordance", [kindCode(args[0], "fit", "fit", draft)]);
        }
        const [time, status, x] = args;
        const data = arrays(time, status, undefined, undefined, [["x", sampleCode(x, "x", draft)], ...(strata === undefined ? [] : [["stratum", labels(strata, "strata", draft)]])], draft);
        return data && callOf("concordance", [`${data.response} ~ x${strata === undefined ? "" : " + strata(stratum)"}`, rArg("data", data.data), weights === undefined ? "" : rArg("weights", sampleCode(weights, "weights", draft) ?? ""), ...reverse]);
    },
};
const crrCall = simple({
    r: "cmprsk::crr", args: ["sample", "vector", { kind: "matrix", name: "cov1", optional: true }], optionsAt: () => 3,
    options: {
        cov2: { kind: "matrix", name: "cov2" }, tf: { kind: "function", name: "tf" }, cengroup: { kind: "vector", name: "cengroup" }, failcode: { kind: "scalar", name: "failcode" }, cencode: { kind: "scalar", name: "cencode" },
        gtol: num("gtol"), maxiter: num("maxiter"), init: { kind: "sample", name: "init" }, variance: flag("variance"), confLevel: { ignored: true }, names: { ignored: true },
    },
    check(_args, { confLevel, names, cengroup }, draft) {
        if (cengroup !== undefined)
            draft.note("different-in-r", "with censoring groups cmprsk counts only the failures of the own group in a part of the variance: the coefficients agree, the variances differ by about 1%.", { option: "cengroup" });
        if (confLevel !== undefined)
            draft.note("different-in-r", "the intervals belong to the summary in R: summary(fit, conf.int = ).", { option: "confLevel" });
        if (names !== undefined)
            draft.note("different-in-r", "R names the coefficients itself (cov11, cov12, ...).", { option: "names" });
        draft.note("different-in-r", "times of 0, and failure times within rounding error of each other, give another fit in R.", { difference: "D1359" });
        return true;
    },
});
/** The covariates get a name first: cmprsk names the coefficients by the text of the argument, and stops where it is long */
const crr = {
    ...crrCall,
    write([time, status, cov1, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const named = [];
        const byName = (v, name) => {
            if (v === undefined || isRef(v))
                return v;
            const matrix = kindCode(v, "matrix", name, draft);
            if (matrix !== undefined)
                named.push(`${name} <- ${matrix}`);
            return ref(name);
        };
        const first = byName(cov1, "cov1");
        const { cov2 } = options;
        const call = crrCall.write([time, status, first, cov2 === undefined ? options : { ...options, cov2: byName(cov2, "cov2") }], draft);
        return call === undefined || named.length === 0 ? call : `local({ ${named.join("; ")}; ${call} })`;
    },
};
/** A status or an arm as 0 and 1 */
const zeroOne = (v, levels, what, draft) => {
    if (levels !== undefined)
        return eventCode(kindCode(v, "vector", what, draft) ?? "", levels);
    const text = kindCode(v, "vector", what, draft);
    if (!isVector(v))
        return text;
    if (Array.prototype.some.call(v, (u) => u === 2))
        return `(${text}) - 1`;
    return Array.prototype.some.call(v, (u) => typeof u === "boolean") ? rCall("as.integer", [text]) : text;
};
const CODED = "a status or an arm with values other than 0 and 1 is read otherwise in R: write it as 0 and 1.";
const rmst2 = {
    arity: 4,
    options: keys("tau", "covariates", "covariateNames", "confLevel", "levels"),
    write([time, status, arm, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { covariates: x, covariateNames, levels } = options;
        if (isRef(status) || isRef(arm))
            draft.note("different-in-r", CODED, { difference: "D1482" });
        if (covariateNames !== undefined)
            draft.note("different-in-r", "R takes the names of the columns of the matrix.", { option: "covariateNames" });
        if (x !== undefined)
            draft.note("different-in-r", "R stops where a censoring time equals an event time of the same arm.", { option: "covariates", difference: "D1350" });
        draft.packages.add("survRM2");
        return callOf("survRM2::rmst2", [
            sampleCode(time, "time", draft), zeroOne(status, levelsOf(levels, "status"), "status", draft), zeroOne(arm, levelsOf(levels, "arm"), "arm", draft),
            ...written({ tau: num("tau"), covariates: { kind: "table", name: "covariates" }, confLevel: num("alpha", (c) => `1 - ${c}`) }, options, draft),
        ]);
    },
};
const survSplit = {
    arity: 3,
    options: keys("cut", "start", "end", "event", "episode", "id", "zero", "levels"),
    write([formula, data, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        survivalPackage(draft);
        const frame = modelFrameCode(formula, data, { levels: options.levels, survival: true, allowed: ["Surv", "strata", "cluster"], ...(typeof options.id === "string" && isObject(data) && Object.hasOwn(data, options.id) ? { columns: [options.id] } : {}) }, draft);
        draft.note("different-in-r", "a row whose time is missing keeps its row in R with episode 2.", { difference: "D0871" });
        const text = (name) => ({ kind: "string", name });
        return frame && callOf("survSplit", [
            frame.formula, rArg("data", frame.data), ...written({ cut: { kind: "numbers", name: "cut" }, start: text("start"), end: text("end"), event: text("event"), episode: text("episode"), id: text("id"), zero: num("zero") }, options, draft),
        ]);
    },
};
const survivalROC = {
    arity: 4,
    options: keys("predictTime", "levels", "cutValues", "method", "span", "lambda", "window"),
    write([time, status, marker, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { method, span, lambda, levels } = options;
        if (isRef(status))
            draft.note("different-in-r", CODED, { difference: "D1483" });
        draft.note("different-in-r", "at a time before every observed time R's survival can be that after the first time.", { difference: "D1525" });
        draft.packages.add("survivalROC");
        const estimator = method ?? (span !== undefined || lambda !== undefined ? "NNE" : "KM");
        return callOf("survivalROC::survivalROC", [
            rArg("Stime", sampleCode(time, "time", draft) ?? ""), rArg("status", zeroOne(status, levelsOf(levels, "status"), "status", draft) ?? ""), rArg("marker", sampleCode(marker, "marker", draft) ?? ""),
            ...written({ predictTime: num("predict.time"), cutValues: { kind: "sample", name: "cut.values" }, method: oneOf("method", "KM", "NNE"), span: num("span"), lambda: num("lambda"), window: oneOf("window", "symmetric", "asymmetric") }, { ...options, method: estimator }, draft),
        ]);
    },
};
const TIME_ROC = {
    otherMarkers: { kind: "matrix", name: "other_markers" }, cause: num("cause"), weighting: oneOf("weighting", "marginal", "cox", "aalen"), times: { kind: "numbers", name: "times" }, iid: flag("iid"),
};
const timeDependent = (fn, first, more) => ({
    arity: first.length + 4,
    options: keys(...Object.keys(TIME_ROC), ...Object.keys(more)),
    write(args, draft) {
        const options = optionsOf(args[first.length + 3], draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("timeROC");
        draft.setup.push("library(timeROC)");
        const { times, iid } = options;
        if (typeof times === "number" || isRef(times) || (isVector(times) && times.length === 1))
            draft.note("different-in-r", "R adds the time 0 before a single time, with NA there.", { option: "times", difference: "D0787" });
        if (iid === true)
            draft.note("different-in-r", "with tied times R's standard errors are other ones.", { option: "iid", difference: "D0788" });
        draft.note("different-in-r", "where the events of the other causes come only at or after the last time, R gives the form without competing risks.", { difference: "D1531" });
        const names = [...first, "T", "delta", "marker"];
        return callOf(`timeROC::${fn}`, [...names.map((name, i) => { const c = kindCode(args[i], i < first.length ? "number" : "sample", name, draft); return c && rArg(name, c); }), ...written({ ...TIME_ROC, ...more }, { ...options, cause: options.cause ?? 1 }, draft)]);
    },
});
const svyglm = {
    arity: 3,
    options: { ...keys("weights", "family", "family.family", "family.link", "family.variance", "family.theta", "family.link.power", "levels", "link", "link.power", "epsilon", "maxit"), "family.thetaEstimated": "refused" },
    write([x, y, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { weights, family, link, levels } = options;
        const matrix = covariates(isVector(x) && !isVector(x[0]) ? Array.from(x, (v) => [v]) : x, draft);
        const response = levelsOf(levels, "y") === undefined ? kindCode(y, "vector", "y", draft) : eventCode(kindCode(y, "vector", "y", draft) ?? "", levelsOf(levels, "y"));
        if (isRef(x))
            return draft.refuse("form", "the covariates must be written out: R's design takes a data frame");
        const w = code(weights, "sample", "weights", draft);
        const fam = familyCode(family, link, draft);
        if (matrix === undefined || response === undefined || w === undefined || fam === undefined)
            return undefined;
        draft.packages.add("survey");
        draft.note("different-in-r", "rows with missing values: R's design keeps them in its number of rows, and its standard errors are slightly larger.", { difference: "D1315" });
        const settings = written({ epsilon: num("epsilon"), maxit: num("maxit") }, options, draft);
        const data = rCall("data.frame", [rArg("y", response), ...matrix.columns.map(([name, c]) => rArg(name, c)), rArg("w", w)]);
        return callOf("survey::svyglm", [
            `y ~ ${matrix.terms}`, rArg("design", rCall("survey::svydesign", ["ids = ~1", "weights = ~w", rArg("data", data)])), fam.text === undefined ? "" : rArg("family", fam.text),
            settings.length === 0 ? "" : settings.includes(undefined) ? undefined : rArg("control", rCall("list", settings)),
        ]);
    },
};
const modelMatrix = {
    arity: 3,
    options: keys("contrasts", "levels"),
    write([formula, data, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { contrasts, levels } = options;
        const frame = modelFrameCode(formula, data, { levels, oneSided: typeof formula === "string" && /^\s*~/.test(formula) }, draft);
        if (contrasts !== undefined && !isObject(contrasts) && !isRef(contrasts))
            return draft.refuse("value", "the contrasts must be an object, the name of a contrast per variable", { option: "contrasts" });
        const chosen = contrasts === undefined ? "" : kindCode(contrasts, "scalars", "contrasts", draft, "contrasts");
        return frame && callOf("model.matrix", [frame.formula, rArg("data", frame.data), chosen && rArg("contrasts.arg", chosen)]);
    },
};
export const SURVIVAL_MORE = {
    survreg,
    survregPredict,
    survregResiduals: ofFit("residuals", { type: oneOf("type", "response", "deviance", "working", "dfbeta", "dfbetas", "ldcase", "ldresp", "ldshape", "matrix"), weighted: flag("weighted") }, {
        ...survivalSetup, notes: [{ message: "for interval-censored rows R's derivatives, and its centre of an interval, are other values than those of the likelihood.", difference: "D0652" }],
    }),
    clogit,
    concordance,
    crr,
    predictCrr: simple({ r: "predict", args: ["fit", { kind: "matrix", name: "cov1", optional: true }, { kind: "matrix", name: "cov2", optional: true }], packages: ["cmprsk"], setup: ["library(cmprsk)"] }),
    timepoints: simple({ r: "cmprsk::timepoints", args: ["fit", "sample"] }),
    rmst2,
    survSplit,
    survivalROC,
    timeROC: timeDependent("timeROC", [], { roc: flag("ROC") }),
    seSpPPVNPV: timeDependent("SeSpPPVNPV", ["cutpoint"], {}),
    timeROCConfint: ofFit("confint", { level: num("level"), nSim: num("n.sim") }, {
        packages: ["timeROC"], setup: ["library(timeROC)"], notes: [{ code: "random", message: "The simultaneous band is simulated: set.seed() before the call and setSeed() of rStats.js with the same number give the same values." }],
    }),
    timeROCCompare: simple({
        r: "timeROC::compare", args: ["fit", "fit"], data: [0, 1], options: { adjusted: flag("adjusted") },
        check(_args, { adjusted }, draft) {
            if (adjusted === true)
                draft.note("different-in-r", "R integrates with random numbers for the adjusted p-values: they differ by about 1e-3.", { option: "adjusted" });
            return true;
        },
    }),
    timeROCAucCurve: none(2, ["level", "nSim", "fp"], "plotAUCcurve of timeROC draws the curve and returns no values: timeROC and timeROCConfint give the areas and their intervals.", { difference: "D0795" }),
    timeROCAucDiff: none(3, ["level", "fp"], "plotAUCcurveDiff of timeROC draws the curve and returns no values.", { difference: "D0795" }),
    tmergeCounts: { arity: 1, options: {}, write: ([x], draft) => { const c = kindCode(x, "fit", "x", draft); if (c !== undefined)
            survivalPackage(draft); return c && `attr(${c}, "tcount")`; } },
    svyglm,
    modelMatrix,
    naResid: simple({ r: "naresid", args: [{ kind: "fit", code: (c) => `${operand(c)}$na.action` }, "vector"] }),
    glmCovratio: simple({ r: "covratio", args: ["fit"] }),
    glmDfbetas: simple({ r: "dfbetas", args: ["fit"] }),
    glmDffits: simple({ r: "dffits", args: ["fit"] }),
};
