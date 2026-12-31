// The R code of the functions that take a glm fit (rCode): glmSummary, glmAnova, glmPredict, glmResiduals, glmConfint
// and coefci.
//
// Written for rStats.js (no ported code) from R's help pages of summary.glm, anova.glm, predict.glm, glm.summaries and
// lmtest's coefci.
import { newDataCode } from "./frame.js";
import { callOf, choiceOption, numberOption, optionsOf } from "./options.js";
import { matrixCode } from "./tables.js";
import { isRef, isVector, rArg, rScalar, rVector } from "./text.js";
/** The fit, which only an R expression can stand for */
export const fitCode = (fit, draft) => isRef(fit) ? fit.text : draft.refuse("form", "the fit must be an R expression, the name of the fit in R, as in ref(\"fit\")");
/** glmSummary(fit, options) */
export const glmSummaryCode = {
    options: { dispersion: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        return options && callOf("summary", [fitCode(fit, draft), numberOption(options, "dispersion", "dispersion", draft)]);
    },
};
/** glmAnova(fit or fits, options) */
export const glmAnovaCode = {
    options: { test: "written", dispersion: "written" },
    write([fits, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const list = Array.isArray(fits) ? fits : [fits];
        if (list.length === 0)
            return draft.refuse("form", "there is no fit");
        const { test, dispersion } = options;
        // (with a dispersion the test of rStats.js is known)
        const chosenTest = test === undefined && dispersion !== undefined ? "Chisq" : test;
        if (chosenTest === undefined) {
            draft.note("r-version", "R chooses a test by itself since R 4.4.0; an older R gives the table without a test. Give 'test' for the same table in both.", { option: "test" });
            draft.note("different-in-r", "for a negative binomial family with a fixed theta R gives the table without a test, rStats.js with the F test. Give 'test' (\"F\") for the same table in both.", { option: "test" });
        }
        if (list.length > 1) {
            draft.note("different-in-r", "for fits with different offsets R gives a test, rStats.js none (NaN): such fits need not be nested.", { difference: "D0292" });
        }
        else {
            draft.note("different-in-r", "the table refits the model term by term: where a step of the iterations increases the deviance, R accepts it, rStats.js halves it.", { difference: "D0087" });
        }
        return callOf("anova", [
            ...list.map((fit) => fitCode(fit, draft)),
            test === false ? rArg("test", rScalar(false)) : choiceOption({ test: chosenTest }, "test", ["Chisq", "LRT", "Rao", "F", "Cp"], draft),
            numberOption(options, "dispersion", "dispersion", draft),
        ]);
    },
};
/** glmPredict(fit, options): R gives the standard errors only with se.fit = TRUE */
export const glmPredictCode = {
    options: { newdata: "written", newoffset: "refused", type: "written", dispersion: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { newdata, newoffset } = options;
        if (newoffset !== undefined)
            return draft.refuse("option", "R's predict has no offset for new data", { option: "newoffset" });
        const data = newdata === undefined ? "" : newDataCode(newdata, draft);
        if (newdata !== undefined)
            draft.note("different-in-r", "for a fit whose offset was given as an array, R repeats that offset over the rows of the new data, rStats.js asks for 'newoffset'.", { option: "newdata", difference: "D0565" });
        return callOf("predict", [
            fitCode(fit, draft),
            data === undefined || data === "" ? data : rArg("newdata", data),
            choiceOption(options, "type", ["link", "response"], draft),
            rArg("se.fit", rScalar(true)),
            numberOption(options, "dispersion", "dispersion", draft),
        ]);
    },
};
/** glmResiduals(fit, type) or glmResiduals(fit, { type }) */
export const glmResidualsCode = {
    options: { type: "written" },
    write([fit, given], draft) {
        const options = typeof given === "string" ? { type: given } : optionsOf(given, draft);
        return options && callOf("residuals", [fitCode(fit, draft), choiceOption(options, "type", ["deviance", "pearson", "working", "response"], draft)]);
    },
};
/** glmConfint: never the same values (R interpolates the profile, rStats.js solves for the limits) */
export const glmConfintCode = {
    options: { parm: "refused", level: "refused", test: "refused" },
    write: (_args, draft) => draft.refuse("different-in-r", "R's confint interpolates the profile of the likelihood; rStats.js computes its limits exactly, so the values differ.", { difference: "D0514" }),
};
/** The covariance matrix of coeftest and coefci: a matrix, or the result of vcovHC or vcovCL as an R expression */
export function vcovOption({ vcov }, draft) {
    if (vcov === undefined)
        return "";
    if (typeof vcov === "function")
        return draft.refuse("option", "a function of JavaScript has no R code: give the covariance as a matrix or an R expression, as in ref(\"v\")", { option: "vcov" });
    const matrix = matrixCode(vcov, draft, "'vcov'", () => true);
    return matrix && rArg("vcov.", matrix.code);
}
/** coefci(fit, options): the Wald intervals */
export const coefciCode = {
    options: { parm: "written", level: "written", vcov: "written", df: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { parm } = options;
        let which = "";
        if (isRef(parm))
            which = rArg("parm", parm.text);
        else if (parm !== undefined) {
            const list = isVector(parm) ? Array.from(parm) : [parm];
            // R counts the coefficients from 1
            if (list.every((v) => Number.isInteger(v) && v >= 0))
                which = rArg("parm", rVector(list.map((v) => v + 1)));
            else if (list.every((v) => typeof v === "string"))
                which = rArg("parm", rVector(list));
            else
                return draft.refuse("value", "'parm' must hold 0-based indices or names", { option: "parm" });
        }
        draft.packages.add("lmtest");
        return callOf("lmtest::coefci", [fitCode(fit, draft), which, numberOption(options, "level", "level", draft), vcovOption(options, draft), numberOption(options, "df", "df", draft)]);
    },
};
