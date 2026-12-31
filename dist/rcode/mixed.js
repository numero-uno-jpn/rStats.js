// The R code of the mixed models (rCode): lmer and glmer, and the functions of their fits.
//
// Written for rStats.js (no ported code) from the help pages of lme4 (lmer, glmer, lmerControl, predict.merMod,
// confint.merMod) and lmerTest (lmer, summary, anova, contest, ls_means, ranova, step).
//
// lme4's optimiser stops a little short of the optimum, which rStats.js computes: the fits are written with a control
// that lets it go on. In random data the standard errors of lmer then agree to 4e-8 (5e-5 without it), and those of glmer,
// whose inner iterations need a smaller tolerance as well, mostly to 1e-6 (1e-4 without it).
import { formulaOption, modelFrameCode, newDataCode } from "./frame.js";
import { linkCode } from "./glm.js";
import { fitCode } from "./metafor.js";
import { booleanOption, callOf, contrastsOption, exactly, isObject, naActionOption, numberOption, optionsOf, rowValuesCode } from "./options.js";
import { isRef, isVector, rArg, rCall, rScalar, rString, rVector } from "./text.js";
const CONTRASTS = new Set(["contr.treatment", "contr.sum", "contr.helmert", "contr.poly"]);
// ---------------------------------------------------------------------------------------------------------------
// the fits
/** The checks of lme4's control that change what a fit stops on or tells */
const CHECKS = [
    "check.nobs.vs.rankZ", "check.nobs.vs.nlev", "check.nlev.gtreq.5", "check.nlev.gtr.1", "check.nobs.vs.nRE", "check.rankX", "check.scaleX", "check.formula.LHS",
];
/** Its settings of the optimiser: they change nothing in rStats.js, and the code has its own */
const OPTIMISER = [
    "optimizer", "restart_edge", "boundary.tol", "calc.derivs", "use.last.params", "sparseX", "standardize.X", "autoscale", "check.conv.nobsmax",
    "check.conv.nparmax", "check.conv.grad", "check.conv.hess", "optCtrl", "mod.type", "tolPwrss", "compDev", "nAGQ0initStep",
];
/** Those of glmerControl alone */
const GLMER_ONLY = ["tolPwrss", "compDev", "nAGQ0initStep", "check.response.not.const"];
const CONTROL = Object.fromEntries([
    "control", ...[...CHECKS, "check.response.not.const", "check.conv.singular", "check.conv.singular.action", "check.conv.singular.tol", ...OPTIMISER].map((k) => `control.${k}`),
].map((k) => [k, "written"]));
/** The control of a fit: the checks given, and the settings that take the optimiser to the optimum */
function controlOption(control, generalised, draft) {
    if (control !== undefined && (!isObject(control) || isVector(control))) {
        return draft.refuse("value", "the control must be an object: the code has a control of its own, for the exact optimum", { option: "control" });
    }
    const args = generalised
        ? [`optimizer = "bobyqa"`, "optCtrl = list(rhoend = 1e-9, maxfun = 1e5)", "tolPwrss = 1e-12"]
        : [`optimizer = "bobyqa"`, "optCtrl = list(rhoend = 1e-10, maxfun = 1e5)"];
    for (const [key, v] of Object.entries(control ?? {})) {
        const option = `control.${key}`;
        if (v === undefined)
            continue;
        if (!generalised && GLMER_ONLY.includes(key))
            return draft.refuse("option", `'${key}' is a setting of glmer alone`, { option });
        if (OPTIMISER.includes(key))
            continue;
        if (key === "check.conv.singular") {
            const { action, tol } = (isObject(v) ? v : { action: v });
            if (!["ignore", "warning", "message", "stop", undefined].includes(action) || (tol !== undefined && typeof tol !== "number"))
                return draft.refuse("value", `unknown '${key}'`, { option });
            args.push(rArg(key, rCall("lme4::.makeCC", [rArg("action", rString(action ?? "message")), rArg("tol", rScalar(tol ?? 1e-4))])));
        }
        else if (CHECKS.includes(key) || key === "check.response.not.const") {
            if (typeof v !== "string")
                return draft.refuse("value", `'${key}' must be a string`, { option });
            args.push(rArg(key, rString(v)));
        }
        else
            return draft.refuse("option", `unknown option '${key}' of the control`, { option });
    }
    return rArg("control", rCall(generalised ? "lme4::glmerControl" : "lme4::lmerControl", args));
}
/** The rows to use: booleans, or 0-based indices, which R counts from 1 */
function subsetOption(subset, draft) {
    if (subset === undefined)
        return "";
    if (isRef(subset))
        return rArg("subset", subset.text);
    const rows = isVector(subset) ? Array.from(subset) : [];
    if (rows.length > 0 && rows.every((v) => Number.isInteger(v) && v >= 0))
        return rArg("subset", rVector(rows.map((v) => v + 1)));
    if (rows.length > 0 && rows.every((v) => typeof v === "boolean" || v === null))
        return rArg("subset", rVector(rows));
    return draft.refuse("value", "'subset' must hold booleans or 0-based indices", { option: "subset" });
}
const FIT = {
    weights: "written", offset: "written", subset: "written", contrasts: "written", levels: "written", start: "written", "start.theta": "written", naAction: "written", ...CONTROL,
};
/** The arguments both fits take, after the formula */
function fitArguments(formula, data, options, generalised, factorResponse, own, draft) {
    const { weights, offset, subset, contrasts, levels, naAction, control } = options;
    const columns = [weights, offset].filter((v) => typeof v === "string");
    const frame = modelFrameCode(formula, data, { levels, columns, factorResponse, bars: true }, draft);
    if (frame === undefined)
        return undefined;
    if (weights !== undefined) {
        draft.note("different-in-r", "rows of weight 0 count as observations in R; rStats.js leaves them out.", { option: "weights", difference: generalised ? "D1643" : "D1567" });
    }
    return [
        frame.formula,
        rArg("data", frame.data),
        ...own,
        weights === undefined ? "" : rArg("weights", rowValuesCode(weights)),
        offset === undefined ? "" : rArg("offset", rowValuesCode(offset)),
        subsetOption(subset, draft),
        contrastsOption(contrasts, CONTRASTS, draft),
        naActionOption(naAction, draft),
        controlOption(control, generalised, draft),
    ];
}
/** lmer(formula, data, options): by lmerTest, whose summary and anova have the degrees of freedom */
export const lmerCode = {
    options: { REML: "written", ...FIT, ...Object.fromEntries(GLMER_ONLY.map((k) => [`control.${k}`, "refused"])) },
    write([formula, data, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const theta = isObject(options.start) && !isVector(options.start) ? options.start.theta : options.start;
        const args = fitArguments(formula, data, options, false, false, [
            booleanOption(options, "REML", "REML", draft),
            theta === undefined ? "" : rArg("start", rVector(theta)),
        ], draft);
        // (a term other than (1 | g))
        if (typeof formula === "string" && formula.replace(/\(\s*1\s*\|/g, "").includes("|")) {
            draft.note("different-in-r", "with random slopes R's optimiser can stop at a local maximum of lower likelihood, also with the control of this code.");
        }
        draft.packages.add("lme4").add("lmerTest");
        return args && callOf("lmerTest::lmer", args);
    },
};
const GLMER_FAMILIES = ["gaussian", "binomial", "poisson", "Gamma", "inverse.gaussian"];
/** glmer(formula, data, options) */
export const glmerCode = {
    options: { family: "written", link: "written", nAGQ: "written", mustart: "written", etastart: "written", "start.fixef": "written", ...FIT },
    write([formula, data, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { link, nAGQ, start, mustart, etastart } = options;
        let family;
        let name;
        if (isRef(options.family)) {
            if (link !== undefined)
                return draft.refuse("option", "with the family as an R expression, write the link in that expression", { option: "link" });
            family = options.family.text;
        }
        else {
            name = GLMER_FAMILIES.find((f) => f === (options.family ?? "gaussian"));
            if (name === undefined)
                return draft.refuse("value", "unknown family", { option: "family" });
            if (name === "gaussian" && (link ?? "identity") === "identity")
                return draft.refuse("value", "a gaussian model with the identity link is a linear mixed model: use lmer", { option: "family", difference: "D0559" });
            const written = link === undefined ? "" : linkCode(name, link, "link", draft);
            if (written === undefined)
                return undefined;
            family = rCall(name, written === "" ? [] : [written]);
        }
        if (nAGQ !== undefined && !isRef(nAGQ) && !(Number.isInteger(nAGQ) && nAGQ >= 0))
            return draft.refuse("value", "'nAGQ' must be an integer, 0 or more", { option: "nAGQ" });
        if (typeof nAGQ === "number" && nAGQ > 1) {
            if (name !== undefined && name !== "binomial" && name !== "poisson")
                return draft.refuse("different-in-r", "for this family R's quadrature holds the dispersion at 1.", { option: "nAGQ", difference: "D0558" });
            draft.note("different-in-r", "with nAGQ above 1 R's logLik, AIC, BIC and deviance leave out a constant of the data; the estimates are the same.", { option: "nAGQ", difference: "D0557" });
        }
        if (start !== undefined && !isRef(start) && (!isObject(start) || isVector(start)))
            return draft.refuse("value", "'start' must be an object with theta or fixef", { option: "start" });
        const starts = isObject(start) ? Object.entries(start).filter(([, v]) => v !== undefined).map(([key, v]) => rArg(key, rVector(v))) : [];
        draft.note("different-in-r", "R's optimiser stops a little short of the optimum, also with the control of this code: most values agree to 5 digits or more, some standard errors to 3, those near 0 to fewer. Where R warns about its Hessian or its convergence (Gamma above all) its standard errors can be far off. With random slopes it can stop at a local maximum of lower likelihood.", { difference: "D0555" });
        const args = fitArguments(formula, data, options, true, name === undefined || name === "binomial", [
            rArg("family", family),
            nAGQ === undefined ? "" : rArg("nAGQ", rScalar(nAGQ)),
            isRef(start) ? rArg("start", start.text) : starts.length === 0 ? "" : rArg("start", rCall("list", starts)),
            mustart === undefined ? "" : rArg("mustart", rVector(mustart)),
            etastart === undefined ? "" : rArg("etastart", rVector(etastart)),
        ], draft);
        draft.packages.add("lme4");
        return args && callOf("lme4::glmer", args);
    },
};
// ---------------------------------------------------------------------------------------------------------------
// the functions of a fit
/** The degrees of freedom of lmerTest; Kenward and Roger's come from pbkrtest */
function ddfOption(options, choices, draft) {
    const ddf = exactly(options, "ddf", choices, draft);
    if (ddf === undefined || options.ddf === undefined)
        return ddf && "";
    if (ddf === "Kenward-Roger") {
        draft.packages.add("pbkrtest");
        draft.note("different-in-r", "for a fit with prior weights R's Kenward-Roger values are wrong.", { option: "ddf", difference: "D1570" });
    }
    return rArg("ddf", rString(ddf));
}
const DDF = ["Satterthwaite", "Kenward-Roger"];
/** lmerSummary(fit, options) */
export const lmerSummaryCode = {
    options: { ddf: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        draft.packages.add("lmerTest");
        return options && callOf("summary", [fitCode(fit, draft), ddfOption(options, [...DDF, "lme4"], draft)]);
    },
};
/** glmerSummary(fit) */
export const glmerSummaryCode = {
    options: {},
    write([fit], draft) {
        draft.packages.add("lme4");
        return callOf("summary", [fitCode(fit, draft)]);
    },
};
/** The likelihood-ratio comparison of fits */
function comparison(fits, options, draft) {
    if (fits.length < 2)
        return draft.refuse("form", "a comparison takes two fits or more");
    const { names } = options;
    if (names !== undefined && !isRef(names) && !(isVector(names) && names.length === fits.length))
        return draft.refuse("value", "'names' must hold one name per fit", { option: "names" });
    draft.note("different-in-r", "for fits that are not nested R gives a test, rStats.js none (NaN).", { difference: "D0472" });
    return callOf("anova", [
        ...fits.map((fit) => fitCode(fit, draft)),
        booleanOption(options, "refit", "refit", draft),
        names === undefined ? "" : rArg("model.names", rVector(names)),
    ]);
}
/** lmerAnova(fit or fits, options) */
export const lmerAnovaCode = {
    options: { type: "written", ddf: "written", refit: "written", names: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("lmerTest");
        const several = Array.isArray(fit);
        for (const key of several ? ["type", "ddf"] : ["refit", "names"]) {
            if (options[key] !== undefined)
                return draft.refuse("option", `'${key}' is an option of ${several ? "one fit" : "a comparison of fits"}`, { option: key });
        }
        if (several)
            return comparison(fit, options, draft);
        const { type } = options;
        const roman = ["I", "II", "III"].find((t, i) => type === t || type === i + 1);
        if (type !== undefined && roman === undefined)
            return draft.refuse("value", "unknown 'type'", { option: "type" });
        if (roman === "II")
            draft.note("different-in-r", "with a covariate in an interaction, R's test of type II of it depends on the covariate's scale.", { option: "type", difference: "D1576" });
        return callOf("anova", [fitCode(fit, draft), roman === undefined ? "" : rArg("type", rString(roman)), ddfOption(options, DDF, draft)]);
    },
};
/** glmerAnova(fit or fits, options) */
export const glmerAnovaCode = {
    options: { refit: "written", names: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("lme4");
        if (!Array.isArray(fit)) {
            const key = ["refit", "names"].find((k) => options[k] !== undefined);
            return key === undefined ? callOf("anova", [fitCode(fit, draft)]) : draft.refuse("option", `'${key}' is an option of a comparison of fits`, { option: key });
        }
        draft.note("different-in-r", "R's log-likelihoods of fits with nAGQ above 1 leave out a constant, and are not comparable with those of other fits. The first fit must be a mixed model in R.", { difference: "D0557" });
        return comparison(fit, options, draft);
    },
};
/** lmerContest(fit, L, options) */
export const lmerContestCode = {
    options: { rhs: "written", joint: "written", confint: "written", level: "written", ddf: "written" },
    write([fit, L, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("lmerTest");
        const { rhs, joint } = options;
        const rows = isVector(L) ? Array.from(L) : [];
        if (!isRef(L) && rows.length === 0)
            return draft.refuse("form", "L must be a vector, or an array of rows");
        if (isVector(rhs) && joint === false)
            return draft.refuse("value", "with joint = FALSE R takes one right-hand side for all rows", { option: "rhs", difference: "D1094" });
        if (rhs !== undefined && joint !== false)
            draft.note("different-in-r", "where the rows of L are linearly dependent, R's joint test with a right-hand side other than 0 is wrong.", { option: "rhs", difference: "D1093" });
        return callOf("lmerTest::contest", [
            fitCode(fit, draft),
            rArg("L", rows.some(isVector) ? rCall("rbind", rows.map(rVector)) : rVector(L)),
            isVector(rhs) ? rArg("rhs", rVector(rhs)) : numberOption(options, "rhs", "rhs", draft),
            booleanOption(options, "joint", "joint", draft),
            booleanOption(options, "confint", "confint", draft),
            numberOption(options, "level", "level", draft),
            ddfOption(options, DDF, draft),
        ]);
    },
};
/** An option that is a name or an array of names */
function termsOption(options, key, draft) {
    const v = options[key];
    if (v === undefined)
        return "";
    if (isRef(v) || typeof v === "string")
        return rArg(key, rScalar(v));
    return isVector(v) && Array.from(v).every((x) => typeof x === "string") ? rArg(key, rVector(v)) : draft.refuse("value", `'${key}' must hold names of terms`, { option: key });
}
/** lsMeans(fit, options) */
export const lsMeansCode = {
    options: { which: "written", pairwise: "written", ddf: "written", level: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("lmerTest");
        draft.note("factor-column", "the factors must be factors in the data of the fit: R stops on columns of strings (the option levels of lmer makes them factors), on models without a factor, and on covariates inside a call, as log(x).");
        draft.note("different-in-r", "for a fit with the option offset R's means leave the offset out; rStats.js has them at its mean. R stops for an offset() in the formula.");
        draft.note("different-in-r", "for a covariate far from 0 (1e8) R's means are NA.", { difference: "D1579" });
        return callOf("lmerTest::ls_means", [
            fitCode(fit, draft),
            termsOption(options, "which", draft),
            booleanOption(options, "pairwise", "pairwise", draft),
            numberOption(options, "level", "level", draft),
            ddfOption(options, DDF, draft),
        ]);
    },
};
/** ranova(fit, options) */
export const ranovaCode = {
    options: { reduceTerms: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        draft.packages.add("lmerTest");
        return options && callOf("lmerTest::ranova", [fitCode(fit, draft), booleanOption(options, "reduceTerms", "reduce.terms", draft)]);
    },
};
/** lmerStep(fit, options) */
export const lmerStepCode = {
    options: { alphaRandom: "written", alphaFixed: "written", reduceRandom: "written", reduceFixed: "written", keep: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("lmerTest");
        draft.note("different-in-r", "for a fit with contrasts other than contr.treatment the denominator degrees of freedom of R's step differ a little from those of its anova, which rStats.js gives. Where no random-effects term is left, R's table of the fixed effects has the columns of drop1 for a linear model.");
        for (const key of ["alphaRandom", "alphaFixed"]) {
            const a = options[key];
            if (typeof a === "number" && !(a >= 0 && a <= 1))
                return draft.refuse("value", `'${key}' must be from 0 to 1`, { option: key, difference: "D1577" });
        }
        return callOf("lmerTest::step", [
            fitCode(fit, draft),
            numberOption(options, "alphaRandom", "alpha.random", draft),
            numberOption(options, "alphaFixed", "alpha.fixed", draft),
            booleanOption(options, "reduceRandom", "reduce.random", draft),
            booleanOption(options, "reduceFixed", "reduce.fixed", draft),
            termsOption(options, "keep", draft),
        ]);
    },
};
/** The random-effects terms of a prediction */
function reFormOption({ reForm: v }, draft) {
    if (v === undefined || v === null)
        return "";
    if (v === false)
        return rArg("re.form", "NA");
    if (isRef(v))
        return rArg("re.form", v.text);
    if (typeof v === "string" && v.trim().startsWith("~")) {
        const code = formulaOption(v, "reForm", true, draft);
        return code && rArg("re.form", code);
    }
    return draft.refuse("value", "'reForm' must be false, null or a formula without a response, as \"~(1 | g)\"", { option: "reForm" });
}
/** lmerPredict(fit, options) and glmerPredict(fit, options) */
export const mixedPredictCode = {
    options: { newdata: "written", reForm: "written", allowNewLevels: "written", randomOnly: "written", type: "written", seFit: "written", newoffset: "refused" },
    nullable: ["reForm"],
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { newdata, reForm, randomOnly, seFit, newoffset } = options;
        if (newoffset !== undefined)
            return draft.refuse("option", "R's predict has no offset for new data", { option: "newoffset", difference: "D0565" });
        draft.packages.add("lme4");
        const none = reForm === false || (typeof reForm === "string" && /^\s*~\s*0\s*$/.test(reForm));
        if (randomOnly === true && none)
            return draft.refuse("different-in-r", "without random-effects terms R has no random part to predict.", { option: "randomOnly", difference: "D1092" });
        if (seFit === true) {
            if (reForm !== undefined && reForm !== null && !none)
                return draft.refuse("different-in-r", "R stops with standard errors and a formula of random-effects terms.", { option: "seFit", difference: "D1578" });
            if (randomOnly === true)
                return draft.refuse("different-in-r", "R's standard errors of the random part alone are not those of the rows predicted.", { option: "seFit", difference: "D1580" });
            if (!none)
                draft.note("different-in-r", "for a fit with several random-effects terms (crossed, nested, or by ||) R's standard errors are wrong.", { option: "seFit", difference: "D0565" });
        }
        if (randomOnly === true || (typeof reForm === "string" && !none)) {
            draft.note("different-in-r", "for a fit with the option subset R stops here.", { option: randomOnly === true ? "randomOnly" : "reForm" });
        }
        if (newdata !== undefined) {
            draft.note("different-in-r", "for new data R takes the option offset of the fit as 0; rStats.js reads the column. An offset() in the formula is the same in both.", { option: "newdata", difference: "D0565" });
        }
        const data = newdata === undefined ? "" : newDataCode(newdata, draft);
        const type = exactly(options, "type", ["link", "response"], draft);
        return callOf("predict", [
            fitCode(fit, draft),
            data === undefined || data === "" ? data : rArg("newdata", data),
            reFormOption(options, draft),
            type && (options.type === undefined ? "" : rArg("type", rString(type))),
            booleanOption(options, "allowNewLevels", "allow.new.levels", draft),
            booleanOption(options, "randomOnly", "random.only", draft),
            booleanOption(options, "seFit", "se.fit", draft),
        ]);
    },
};
/** confintLmer(fit, options) and confintGlmer(fit, options): the Wald and the bootstrap intervals */
const confintCode = (generalised) => ({
    options: { level: "written", method: "written", parm: "written", signames: "written", nsim: "written", bootType: "written", seed: "written" },
    nullable: ["seed"],
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("lme4");
        const method = exactly(options, "method", ["profile", "Wald", "boot"], draft);
        if (method === undefined)
            return undefined;
        if (method === "profile") {
            return draft.refuse("different-in-r", "R interpolates the profile of the likelihood; rStats.js computes its limits, so the values differ. The methods \"Wald\" and \"boot\" have R code.", { option: "method", difference: "D1590" });
        }
        const { parm, signames, nsim, seed } = options;
        let which = "";
        if (parm !== undefined) {
            // (positions count from 1 here, too)
            const list = isVector(parm) ? Array.from(parm) : [parm];
            if (!isRef(parm) && !list.every((v) => typeof v === "string" || (Number.isInteger(v) && v >= 0)))
                return draft.refuse("value", "'parm' must hold positions or names", { option: "parm" });
            which = rArg("parm", isVector(parm) ? rVector(parm) : rScalar(parm));
            if (list.length > 1)
                draft.note("different-in-r", "R gives the rows in the order of the parameters, rStats.js in that of 'parm'.", { option: "parm" });
        }
        if (signames !== undefined && typeof signames !== "boolean")
            return draft.refuse("value", "'signames' must be true or false", { option: "signames" });
        const boot = [];
        if (method === "boot") {
            if (seed === undefined || seed === null)
                draft.note("different-in-r", "without a seed the intervals change from run to run.", { option: "seed" });
            else
                draft.note("different-in-r", "the random numbers are the same with the same seed, if the levels of the grouping factors are in the same order.", { option: "seed" });
            draft.note("different-in-r", generalised
                ? "for Gamma, inverse.gaussian and gaussian fits R multiplies the standard deviations of the random effects by sigma."
                : "for a fit with prior weights R simulates as if the weights were 1.", { option: "method", difference: generalised ? "D1051" : "D1568" });
            const type = exactly(options, "bootType", ["perc", "basic", "norm"], draft);
            boot.push(nsim === undefined ? "" : numberOption(options, "nsim", "nsim", draft), type && (options.bootType === undefined ? "" : rArg("boot.type", rString(type))), seed === undefined || seed === null ? "" : numberOption(options, "seed", "seed", draft));
        }
        return callOf("confint", [
            fitCode(fit, draft), which, numberOption(options, "level", "level", draft), rArg("method", rString(method)),
            booleanOption(options, "signames", "signames", draft), ...boot,
        ]);
    },
});
export const confintLmerCode = confintCode(false);
export const confintGlmerCode = confintCode(true);
