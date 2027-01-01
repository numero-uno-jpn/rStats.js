// The R code of the estimated marginal means (rCode): refGrid, emmeans, contrast, pairs, emmSummary, emmConfint,
// emmTest, emtrends, jointTests and regrid.
//
// Written for rStats.js (no ported code) from the help pages of emmeans (ref_grid, emmeans, contrast, contrast-methods,
// summary.emmGrid, emtrends, joint_tests, regrid).
import { formulaOption } from "./frame.js";
import { fitCode } from "./metafor.js";
import { booleanOption, callOf, choiceOption, exactly, numberOption, optionsOf } from "./options.js";
import { formulaText, isFormulaName, isRef, isVector, rArg, rCall, rName, rScalar, rString, rVector } from "./text.js";
const isObject = (v) => typeof v === "object" && v !== null && !isVector(v) && !isRef(v);
/** Names (or numbers): one, an array or an R expression */
function namesCode(v, option, draft) {
    if (isRef(v))
        return v.text;
    const values = isVector(v) ? Array.from(v) : [v];
    if (values.length === 0 || !values.every((x) => typeof x === "string" || (typeof x === "number" && !Number.isNaN(x)))) {
        return draft.refuse("value", `'${option}' must be a name or an array of names`, { option });
    }
    return isVector(v) ? rVector(v) : rScalar(v);
}
/** An option that names variables or levels, as a named argument; null is NULL */
function namesOption(options, key, name, draft) {
    const v = options[key];
    if (v === undefined)
        return "";
    const code = v === null ? "NULL" : namesCode(v, key, draft);
    return code && rArg(name, code);
}
/** An option that is one number or an array of them */
function numbersOption(options, key, name, draft) {
    const v = options[key];
    if (!isVector(v))
        return numberOption(options, key, name, draft);
    return Array.from(v).every((x) => typeof x === "number") ? rArg(name, rVector(v)) : draft.refuse("value", `'${key}' must hold numbers`, { option: key });
}
/** A record of arrays as list(a = c(...), ...) */
function listOption(options, key, name, draft) {
    let v = options[key];
    if (v === undefined)
        return "";
    if (isRef(v))
        return rArg(name, v.text);
    // (one value of `at` without a list)
    if (key === "at" && isObject(v) && !isVector(v))
        v = Object.fromEntries(Object.entries(v).map(([n, x]) => [n, ["number", "string", "boolean"].includes(typeof x) ? [x] : x]));
    if (!isObject(v) || !Object.values(v).every((x) => isVector(x) || isRef(x)))
        return draft.refuse("value", `'${key}' must be an object, an array per variable`, { option: key });
    return rArg(name, rCall("list", Object.entries(v).map(([n, x]) => rArg(rName(n), rVector(x)))));
}
// ---------------------------------------------------------------------------------------------------------------
// reference grids
const SCALES = ["response", "log", "logit", "probit", "cloglog", "sqrt", "identity"];
const MODES = ["latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class", "scale"];
const LMER_DF = { "kenward-roger": "pbkrtest", satterthwaite: "lmerTest", asymptotic: undefined };
const GRID = {
    at: "written", covReduce: "written", covKeep: "written", nuisance: "written", wtNuis: "written", offset: "written", lmerDf: "written", df: "written",
    type: "written", regrid: "written", multName: "written", mode: "written", rescale: "written", nesting: "written", sigma: "written", biasAdjust: "written",
    multLevs: "written", counterfactuals: "written",
};
/** One reduction of a covariate: a function of R, or a formula */
function reductionCode(v, draft) {
    if (isRef(v))
        return v.text;
    if (v === "mean" || v === "median" || v === "range")
        return v;
    if (typeof v === "string" && v.includes("~")) {
        return formulaOption(v, "covReduce", false, draft);
    }
    return draft.refuse("value", "'covReduce' must be \"mean\", \"median\", \"range\", a formula or an R expression: a function of JavaScript has no R code", { option: "covReduce" });
}
function covReduceOption({ covReduce: v }, draft) {
    if (v === undefined)
        return "";
    if (!isObject(v)) {
        const code = reductionCode(v, draft);
        return code && rArg("cov.reduce", code);
    }
    const parts = Object.entries(v).map(([name, how]) => {
        const code = reductionCode(how, draft);
        return code && rArg(rName(name), code);
    });
    return parts.includes(undefined) ? undefined : rArg("cov.reduce", rCall("list", parts));
}
function covKeepOption(options, draft) {
    const { covKeep: v } = options;
    // (a number n is the string "n" in R: the covariates with at most n values)
    if (typeof v === "number")
        return Number.isInteger(v) && v >= 0 ? rArg("cov.keep", rString(String(v))) : draft.refuse("value", "'covKeep' must be a count or names", { option: "covKeep" });
    if (typeof v === "string")
        return draft.refuse("value", "'covKeep' must be a count or an array of names", { option: "covKeep" });
    if (isVector(v)) {
        const list = Array.from(v);
        if (list.some((x) => typeof x === "string" && x.trim() !== "" && !Number.isNaN(Number(x))))
            return draft.refuse("different-in-r", "R reads a number in a string as a count, rStats.js as a name.", { option: "covKeep" });
        return rArg("cov.keep", rVector(list.map((x) => (typeof x === "number" ? String(x) : x))));
    }
    return namesOption(options, "covKeep", "cov.keep", draft);
}
function nestingOption({ nesting: v }, draft) {
    if (v === undefined)
        return "";
    if (v === null)
        return rArg("nesting", "NULL");
    if (isRef(v))
        return rArg("nesting", v.text);
    if (typeof v === "string")
        return rArg("nesting", rString(v));
    if (isVector(v) && Array.from(v).every((x) => typeof x === "string"))
        return rArg("nesting", rString(Array.from(v).join(", ")));
    if (isObject(v)) {
        const parts = Object.entries(v).map(([name, by]) => {
            const code = namesCode(by, "nesting", draft);
            return code && rArg(rName(name), code);
        });
        return parts.includes(undefined) ? undefined : rArg("nesting", rCall("list", parts));
    }
    return draft.refuse("value", "'nesting' must be a string, an array of strings, an object or null", { option: "nesting" });
}
function regridArgument(options, key, name, draft) {
    if (options[key] === undefined)
        return "";
    const scale = exactly(options, key, SCALES, draft);
    // (R has no name of its own for "identity", which is "response" here)
    return scale && rArg(name, rString(scale === "identity" ? "response" : scale));
}
/** The options of a reference grid */
function gridArguments(options, draft) {
    const { offset, regrid, mode, biasAdjust, lmerDf } = options;
    if (offset !== undefined && regrid !== undefined) {
        return [draft.refuse("different-in-r", "with 'regrid' in the same call R adds the offset on the new scale, rStats.js to the linear predictor: use regrid() on the grid.", { option: "offset", difference: "D1549" })];
    }
    if (regrid !== undefined && biasAdjust === true) {
        return [draft.refuse("different-in-r", "with 'regrid' in the same call R adjusts for bias twice: use regrid() with biasAdjust on the grid.", { option: "biasAdjust", difference: "D1560" })];
    }
    if (offset !== undefined && mode !== undefined) {
        return [draft.refuse("different-in-r", "for ordinal fits R adds the offset to another quantity than the model's offset.", { option: "offset", difference: "D1633" })];
    }
    if (offset !== undefined)
        draft.note("different-in-r", "for ordinal fits (clm, clmm, polr) R adds the offset to another quantity than the model's offset.", { option: "offset", difference: "D1633" });
    const df = lmerDf === undefined ? undefined : exactly(options, "lmerDf", ["kenward-roger", "satterthwaite", "asymptotic"], draft);
    if (lmerDf !== undefined && df === undefined)
        return [undefined];
    const needed = df === undefined ? undefined : LMER_DF[df];
    if (needed !== undefined)
        draft.packages.add(needed);
    if (df !== "asymptotic" && options.df === undefined && mode === undefined) {
        draft.note("different-in-r", `for an lmer fit R needs the package ${needed ?? "pbkrtest"} for these degrees of freedom, and gives them up for more than 3000 observations (its arguments pbkrtest.limit and lmerTest.limit); it then uses others.`, { option: "lmerDf" });
    }
    return [
        listOption(options, "at", "at", draft),
        covReduceOption(options, draft),
        covKeepOption(options, draft),
        namesOption(options, "nuisance", "nuisance", draft),
        choiceOption(options, "wtNuis", ["equal", "proportional"], draft, "wt.nuis"),
        numberOption(options, "offset", "offset", draft),
        df === undefined ? "" : rArg("lmer.df", rString(df)),
        numberOption(options, "df", "df", draft),
        choiceOption(options, "type", ["link", "response"], draft),
        regridArgument(options, "regrid", "regrid", draft),
        options.multName === undefined ? "" : namesOption(options, "multName", "mult.names", draft),
        choiceOption(options, "mode", MODES, draft),
        numbersOption(options, "rescale", "rescale", draft),
        nestingOption(options, draft),
        numberOption(options, "sigma", "sigma", draft),
        booleanOption(options, "biasAdjust", "bias.adjust", draft),
        listOption(options, "multLevs", "mult.levs", draft),
        namesOption(options, "counterfactuals", "counterfactuals", draft),
    ];
}
/** refGrid(fit, options) */
export const refGridCode = {
    options: GRID,
    nullable: ["nesting"],
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("emmeans");
        return callOf("emmeans::ref_grid", [fitCode(fit, draft), ...gridArguments(options, draft)]);
    },
};
// ---------------------------------------------------------------------------------------------------------------
// adjustments
const ADJUST = ["tukey", "scheffe", "sidak", "bonferroni", "dunnettx", "mvt", "none", "holm", "hochberg", "hommel", "BH", "BY", "fdr"];
const DUNNETT = "R's adjustment \"dunnettx\", the default of comparisons with a control, is an approximation: p values and intervals are up to about 4 % off. Give another 'adjust', such as \"sidak\".";
const MVT = "R computes the adjustment \"mvt\", the default of consec and mean_chg, with random numbers: its p values and intervals change a little from run to run (set.seed() fixes them).";
const mvtNote = (draft) => draft.note("different-in-r", MVT, { option: "adjust" });
/** `adjust`; `standard`: the adjustment where none is given; `oneSided`: dunnettx is sidak then, in both */
function adjustOption(options, draft, standard, oneSided = false) {
    const v = options.adjust;
    if (v !== undefined && !(typeof v === "string" && ADJUST.includes(v)))
        return draft.refuse("value", `'adjust' must be one of ${ADJUST.map((a) => `"${a}"`).join(", ")}, as a string`, { option: "adjust" });
    const used = v ?? standard;
    if (used === "dunnettx" && !oneSided)
        return draft.refuse("different-in-r", DUNNETT, { option: "adjust", difference: "D0836" });
    if (used === "mvt")
        mvtNote(draft);
    if (used === "scheffe") {
        draft.note("different-in-r", "for contrasts that depend on each other (such as \"eff\") R can count one dimension too many in the adjustment \"scheffe\"; its p values are larger then.", { option: "adjust" });
    }
    return v === undefined ? "" : rArg("adjust", rString(v));
}
const METHODS = ["eff", "pairwise", "revpairwise", "trt.vs.ctrl", "trt.vs.ctrl1", "trt.vs.ctrlk", "dunnett", "consec", "poly", "del.eff", "mean_chg", "identity"];
const isMethod = (v) => METHODS.includes(v);
const adjustOf = (method) => method.startsWith("trt.vs.ctrl") || method === "dunnett" ? "dunnettx" : method === "consec" || method === "mean_chg" ? "mvt" : undefined;
// ---------------------------------------------------------------------------------------------------------------
// marginal means and trends
/** The variables of the means as R code, and the contrast method of a formula with two sides */
function specsCode(specs, draft) {
    if (isRef(specs))
        return { code: specs.text };
    if (isVector(specs)) {
        const code = namesCode(specs, "specs", draft);
        return code === undefined ? undefined : { code };
    }
    if (typeof specs !== "string")
        return draft.refuse("form", "the variables must be a string, an array of names or an R expression");
    const at = specs.indexOf("~");
    const left = at < 0 ? "" : specs.slice(0, at).trim();
    if (left !== "" && !isMethod(left))
        return draft.refuse("formula", `unknown contrast method '${left}' on the left of the formula`);
    const sides = specs.slice(at + 1).split("|").map((side) => side.split(/[*:+]/).map((name) => name.trim()).filter((name) => name !== "" && name !== "1"));
    if (sides.length > 2 || (sides.length === 2 && sides[1].length === 0))
        return draft.refuse("formula", "the formula of the means cannot be read");
    const bad = sides.flat().find((name) => !isFormulaName(name));
    if (at < 0 && sides.length === 1 && sides[0].length === 1)
        return { code: rString(sides[0][0]) };
    if (bad !== undefined)
        return draft.refuse("formula", `'${bad}' is not a name: give the variables as an array`);
    const [means, by] = sides.map((names) => names.join(" * "));
    const code = `${left === "" ? "" : `${left} `}~ ${means === "" ? "1" : means}${by === undefined ? "" : ` | ${by}`}`;
    return left === "" ? { code } : { code, method: left };
}
function weightsOption(options, draft) {
    return isVector(options.weights) ? numbersOption(options, "weights", "weights", draft) : choiceOption(options, "weights", ["equal", "proportional", "outer", "cells", "flat"], draft);
}
/** emmeans(fit or grid, specs, options) */
export const emmeansCode = {
    options: { ...GRID, by: "written", weights: "written", adjust: "written" },
    nullable: ["nesting"],
    write([fit, specs, given], draft) {
        const options = optionsOf(given, draft);
        const means = options && specsCode(specs, draft);
        if (options === undefined || means === undefined)
            return undefined;
        draft.packages.add("emmeans");
        return callOf("emmeans::emmeans", [
            fitCode(fit, draft),
            means.code,
            namesOption(options, "by", "by", draft),
            weightsOption(options, draft),
            ...gridArguments(options, draft),
            adjustOption(options, draft, means.method && adjustOf(means.method)),
        ]);
    },
};
/** emtrends(fit, specs, options) */
export const emtrendsCode = {
    options: { ...GRID, offset: "refused", counterfactuals: "refused", var: "written", deltaVar: "written", maxDegree: "written", by: "written", weights: "written", adjust: "written" },
    nullable: ["nesting"],
    write([fit, specs, given], draft) {
        const options = optionsOf(given, draft);
        const means = options && specsCode(specs, draft);
        if (options === undefined || means === undefined)
            return undefined;
        if (options.offset !== undefined)
            return draft.refuse("different-in-r", "R adds the offset to the slopes, which it does not change.", { option: "offset", difference: "D1538" });
        if (options.counterfactuals !== undefined)
            return draft.refuse("option", "the trends take no 'counterfactuals'", { option: "counterfactuals" });
        if (typeof options.var !== "string" || options.var.trim() === "")
            return draft.refuse("value", "'var' must be the name of the variable of the trends", { option: "var" });
        if (options.mode !== undefined) {
            draft.note("different-in-r", "for a clm fit with a scale model R's trends are not the slopes of its own means in the modes latent, linear.predictor and mean.class.", { option: "mode", difference: "D1548" });
        }
        draft.packages.add("emmeans");
        return callOf("emmeans::emtrends", [
            fitCode(fit, draft),
            means.code,
            rArg("var", rString(options.var)),
            numberOption(options, "deltaVar", "delta.var", draft),
            numberOption(options, "maxDegree", "max.degree", draft),
            namesOption(options, "by", "by", draft),
            weightsOption(options, draft),
            ...gridArguments(options, draft),
            adjustOption(options, draft, means.method && adjustOf(means.method)),
        ]);
    },
};
// ---------------------------------------------------------------------------------------------------------------
// contrasts
const CONTRAST = {
    by: "written", adjust: "written", ref: "written", reverse: "written", simple: "written", combine: "written", exclude: "written", include: "written",
};
/** `simple`: names, or a list of sets of names */
function simpleOption({ simple: v }, draft) {
    if (v === undefined)
        return "";
    if (!isVector(v) || !Array.from(v).some(isVector)) {
        const code = namesCode(v, "simple", draft);
        return code && rArg("simple", code);
    }
    const sets = Array.from(v, (set) => namesCode(set, "simple", draft));
    return sets.includes(undefined) ? undefined : rArg("simple", rCall("list", sets));
}
/** The options of a contrast but `adjust` */
function contrastArguments(options, draft) {
    return [
        namesOption(options, "by", "by", draft),
        simpleOption(options, draft),
        booleanOption(options, "combine", "combine", draft),
        namesOption(options, "ref", "ref", draft),
        booleanOption(options, "reverse", "reverse", draft),
        namesOption(options, "exclude", "exclude", draft),
        namesOption(options, "include", "include", draft),
    ];
}
/** contrast(grid, method, options) */
export const contrastCode = {
    options: { ...CONTRAST, interaction: "written" },
    nullable: ["by"],
    write([grid, method, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("emmeans");
        const { interaction, reverse, combine, simple } = options;
        const pairwise = (v) => v === "pairwise" || v === "revpairwise";
        if (interaction !== undefined) {
            const methods = isVector(interaction) ? Array.from(interaction) : [interaction];
            if (methods.length === 0 || !methods.every(isMethod))
                return draft.refuse("value", "'interaction' must be a contrast method or an array of them", { option: "interaction" });
            if (reverse === true && methods.some(pairwise))
                return draft.refuse("different-in-r", "R ignores 'reverse' for pairwise differences.", { option: "reverse", difference: "D1539" });
            return callOf("emmeans::contrast", [
                fitCode(grid, draft),
                rArg("interaction", isVector(interaction) ? rVector(interaction) : rScalar(interaction)),
                ...contrastArguments(options, draft),
                adjustOption(options, draft),
            ]);
        }
        if (isObject(method)) {
            const rows = Object.entries(method);
            if (rows.length === 0 || !rows.every(([, k]) => isRef(k) || (isVector(k) && Array.from(k).every((x) => typeof x === "number")))) {
                return draft.refuse("value", "the coefficients must be an object, an array of numbers per contrast");
            }
            return callOf("emmeans::contrast", [
                fitCode(grid, draft),
                rCall("list", rows.map(([name, k]) => rArg(rName(name), rVector(k)))),
                ...contrastArguments(options, draft),
                adjustOption(options, draft),
            ]);
        }
        if (method !== undefined && !isMethod(method))
            return draft.refuse("value", "the method must be the name of a contrast method, as a string, or an object of coefficients");
        // (the parts of simple as one family have the adjustment bonferroni)
        const standard = method === undefined || (combine === true && simple !== undefined) ? undefined : adjustOf(method);
        if (reverse === true && method === "revpairwise")
            return draft.refuse("different-in-r", "R ignores 'reverse' for pairwise differences: use the method \"pairwise\".", { option: "reverse", difference: "D1539" });
        // (contrast() of R ignores `reverse` for pairwise; pairs() does not)
        const asPairs = reverse === true && method === "pairwise";
        return callOf(asPairs ? "pairs" : "emmeans::contrast", [
            fitCode(grid, draft),
            method === undefined || asPairs ? "" : rString(method),
            ...contrastArguments(options, draft),
            adjustOption(options, draft, standard),
        ]);
    },
};
/** pairs(grid, options) */
export const pairsCode = {
    options: CONTRAST,
    nullable: ["by"],
    write([grid, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("emmeans");
        return callOf("pairs", [fitCode(grid, draft), ...contrastArguments(options, draft), adjustOption(options, draft)]);
    },
};
// ---------------------------------------------------------------------------------------------------------------
// summaries
const SIDES = ["two-sided", "both", "equivalence", "<", ">", "=", "!=", "-", "+", "left", "right", "noninferiority", "nonsuperiority"];
const TWO_SIDED = new Set([undefined, 0, 2, "two-sided", "both", "equivalence", "=", "!="]);
const CROSS = ["none", "sidak", "bonferroni", "holm", "hochberg", "hommel", "BH", "BY", "fdr"];
const SUMMARY = {
    level: "written", adjust: "written", by: "written", type: "written", null: "written", side: "written", delta: "written", df: "written", crossAdjust: "written",
    biasAdjust: "written", sigma: "written",
};
function sideOption(options, draft) {
    const { side } = options;
    if (typeof side === "number")
        return [-1, 0, 1, 2].includes(side) ? rArg("side", rScalar(side)) : draft.refuse("value", "unknown 'side'", { option: "side" });
    return choiceOption(options, "side", SIDES, draft);
}
/** The options of a summary; the adjustment kept in the grid is not seen */
function summaryArguments(options, draft) {
    const oneSided = !TWO_SIDED.has(options.side) && !isRef(options.side);
    if (options.adjust === undefined && !oneSided) {
        draft.note("different-in-r", "for comparisons with a control (trt.vs.ctrl, dunnett) without 'adjust' R's p values and intervals are up to about 4 % off; for consec and mean_chg they change a little from run to run.", { option: "adjust", difference: "D0836" });
    }
    if (options.by !== undefined && (options.adjust === undefined || options.adjust === "tukey")) {
        draft.note("different-in-r", "with 'by' R replaces the adjustment \"tukey\" of pairwise differences by \"sidak\", rStats.js only where a family joins several sets of them.", { option: "by", difference: "D1634" });
    }
    if (options.by !== undefined || options.crossAdjust !== undefined) {
        draft.note("different-in-r", "for simple contrasts of several variables (simple = \"each\" or a list) R's result is a list, and 'by' and 'crossAdjust' apply to each of its parts.", { option: options.by === undefined ? "crossAdjust" : "by" });
    }
    return [
        numberOption(options, "level", "level", draft),
        adjustOption(options, draft, undefined, oneSided),
        namesOption(options, "by", "by", draft),
        choiceOption(options, "type", ["link", "response"], draft),
        numbersOption(options, "null", "null", draft),
        sideOption(options, draft),
        numberOption(options, "delta", "delta", draft),
        numberOption(options, "df", "df", draft),
        choiceOption(options, "crossAdjust", CROSS, draft, "cross.adjust"),
        booleanOption(options, "biasAdjust", "bias.adjust", draft),
        numbersOption(options, "sigma", "sigma", draft),
    ];
}
function inferOption({ infer }, draft) {
    if (infer === undefined)
        return "";
    if (typeof infer === "boolean")
        return rArg("infer", rScalar(infer));
    if (isVector(infer) && infer.length === 2 && Array.from(infer).every((v) => typeof v === "boolean"))
        return rArg("infer", rVector(infer));
    return draft.refuse("value", "'infer' must be true, false or an array of two of them", { option: "infer" });
}
/** emmSummary(grid, options) */
export const emmSummaryCode = {
    options: { ...SUMMARY, infer: "written" },
    nullable: ["by"],
    write([grid, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("emmeans");
        return callOf("summary", [fitCode(grid, draft), inferOption(options, draft), ...summaryArguments(options, draft)]);
    },
};
/** emmConfint(grid, options) */
export const emmConfintCode = {
    options: SUMMARY,
    nullable: ["by"],
    write([grid, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("emmeans");
        return callOf("confint", [fitCode(grid, draft), ...summaryArguments(options, draft)]);
    },
};
const ROUNDED = "R rounds the F ratio (to 3 decimals) and df2 of this table; the p values are not rounded.";
/** emmTest(grid, options) */
export const emmTestCode = {
    options: { ...SUMMARY, joint: "written" },
    nullable: ["by"],
    write([grid, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("emmeans");
        if (options.joint !== true)
            return callOf("emmeans::test", [fitCode(grid, draft), booleanOption(options, "joint", "joint", draft), ...summaryArguments(options, draft)]);
        if (options.df !== undefined)
            return draft.refuse("different-in-r", "R's joint test ignores 'df'.", { option: "df", difference: "D1542" });
        draft.note("different-in-r", ROUNDED, { option: "joint", difference: "D0842" });
        draft.note("different-in-r", "for means (not their contrasts) with an offset, or of the mode mean.class, R's joint test leaves out the constant part of the means.", { option: "joint" });
        // (of the other options only these matter for a joint test)
        return callOf("emmeans::test", [fitCode(grid, draft), rArg("joint", "TRUE"), namesOption(options, "by", "by", draft), numbersOption(options, "null", "null", draft)]);
    },
};
/** jointTests(fit or grid, options) */
export const jointTestsCode = {
    options: { ...GRID, regrid: "refused", nesting: "refused", counterfactuals: "refused", by: "written", showconf: "written" },
    nullable: ["nesting"],
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { mode } = options;
        for (const key of ["regrid", "nesting"])
            if (options[key] !== undefined)
                return draft.refuse("option", `R's joint_tests stops with an error with '${key}'`, { option: key, difference: "D1544" });
        if (options.counterfactuals !== undefined)
            return draft.refuse("option", "R's joint_tests stops with an error with 'counterfactuals'", { option: "counterfactuals" });
        if (mode !== undefined && mode !== "latent" && mode !== "linear.predictor")
            return draft.refuse("option", "R's joint_tests stops with an error in this mode", { option: "mode", difference: "D1544" });
        draft.packages.add("emmeans");
        draft.note("different-in-r", ROUNDED, { difference: "D0842" });
        draft.note("different-in-r", "R computes the row \"(confounded)\" from the rounded F ratios; its values are a little off, and with infinite df its Chisq does not match its F ratio.", { option: "showconf", difference: "D1047" });
        return callOf("emmeans::joint_tests", [
            fitCode(fit, draft),
            namesOption(options, "by", "by", draft),
            booleanOption(options, "showconf", "showconf", draft),
            ...gridArguments(options, draft),
        ]);
    },
};
/** regrid(grid, options) */
export const regridCode = {
    options: { transform: "written", biasAdjust: "written", sigma: "written" },
    write([grid, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("emmeans");
        return callOf("emmeans::regrid", [
            fitCode(grid, draft),
            regridArgument(options, "transform", "transform", draft),
            booleanOption(options, "biasAdjust", "bias.adjust", draft),
            numbersOption(options, "sigma", "sigma", draft),
        ]);
    },
};
// ---------------------------------------------------------------------------------------------------------------
// the data of plots
const TO_GRID = "give this setting to emmeans(), and the means to the plot";
const EMMIP = ["covReduce", "covKeep", "nuisance", "wtNuis", "offset", "lmerDf", "df", "regrid", "multName", "mode", "rescale", "nesting", "sigma", "biasAdjust", "multLevs", "counterfactuals", "by", "weights"];
/** emmipData(object, formula, options): the data frame of emmip() */
export const emmipCode = {
    arity: 3,
    options: { CIs: "written", level: "written", at: "written", type: "written", ...Object.fromEntries(EMMIP.map((k) => [k, "refused"])) },
    nullable: ["nesting"],
    write([fit, formula, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const other = EMMIP.find((k) => options[k] !== undefined);
        if (other !== undefined)
            return draft.refuse("option", TO_GRID, { option: other });
        if (typeof formula !== "string")
            return draft.refuse("formula", "the formula must be a string: trace ~ x | by");
        const sides = formula.split(/[~|]/).map((side) => side.split(/[*:+]/).map((name) => name.trim()));
        const readable = /^[^~|]*~[^~|]+(\|[^~|]+)?$/.test(formula) && sides.every((names, k) => (k === 0 && names.join("") === "") || names.every(isFormulaName));
        const trace = readable ? formulaText(formula) : draft.refuse("formula", "the formula cannot be read: trace ~ x | by, with names of variables");
        draft.packages.add("emmeans");
        return trace && callOf("emmeans::emmip", [fitCode(fit, draft), trace, booleanOption(options, "CIs", "CIs", draft), numberOption(options, "level", "level", draft), ...gridArguments(options, draft), "plotit = FALSE"]);
    },
};
/** emmPlotData(grid, options): the data frame of plot() of the means */
export const emmPlotCode = {
    arity: 2,
    options: { level: "written", type: "written", adjust: "written", comparisons: "written", comparisonAdjust: "written", alpha: "written" },
    write([grid, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("emmeans");
        draft.setup.push("library(emmeans)");
        const { adjust, comparisonAdjust } = options;
        const [limits, arrows] = [adjustOption({ adjust }, draft), adjustOption({ adjust: comparisonAdjust }, draft)];
        return callOf("plot", [
            fitCode(grid, draft), numberOption(options, "level", "level", draft), choiceOption(options, "type", ["link", "response"], draft), booleanOption(options, "comparisons", "comparisons", draft), limits && `int.${limits}`, arrows, numberOption(options, "alpha", "alpha", draft), "plotit = FALSE",
        ]);
    },
};
