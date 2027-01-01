// The R code of the analysis of survival times (rCode).
//
// Written for rStats.js (no ported code) from the help pages of survival (survfit, survdiff, coxph, coxph.control,
// cox.zph, residuals.coxph, survfit.coxph, tmerge) and cmprsk (cuminc).
import { columnsCode, groupCode, sampleCode } from "./data.js";
import { eventCode, modelFrameCode, newDataCode } from "./frame.js";
import { fitCode } from "./glmMethods.js";
import { callOf, choiceOption, isObject, naActionOption, numberOption, optionsOf, rowValuesCode } from "./options.js";
import { matrixCode } from "./tables.js";
import { isRef, isVector, rArg, rCall, rName, rScalar, rString, rVector } from "./text.js";
/** Surv() and strata() are found in a formula only with the package attached */
export function survivalPackage(draft) {
    draft.packages.add("survival");
    if (!draft.setup.includes("library(survival)"))
        draft.setup.unshift("library(survival)");
}
const booleanArgument = (options, key, draft, name = key) => {
    const v = options[key];
    if (v === undefined)
        return "";
    return typeof v === "boolean" || isRef(v) ? rArg(name, rScalar(v)) : draft.refuse("value", `'${key}' must be true or false`, { option: key });
};
const labelsCode = (v, option, draft) => isRef(v) || isVector(v) ? rVector(v) : draft.refuse("value", `'${option}' must be an array of labels or an R expression`, { option });
/** The status of the forms with arrays: 0/1, 1/2 or true/false, or two values given by levels.status */
export function statusCode(status, levels, draft) {
    const given = isObject(levels) ? levels.status : undefined;
    if (!isRef(status) && !isVector(status))
        return draft.refuse("form", "the status must be an array or an R expression");
    if (given !== undefined)
        return eventCode(rVector(status), given);
    if (isVector(status) && Array.prototype.some.call(status, (v) => typeof v === "string" && v !== ""))
        return draft.refuse("value", "a status of strings needs its levels, { status: [censored, event] }", { option: "levels" });
    return rVector(status);
}
/** The list the formula takes its variables from, and Surv(): the forms with arrays */
export function arrays(time, status, start, levels, more, draft) {
    survivalPackage(draft);
    const columns = [["time", sampleCode(time, "time", draft)], ["status", statusCode(status, levels, draft)]];
    if (start !== undefined)
        columns.unshift(["start", sampleCode(start, "start", draft)]);
    columns.push(...more.map(([name, code]) => [name, code]));
    if (columns.some(([, code]) => code === undefined))
        return undefined;
    return { response: `Surv(${start === undefined ? "" : "start, "}time, status)`, data: rCall("list", columns.map(([name, code]) => rArg(name, code))) };
}
const CONF_TYPES = ["log", "log-log", "plain", "none", "logit", "arcsin"];
/** conf.type, with the abbreviations of rStats.js */
function confTypeOption(options, draft, choices = CONF_TYPES) {
    const { confType } = options;
    if (typeof confType !== "string" || choices.includes(confType))
        return choiceOption(options, "confType", choices, draft, "conf.type");
    const hits = confType === "" ? [] : choices.filter((c) => c.startsWith(confType));
    // ("log-" is log-log, "logi" logit)
    return hits.length === 1 ? rArg("conf.type", rString(hits[0])) : draft.refuse("value", "unknown 'confType'", { option: "confType" });
}
const COLLAPSE = "where the curve of a group ends with events only, or weights are not whole numbers, R's standard error of the restricted mean is another one for a robust variance.";
const survfitCode = {
    arity: 3,
    options: {
        group: "written", levels: "written", start: "written", id: "written", weights: "written", ctype: "written", stype: "written", robust: "written", cluster: "written",
        rmean: "written", confType: "written", confInt: "written", scale: "written", naAction: "written", newdata: "written", times: "written",
    },
    optionsAt: (args) => (isRef(args[0]) && args.length < 3 && (args.length === 1 || isObject(args[1])) ? 1 : 2),
    write(args, draft) {
        const [first, second, given] = args;
        // (survfit(fit, options): the curves of a Cox model)
        if (isRef(first) && args.length < 3 && (args.length === 1 || isObject(second)))
            return survfitCoxphCode.write([first, second], draft);
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { group, levels, start, id, weights, cluster, rmean, scale, naAction, newdata, times } = options;
        for (const [option, v] of Object.entries({ newdata, times }))
            if (v !== undefined)
                return draft.refuse("option", `'${option}' belongs to the curves of a Cox model`, { option });
        let head;
        if (typeof first === "string") {
            for (const [option, v] of Object.entries({ group, start }))
                if (v !== undefined)
                    return draft.refuse("option", `with a formula, '${option}' is in the formula`, { option });
            survivalPackage(draft);
            const named = [id, weights, cluster].filter((v) => typeof v === "string");
            const frame = modelFrameCode(first, second, { levels, columns: named, allowed: ["Surv", "strata"], survival: true }, draft);
            if (frame === undefined)
                return undefined;
            const rows = (key, v) => (v === undefined ? "" : rArg(key, rowValuesCode(v)));
            head = [frame.formula, rArg("data", frame.data), rows("weights", weights), rows("id", id), rows("cluster", cluster), naActionOption(naAction, draft)];
        }
        else {
            if (naAction !== undefined)
                return draft.refuse("option", "'naAction' belongs to the form with a formula", { option: "naAction" });
            const data = arrays(first, second, start, levels, group === undefined ? [] : [["group", groupCode(group, isObject(levels) && levels.group !== undefined ? { group: levels.group } : undefined, draft, "group")]], draft);
            if (data === undefined)
                return undefined;
            const rows = (key, v) => (v === undefined ? "" : ((t) => t && rArg(key, t))(labelsCode(v, key, draft)));
            head = [`${data.response} ~ ${group === undefined ? "1" : "group"}`, rArg("data", data.data), rows("weights", weights), rows("id", id), rows("cluster", cluster)];
        }
        const fit = callOf("survfit", [
            ...head, numberOption(options, "ctype", "ctype", draft), numberOption(options, "stype", "stype", draft), booleanArgument(options, "robust", draft),
            confTypeOption(options, draft), numberOption(options, "confInt", "conf.int", draft),
        ]);
        // (the restricted mean and the scale belong to the summary)
        if (fit === undefined || (rmean === undefined && scale === undefined))
            return fit;
        if (options.robust !== undefined || cluster !== undefined || weights !== undefined)
            draft.note("different-in-r", COLLAPSE, { option: "rmean", difference: "D1696" });
        if (rmean !== undefined && typeof rmean !== "number" && !isRef(rmean) && !["none", "common", "individual"].includes(rmean))
            return draft.refuse("value", "'rmean' must be \"none\", \"common\", \"individual\" or a number", { option: "rmean" });
        return callOf("summary", [fit, rArg("censored", "TRUE"), rmean === undefined ? "" : rArg("rmean", rScalar(rmean)), numberOption(options, "scale", "scale", draft)]);
    },
};
const survdiffCode = {
    arity: 4,
    options: { rho: "written", levels: "written" },
    write([time, status, group, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        if (typeof time === "string")
            return draft.refuse("form", "survdiff takes the times, the status and the groups as arrays");
        const { levels } = options;
        const groups = groupCode(group, isObject(levels) && levels.group !== undefined ? { group: levels.group } : undefined, draft, "group");
        const data = arrays(time, status, undefined, levels, [["group", groups]], draft);
        return data && callOf("survdiff", [`${data.response} ~ group`, rArg("data", data.data), numberOption(options, "rho", "rho", draft)]);
    },
};
const CONTROL = { eps: "eps", iterMax: "iter.max", tolerChol: "toler.chol", tolerInf: "toler.inf", timefix: "timefix" };
/** What coxph takes in both forms */
function coxphArguments(options, draft) {
    const { init, control, confLevel, nocenter } = options;
    let controls = "";
    if (isRef(control))
        controls = rArg("control", control.text);
    else if (control !== undefined) {
        if (!isObject(control))
            return draft.refuse("value", "'control' must be an object", { option: "control" });
        const unknown = Object.keys(control).find((key) => !Object.hasOwn(CONTROL, key));
        if (unknown !== undefined)
            return draft.refuse("option", `unknown option 'control.${unknown}'`, { option: `control.${unknown}` });
        controls = rArg("control", rCall("coxph.control", Object.entries(control).filter(([, v]) => v !== undefined).map(([key, v]) => rArg(CONTROL[key], rScalar(v)))));
    }
    if (confLevel !== undefined)
        draft.note("different-in-r", `the intervals belong to the summary in R: summary(fit, conf.int = ${rScalar(confLevel)}).`, { option: "confLevel" });
    draft.note("different-in-r", "where the partial likelihood has no finite maximum, the coefficients of both are only where the iterations stopped, and differ.");
    return [
        choiceOption(options, "ties", ["efron", "breslow", "exact"], draft), init === undefined ? "" : rArg("init", rVector(init)), booleanArgument(options, "robust", draft), controls,
        nocenter === undefined ? "" : rArg("nocenter", rVector(nocenter)),
    ];
}
const COXPH_OPTIONS = {
    weights: "written", levels: "written", ties: "written", init: "written", control: "written", confLevel: "written", robust: "written",
    "control.eps": "written", "control.iterMax": "written", "control.tolerChol": "written", "control.tolerInf": "written", "control.timefix": "written",
};
/** The columns of a matrix of covariates as x1, x2, ... in a list; an R expression stays a matrix x */
export function covariates(x, draft) {
    if (isRef(x))
        return { terms: "x", columns: [["x", x.text]] };
    const rows = matrixCode(x, draft, "'x'", () => true)?.rows;
    if (rows === undefined)
        return undefined;
    const names = rows[0].map((_, j) => `x${j + 1}`);
    return { terms: names.join(" + "), columns: names.map((name, j) => [name, rVector(rows.map((r) => r[j]))]) };
}
/** coxph of arrays: coxph(time, status, x, options) */
function coxphArrays([time, status, x], options, draft) {
    const { start, strata, levels, weights, id, cluster } = options;
    const matrix = covariates(x, draft);
    if (matrix === undefined)
        return undefined;
    const more = [...matrix.columns];
    if (strata !== undefined)
        more.push(["stratum", labelsCode(strata, "strata", draft)]);
    const data = arrays(time, status, start, levels, more, draft);
    const args = coxphArguments(options, draft);
    if (data === undefined || args === undefined)
        return undefined;
    const rows = (key, v) => (v === undefined ? "" : ((t) => t && rArg(key, t))(labelsCode(v, key, draft)));
    return callOf("coxph", [
        `${data.response} ~ ${matrix.terms}${strata === undefined ? "" : " + strata(stratum)"}`, rArg("data", data.data), rows("weights", weights), rows("id", id), rows("cluster", cluster), ...args,
    ]);
}
const coxphCode = {
    arity: 4,
    options: { ...COXPH_OPTIONS, id: "written", tt: "written", contrasts: "refused", naAction: "written", start: "written", strata: "written", nocenter: "written", cluster: "written" },
    optionsAt: (args) => (typeof args[0] === "string" ? 2 : 3),
    write(args, draft) {
        const formula = typeof args[0] === "string";
        const options = optionsOf(args[formula ? 2 : 3], draft);
        if (options === undefined)
            return undefined;
        const { weights, id, levels, tt, contrasts, naAction } = options;
        if (!formula) {
            for (const [option, v] of Object.entries({ tt, contrasts, naAction }))
                if (v !== undefined)
                    return draft.refuse("option", `'${option}' belongs to the form with a formula`, { option });
            return coxphArrays(args, options, draft);
        }
        for (const option of ["start", "strata", "cluster", "nocenter"])
            if (options[option] !== undefined)
                return draft.refuse("option", `with a formula, '${option}' is not an option`, { option });
        if (contrasts !== undefined)
            return draft.refuse("option", "coxph has no argument for contrasts: set them on the factor in R, contrasts(data$g) <- contr.sum(3)", { option: "contrasts" });
        if (tt !== undefined && !isRef(tt))
            return draft.refuse("option", "a function of JavaScript has no R code: give an R function(x, t, ...) as an R expression", { option: "tt" });
        survivalPackage(draft);
        const frame = modelFrameCode(args[0], args[1], {
            levels, columns: [weights, id].filter((v) => typeof v === "string"), allowed: ["Surv", "strata", "cluster", "tt", "frailty", "frailty.gamma", "frailty.gaussian"], survival: true,
        }, draft);
        const more = coxphArguments(options, draft);
        if (frame === undefined || more === undefined)
            return undefined;
        if (tt !== undefined)
            draft.note("different-in-r", "with weights or a robust variance, R's standard errors of a model with tt() take the split rows as independent.", { option: "tt", difference: "D1609" });
        const rows = (key, v) => (v === undefined ? "" : rArg(key, rowValuesCode(v)));
        return callOf("coxph", [frame.formula, rArg("data", frame.data), rows("weights", weights), rows("id", id), naActionOption(naAction, draft), tt === undefined ? "" : rArg("tt", rScalar(tt)), ...more]);
    },
};
const coxZphCode = {
    arity: 2,
    options: { transform: "written", terms: "written", collapseTerms: "written", global: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { terms, collapseTerms, transform } = options;
        if (typeof transform === "function")
            return draft.refuse("option", "a function of JavaScript has no R code: give an R function as an R expression", { option: "transform" });
        if (terms !== undefined && terms !== false && !isRef(terms))
            return draft.refuse("option", "R takes the terms from the formula of the fit: groups of columns cannot be given", { option: "terms" });
        if (collapseTerms !== undefined && collapseTerms !== true)
            return draft.refuse("option", "R's cox.zph has no table with a grouped term's columns kept apart: give 'terms' false", { option: "collapseTerms" });
        survivalPackage(draft);
        return callOf("cox.zph", [
            fitCode(fit, draft), choiceOption(options, "transform", ["km", "rank", "identity", "log"], draft), terms === undefined ? "" : rArg("terms", rScalar(terms)), booleanArgument(options, "global", draft),
        ]);
    },
};
const coxphResidualsCode = {
    arity: 2,
    options: { type: "written", weighted: "written", collapse: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { collapse, type, weighted } = options;
        if (type === "deviance" && weighted !== undefined && weighted !== false)
            draft.note("different-in-r", "for a fit with weights R's weighted deviance residuals of the events are other numbers.", { option: "weighted", difference: "D1610" });
        let groups = "";
        if (collapse !== undefined && collapse !== false)
            groups = collapse === true ? rArg("collapse", "TRUE") : ((t) => t && rArg("collapse", t))(labelsCode(collapse, "collapse", draft));
        survivalPackage(draft);
        return callOf("residuals", [
            fitCode(fit, draft), choiceOption(options, "type", ["score", "dfbeta", "dfbetas", "martingale", "deviance", "schoenfeld", "scaledsch", "partial"], draft),
            booleanArgument(options, "weighted", draft), groups,
        ]);
    },
};
const CURVES = { newdata: "written", confType: "written", confInt: "written", times: "written", scale: "written" };
/** survfitCoxph(fit, options) or survfitCoxph(time, status, x, options) */
const survfitCoxphCode = {
    arity: 4,
    options: { ...COXPH_OPTIONS, ...CURVES, start: "written", strata: "written", nocenter: "written" },
    optionsAt: (args) => (args.length <= 2 ? 1 : 3),
    write(args, draft) {
        const arraysGiven = args.length > 2;
        const options = optionsOf(args[arraysGiven ? 3 : 1], draft);
        if (options === undefined)
            return undefined;
        const { newdata, times, scale } = options;
        let fit;
        let data = "";
        if (arraysGiven) {
            fit = coxphArrays(args, options, draft);
            if (newdata !== undefined) {
                if (isRef(args[2]) || isRef(newdata))
                    return draft.refuse("form", "new data need the covariates written out, or a fit with a formula", { option: "newdata" });
                const columns = covariates(newdata, draft)?.columns;
                data = columns && rCall("data.frame", columns.map(([name, code]) => rArg(name, code)));
            }
        }
        else {
            const other = Object.keys(options).find((key) => options[key] !== undefined && !Object.hasOwn(CURVES, key));
            if (other !== undefined)
                return draft.refuse("option", `'${other}' belongs to the fit`, { option: other });
            survivalPackage(draft);
            fit = fitCode(args[0], draft);
            if (newdata !== undefined)
                data = newDataCode(newdata, draft);
        }
        const curves = callOf("survfit", [
            fit, data && rArg("newdata", data), confTypeOption(options, draft, ["log", "log-log", "plain", "none"]), numberOption(options, "confInt", "conf.int", draft),
        ]);
        if (curves === undefined || (times === undefined && scale === undefined))
            return curves;
        if (times !== undefined)
            draft.note("different-in-r", "the standard errors of R's summary are those of the survival; rStats.js gives those of the cumulative hazard (R's divided by the survival).", { option: "times", difference: "D1537" });
        return callOf("summary", [curves, times === undefined ? "" : rArg("times", rVector(times)), numberOption(options, "scale", "scale", draft)]);
    },
};
const cumincCode = {
    arity: 3,
    options: { group: "written", strata: "written", rho: "written", cencode: "written", levels: "written" },
    write([time, status, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { group, strata, cencode, levels } = options;
        const order = isObject(levels) ? levels : {};
        if (levels !== undefined && order.status !== undefined)
            draft.note("level-order", "R gives the curves of the causes in its own order.", { option: "levels" });
        if (strata !== undefined)
            draft.note("different-in-r", "for a test that cannot be computed R gives a statistic of -1, rStats.js NaN.", { option: "strata" });
        draft.packages.add("cmprsk");
        const groups = group === undefined ? "" : groupCode(group, order.group === undefined ? undefined : { group: order.group }, draft, "group");
        const stratum = strata === undefined ? "" : labelsCode(strata, "strata", draft);
        return callOf("cmprsk::cuminc", [
            rArg("ftime", sampleCode(time, "time", draft) ?? ""), rArg("fstatus", labelsCode(status, "status", draft) ?? ""), groups && rArg("group", groups), stratum && rArg("strata", stratum),
            numberOption(options, "rho", "rho", draft), cencode === undefined ? "" : rArg("cencode", rScalar(cencode)),
        ]);
    },
};
const tmergeCode = {
    arity: 3,
    options: {
        id: "written", ops: "written", tstart: "written", tstop: "written", idname: "written", tstartname: "written", tstopname: "written", delay: "written", naRm: "written", tdcstart: "written",
    },
    write([data1, data2, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { id, ops = {}, tstart, tstop, idname, tstartname, tstopname, naRm } = options;
        const all = (d) => (isObject(d) ? Object.keys(d) : []);
        const one = columnsCode(data1, all(data1), draft);
        const two = columnsCode(data2, all(data2), draft);
        if (one === undefined || two === undefined)
            return undefined;
        if (typeof id !== "string")
            return draft.refuse("value", "'id' must name a column of both data sets", { option: "id" });
        if (!isObject(ops))
            return draft.refuse("value", "'ops' must be an object", { option: "ops" });
        const column = (v, option) => (v === undefined ? "" : typeof v === "string" ? rName(v) : draft.refuse("value", `'${option}' must name a column`, { option }));
        const operations = Object.entries(ops).map(([name, o]) => {
            if (!isObject(o) || !["tdc", "cumtdc", "event", "cumevent"].includes(o.type))
                return draft.refuse("value", `unknown operation for '${name}'`, { option: "ops" });
            if (o.type === "cumevent")
                draft.note("different-in-r", "R's cumevent also counts the events at or before a subject's start.", { option: "ops", difference: "D1360" });
            const parts = [column(o.time, "ops"), column(o.value, "ops"), o.init === undefined ? "" : rScalar(o.init)];
            return parts.includes(undefined) ? undefined : rArg(rName(name), rCall(o.type, parts.filter((p) => p !== "")));
        });
        if (tstartname !== undefined || tstopname !== undefined)
            draft.note("different-in-r", "R stops where the first data set is a result of tmerge already: give the names in the first call.", { option: tstartname === undefined ? "tstopname" : "tstartname" });
        const names = Object.entries({ idname, tstartname, tstopname }).filter(([, v]) => v !== undefined).map(([key, v]) => rArg(key, rScalar(v)));
        const settings = [...names, numberOption(options, "delay", "delay", draft), naRm === undefined ? "" : rArg("na.rm", rScalar(naRm)), numberOption(options, "tdcstart", "tdcstart", draft)];
        if (settings.includes(undefined))
            return undefined;
        const more = settings.filter((s) => s !== "");
        survivalPackage(draft);
        const at = (key, v) => ((c) => c && rArg(key, c))(column(v, key));
        return callOf("tmerge", [one, two, rArg("id", rName(id)), ...operations, at("tstart", tstart), at("tstop", tstop), more.length === 0 ? "" : rArg("options", rCall("list", more))]);
    },
};
export const SURVIVAL = {
    survfit: survfitCode,
    survdiff: survdiffCode,
    coxph: coxphCode,
    coxZph: coxZphCode,
    coxphResiduals: coxphResidualsCode,
    survfitCoxph: survfitCoxphCode,
    cuminc: cumincCode,
    tmerge: tmergeCode,
};
