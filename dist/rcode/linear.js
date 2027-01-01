// The R code of the correlation test, linear models with what is computed from them, robust covariances and ordinal
// regression (rCode).
//
// Written for rStats.js (no ported code) from the help pages of stats (cor.test, lm, aov, TukeyHSD, influence.measures,
// predict.lm, step), car (Anova), sandwich (vcovHC, vcovCL), lmtest (coeftest) and MASS (polr,
// stepAIC).
import { groupCode, sampleCode } from "./data.js";
import { modelFrameCode, newDataCode, formulaOption } from "./frame.js";
import { CONTRASTS } from "./glm.js";
import { fitCode, vcovOption } from "./glmMethods.js";
import { alternativeOption, labelledFrame, samplesFrame } from "./means.js";
import { callOf, choiceOption, chosen, contrastsOption, isObject, naActionOption, numberOption, optionsOf, rowValuesCode } from "./options.js";
import { flag, num, simple } from "./simple.js";
import { matrixCode } from "./tables.js";
import { isRef, isVector, rArg, rCall, rScalar, rVector } from "./text.js";
/** corTest(x, y, options) or corTest("~ x + y", data, options) */
const corTestCode = {
    arity: 3,
    options: { alternative: "written", method: "written", exact: "written", confLevel: "written", continuity: "written", naAction: "written" },
    write([x, y, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const method = chosen(options, "method", ["pearson", "kendall", "spearman"], draft);
        const { exact, continuity } = options;
        if (method === undefined)
            return undefined;
        for (const [option, v] of Object.entries({ exact, continuity }))
            if (v !== undefined && typeof v !== "boolean" && !isRef(v))
                return draft.refuse("value", `'${option}' must be true or false`, { option });
        const rest = [
            alternativeOption(options, draft),
            options.method === undefined ? "" : rArg("method", rScalar(method)),
            exact === undefined ? "" : rArg("exact", rScalar(exact)),
            numberOption(options, "confLevel", "conf.level", draft),
            continuity === undefined ? "" : rArg("continuity", rScalar(continuity)),
        ];
        if (typeof x === "string") {
            const frame = modelFrameCode(x, y, { oneSided: true }, draft);
            return frame && callOf("cor.test", [frame.formula, rArg("data", frame.data), ...rest, naActionOption(options.naAction, draft)]);
        }
        if (options.naAction !== undefined)
            return draft.refuse("option", "'naAction' belongs to the form with a formula", { option: "naAction" });
        return callOf("cor.test", [sampleCode(x, "x", draft), sampleCode(y, "y", draft), ...rest]);
    },
};
const MODEL_OPTIONS = { weights: "written", contrasts: "written", levels: "written", naAction: "written" };
/** The arguments of lm and aov: the formula, the data, weights, contrasts, na.action */
function linearArguments(formula, data, options, error, draft) {
    const { weights, contrasts, levels, naAction } = options;
    const frame = modelFrameCode(formula, data, { levels, columns: typeof weights === "string" ? [weights] : [], error }, draft);
    if (frame === undefined)
        return undefined;
    return [
        frame.formula, rArg("data", frame.data), weights === undefined ? "" : rArg("weights", rowValuesCode(weights)),
        contrastsOption(contrasts, CONTRASTS, draft), naActionOption(naAction, draft),
    ];
}
const lmCode = {
    arity: 3,
    options: { ...MODEL_OPTIONS, intercept: "refused" },
    write([formula, data, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        if (options.intercept !== undefined)
            return draft.refuse("option", "with a formula the intercept is the formula's (y ~ x - 1)", { option: "intercept" });
        const args = linearArguments(formula, data, options, false, draft);
        return args && callOf("lm", args);
    },
};
const aovCode = {
    arity: 3,
    options: MODEL_OPTIONS,
    write([x, g, given], draft) {
        if (typeof x !== "string") {
            const data = g === undefined ? samplesFrame(x, draft) : labelledFrame(x, g, draft);
            return data && rCall("aov", ["x ~ g", rArg("data", data)]);
        }
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        if (/\bError\s*\(/.test(x) && /\boffset\s*\(/.test(x))
            return draft.refuse("different-in-r", "R ignores offset() in a model with Error().", { difference: "D1595" });
        const args = linearArguments(x, g, options, true, draft);
        return args && callOf("aov", args);
    },
};
/** TukeyHSD(samples, options) or TukeyHSD(x, g, options) */
const tukeyHSDCode = {
    arity: 3,
    options: { confLevel: "written", levels: "written" },
    optionsAt: (args) => (isObject(args[1]) ? 1 : 2),
    write(args, draft) {
        const at = isObject(args[1]) ? 1 : 2;
        const options = optionsOf(args[at], draft);
        if (options === undefined)
            return undefined;
        let data;
        if (at === 1 || args[1] === undefined) {
            if (options.levels !== undefined)
                return draft.refuse("option", "'levels' needs the group labels", { option: "levels" });
            data = samplesFrame(args[0], draft);
        }
        else {
            const values = sampleCode(args[0], "x", draft);
            const labels = groupCode(args[1], options.levels, draft);
            data = values === undefined || labels === undefined ? undefined : rCall("data.frame", [rArg("x", values), rArg("g", labels)]);
        }
        return data && callOf("TukeyHSD", [rCall("aov", ["x ~ g", rArg("data", data)]), numberOption(options, "confLevel", "conf.level", draft)]);
    },
};
const anovaCode = {
    arity: Infinity,
    options: {},
    write(fits, draft) {
        if (fits.length > 1)
            draft.note("different-in-r", "for fits that are not nested R gives a test, rStats.js none (NaN).", { difference: "D0291" });
        return callOf("anova", fits.length === 0 ? [undefined] : fits.map((fit) => fitCode(fit, draft)));
    },
};
const predictCode = {
    arity: 3,
    options: { interval: "written", level: "written" },
    write([fit, newdata, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const data = newDataCode(newdata, draft);
        return data && callOf("predict", [
            fitCode(fit, draft), rArg("newdata", data), rArg("se.fit", rScalar(true)), choiceOption(options, "interval", ["none", "confidence", "prediction"], draft),
            numberOption(options, "level", "level", draft),
        ]);
    },
};
const HAT_ONE = "rows of weight 0 count among the observations in R, and change its values; rStats.js leaves them out.";
const omega = (_args, { omega: v, type }, draft) => {
    if (v !== undefined && type !== undefined)
        draft.refuse("option", "with 'omega' the type has no meaning", { option: "type" });
    return true;
};
const vcovHCCode = simple({
    r: "sandwich::vcovHC", args: ["fit"],
    options: { type: { kind: ["HC3", "const", "HC", "HC0", "HC1", "HC2", "HC4", "HC4m", "HC5"], name: "type" }, omega: { kind: "sample", name: "omega" }, sandwich: flag("sandwich") },
    notes: [{ message: HAT_ONE, difference: "D0518" }, { message: "\"const\" is the covariance of the model as sandwich gives it; for a fit with weights rStats.js takes vcov(fit), which differs.", option: "type" }],
    check: omega,
});
const vcovCLCode = {
    arity: 2,
    options: { cluster: "written", type: "written", cadjust: "written", multi0: "written", fix: "written", sandwich: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { cluster, type } = options;
        let clusters = "";
        if (cluster !== undefined) {
            const several = isVector(cluster) && cluster.length > 0 && Array.prototype.every.call(cluster, (c) => isVector(c) || isRef(c));
            if (!several && !isVector(cluster) && !isRef(cluster))
                return draft.refuse("value", "'cluster' must be an array of labels, an array of such arrays or an R expression", { option: "cluster" });
            clusters = rArg("cluster", several ? rCall("data.frame", Array.from(cluster, (c, i) => rArg(`c${i + 1}`, rVector(c)))) : rVector(cluster));
        }
        draft.packages.add("sandwich");
        draft.note("different-in-r", HAT_ONE, { difference: "D0518" });
        if (type !== undefined)
            draft.note("different-in-r", "for HC2 and HC3 of a fit with weights, or of a glm, sandwich adjusts the residuals of a cluster by the transposed matrix: its values differ.", { option: "type" });
        const flags = ["cadjust", "multi0", "fix", "sandwich"].map((key) => {
            const v = options[key];
            if (v !== undefined && typeof v !== "boolean" && !isRef(v))
                return draft.refuse("value", `'${key}' must be true or false`, { option: key });
            return v === undefined ? "" : rArg(key, rScalar(v));
        });
        return callOf("sandwich::vcovCL", [fitCode(fit, draft), clusters, choiceOption(options, "type", ["HC", "HC0", "HC1", "HC2", "HC3"], draft), ...flags]);
    },
};
const coeftestCode = {
    arity: 2,
    options: { vcov: "written", df: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("lmtest");
        return callOf("lmtest::coeftest", [fitCode(fit, draft), vcovOption(options, draft), numberOption(options, "df", "df", draft)]);
    },
};
/** partialR(x, i, j): from the inverse of the correlations (psych's partial.r needs names of columns) */
const partialRCode = {
    arity: 3,
    options: {},
    write([x, i, j], draft) {
        const matrix = matrixCode(x, draft, "'x'", () => true);
        if (matrix === undefined)
            return undefined;
        if (!Number.isInteger(i) || !Number.isInteger(j))
            return draft.refuse("value", "'i' and 'j' must be 0-based indices of columns");
        const pair = [i + 1, j + 1];
        return `-${rCall("cov2cor", [rCall("solve", [rCall("cor", [matrix.code])])])}[${pair.join(", ")}]`;
    },
};
/** The terms a search may add or drop */
function scopeOption(scope, draft) {
    if (scope === undefined)
        return "";
    if (isRef(scope))
        return rArg("scope", scope.text);
    const one = (f) => (typeof f === "string" ? formulaOption(f, "scope", false, draft) : draft.refuse("value", "'scope' must be a formula, or an object of formulas", { option: "scope" }));
    if (!isObject(scope)) {
        const f = one(scope);
        return f && rArg("scope", f);
    }
    const parts = Object.entries(scope).filter(([, f]) => f !== undefined).map(([key, f]) => {
        const text = one(f);
        return text && rArg(key, text);
    });
    return parts.includes(undefined) ? undefined : rArg("scope", rCall("list", parts));
}
const SEARCH_DATA = "R takes the data from the call of the fit: that data frame must still be there, unchanged and without missing values in the variables of the scope.";
const searchCode = (fn) => ({
    arity: 3,
    options: { scope: "written", "scope.lower": "written", "scope.upper": "written", direction: "written", k: "written", scale: "written", steps: "written" },
    write([fit, , given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        if (fn.startsWith("MASS"))
            draft.packages.add("MASS");
        draft.note("different-in-r", SEARCH_DATA);
        return callOf(fn, [
            fitCode(fit, draft), scopeOption(options.scope, draft), choiceOption(options, "direction", ["both", "backward", "forward"], draft), numberOption(options, "k", "k", draft),
            numberOption(options, "scale", "scale", draft), numberOption(options, "steps", "steps", draft), rArg("trace", "0"),
        ]);
    },
});
const singleTermsCode = (fn) => ({
    arity: 3,
    options: { scope: "written", scale: "written", test: "written", k: "written" },
    write([fit, , given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.note("different-in-r", SEARCH_DATA);
        return callOf(fn, [
            fitCode(fit, draft), scopeOption(options.scope, draft), numberOption(options, "scale", "scale", draft), // (the same test under two names; R knows only one of them for a linear model)
            choiceOption(options.test === "LRT" ? { test: "Chisq" } : options, "test", ["none", "Chisq", "F"], draft),
            numberOption(options, "k", "k", draft),
        ]);
    },
});
/** polr(formula, data, options): R stops early by default, so the tolerance is written */
const polrCode = {
    arity: 3,
    options: { method: "written", weights: "written", offset: "refused", start: "written", contrasts: "refused", levels: "written", maxit: "written", reltol: "written", naAction: "written" },
    write([formula, data, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { method, weights, offset, start, contrasts, levels, maxit = 2000, reltol = 1e-15, naAction } = options;
        if (offset !== undefined)
            return draft.refuse("option", "MASS::polr has no argument for an offset: write offset(...) in the formula", { option: "offset" });
        if (contrasts !== undefined)
            return draft.refuse("option", "MASS::polr stops where it is given contrasts: set them on the factor in R, contrasts(data$g) <- contr.sum(3)", { option: "contrasts" });
        const link = choiceOption(options, "method", ["logistic", "probit", "loglog", "cloglog", "cauchit"], draft);
        if (method === "cauchit")
            return draft.refuse("different-in-r", "the cauchit link of MASS::polr is not the model of the standard Cauchy distribution.", { option: "method", difference: "D0530" });
        const frame = modelFrameCode(formula, data, { levels, columns: typeof weights === "string" ? [weights] : [], factorResponse: true }, draft);
        if (frame === undefined)
            return undefined;
        draft.packages.add("MASS");
        draft.note("different-in-r", "R's search stops a little before the maximum, and its standard errors come from differences: they agree to 3 or more digits. On separated data R stops, or both are only where the iterations stopped.", { difference: "D1285" });
        const control = rCall("list", [rArg("reltol", rScalar(reltol)), rArg("maxit", rScalar(maxit))]);
        return callOf("MASS::polr", [
            frame.formula, rArg("data", frame.data), weights === undefined ? "" : rArg("weights", rowValuesCode(weights)), start === undefined ? "" : rArg("start", rVector(start)),
            naActionOption(naAction, draft), rArg("Hess", rScalar(true)), link, rArg("control", control),
        ]);
    },
};
const polrConfintCode = {
    arity: 2,
    options: { method: "written", level: "written", parm: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const method = chosen(options, "method", ["profile", "wald"], draft);
        if (method === undefined)
            return undefined;
        const { parm } = options;
        // (positions count from 1 here, as R's)
        const which = parm === undefined ? "" : rArg("parm", rVector(isRef(parm) || isVector(parm) ? parm : [parm]));
        if (method === "profile")
            return draft.refuse("different-in-r", "R's confint interpolates the profile of the likelihood; rStats.js computes its limits exactly, so the values differ. The Wald intervals (method \"wald\") have R code.", { option: "method" });
        const code = fitCode(fit, draft);
        if (code === undefined)
            return undefined;
        // (rStats.js gives the slopes only)
        return callOf("confint.default", [code, which || rArg("parm", `names(${rCall("coef", [code])})`), numberOption(options, "level", "level", draft)]);
    },
};
const fitOnly = (r) => simple({ r, args: ["fit"] });
const dispersion = { dispersion: num("dispersion") };
export const LINEAR = {
    corTest: corTestCode,
    lm: lmCode,
    aov: aovCode,
    aovSummary: fitOnly("summary"),
    TukeyHSD: tukeyHSDCode,
    anova: anovaCode,
    Anova: simple({
        r: "car::Anova", args: ["fit"], options: { type: { kind: "scalar", name: "type" } },
        check: (_a, { type }, draft) => (type === undefined || isRef(type) || [2, 3, "II", "III"].includes(type) ? true : draft.refuse("value", "'type' must be 2 or 3", { option: "type" }) !== undefined),
    }),
    confint: simple({ r: "confint", args: ["fit"], options: { level: num("level") } }),
    predict: predictCode,
    lmRstandard: simple({ r: "rstandard", args: ["fit"], options: { type: { kind: ["sd.1", "predictive"], name: "type" } } }),
    lmRstudent: fitOnly("rstudent"),
    lmHatvalues: fitOnly("hatvalues"),
    lmCooksDistance: fitOnly("cooks.distance"),
    lmCovratio: fitOnly("covratio"),
    lmDfbeta: fitOnly("dfbeta"),
    lmDfbetas: fitOnly("dfbetas"),
    lmDffits: fitOnly("dffits"),
    lmInfluence: fitOnly("influence"),
    lmInfluenceMeasures: fitOnly("influence.measures"),
    glmHatvalues: fitOnly("hatvalues"),
    glmCooksDistance: simple({ r: "cooks.distance", args: ["fit"], options: dispersion }),
    glmRstandard: simple({
        r: "rstandard", args: ["fit"], options: { type: { kind: ["deviance", "pearson"], name: "type" }, dispersion: { refused: "R's rstandard has no dispersion of its own: it takes that of the fit.", code: "different-in-r" } },
        // (the default is "pearson" since R 4.6, "deviance" before)
        wrap: (call, { type }) => (type === undefined ? call.replace(/\)$/, ', type = "pearson")') : call),
    }),
    glmRstudent: fitOnly("rstudent"),
    glmDfbeta: fitOnly("dfbeta"),
    glmInfluence: fitOnly("influence"),
    glmInfluenceMeasures: fitOnly("influence.measures"),
    vcovHC: vcovHCCode,
    vcovCL: vcovCLCode,
    coeftest: coeftestCode,
    partialR: partialRCode,
    step: searchCode("step"),
    stepAIC: searchCode("MASS::stepAIC"),
    drop1: singleTermsCode("drop1"),
    add1: singleTermsCode("add1"),
    extractAIC: simple({ r: "extractAIC", args: ["fit"], options: { k: num("k"), scale: num("scale") } }),
    polr: polrCode,
    polrSummary: fitOnly("summary"),
    polrConfint: polrConfintCode,
    polrPredict: { arity: 2, options: { newdata: "written", rowNames: "refused", type: "written" }, write([fit, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            if (options.rowNames !== undefined)
                return draft.refuse("option", "the names of the rows are those of the data in R", { option: "rowNames" });
            const data = options.newdata === undefined ? "" : newDataCode(options.newdata, draft);
            if (options.newdata !== undefined)
                draft.note("different-in-r", "R leaves an offset() of the formula out of the predictions for new data.", { option: "newdata", difference: "D0530" });
            return callOf("predict", [fitCode(fit, draft), data && rArg("newdata", data), choiceOption(options, "type", ["class", "probs"], draft)]);
        } },
};
