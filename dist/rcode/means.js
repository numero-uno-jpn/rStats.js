// The R code of the comparisons of means (rCode): tTest, onewayTest, aovEz, tukeyTest, gamesHowellTest, dunnettTest,
// pairwiseTTest, and the effect sizes cohensD, hedgesG, etaSquared, omegaSquared and epsilonSquared.
//
// Written for rStats.js (no ported code) from the help pages of stats (t.test, oneway.test, pairwise.t.test), afex
// (aov_ez), PMCMRplus (tukeyTest, gamesHowellTest, dunnettTest) and effectsize (cohens_d, hedges_g, eta_squared,
// omega_squared, epsilon_squared).
import { columnsCode, groupCode, sampleCode, testFrameCode } from "./data.js";
import { booleanOption, callOf, chosen, isObject, naActionOption, numberOption, optionsOf } from "./options.js";
import { isRef, isVector, rArg, rCall, rScalar, rString, rVector } from "./text.js";
const ALTERNATIVES = ["two.sided", "less", "greater"];
/** `alternative` where it is given, in full */
export function alternativeOption(options, draft) {
    const value = chosen(options, "alternative", ALTERNATIVES, draft);
    return value && (options.alternative === undefined ? "" : rArg("alternative", rString(value)));
}
const FAR_FROM_0 = "for data far from 0 against their spread, R loses digits that rStats.js keeps (values near 1e9 with a spread of 1: about 1e-6).";
/** The options of a function whose second argument may be the options: tTest(x, options) */
const optionsSecond = (args) => (args.length === 2 && isObject(args[1]) && typeof args[0] !== "string" ? 1 : 2);
/** tTest(x, y, options), tTest(x, options) and tTest(formula, data, options) */
export const tTestCode = {
    options: { alternative: "written", mu: "written", paired: "written", varEqual: "written", confLevel: "written", levels: "written", naAction: "written" },
    optionsAt: optionsSecond,
    write(args, draft) {
        const at = optionsSecond(args);
        const options = optionsOf(args[at], draft);
        if (options === undefined)
            return undefined;
        draft.note("different-in-r", FAR_FROM_0, { difference: "D1710" });
        const shared = [
            alternativeOption(options, draft), numberOption(options, "mu", "mu", draft), booleanOption(options, "paired", "paired", draft),
            booleanOption(options, "varEqual", "var.equal", draft), numberOption(options, "confLevel", "conf.level", draft),
        ];
        if (typeof args[0] === "string") {
            if (options.paired !== undefined)
                return draft.refuse("option", "'paired' is not allowed with a formula: Pair(a, b) ~ 1", { option: "paired" });
            const frame = testFrameCode(args[0], args[1], { levels: options.levels }, draft);
            return frame && callOf("t.test", [frame.formula, rArg("data", frame.data), ...shared, naActionOption(options.naAction, draft)]);
        }
        if (options.levels !== undefined)
            return draft.refuse("option", "'levels' is for the form with a formula", { option: "levels" });
        const y = at === 1 ? undefined : args[1];
        return callOf("t.test", [sampleCode(args[0], "x", draft), y === undefined ? "" : sampleCode(y, "y", draft), ...shared]);
    },
};
/** onewayTest(groups, options), onewayTest(x, g, options) and onewayTest(formula, data, options) */
export const onewayTestCode = {
    options: { varEqual: "written", naAction: "written" },
    optionsAt: optionsSecond,
    write(args, draft) {
        const at = optionsSecond(args);
        const options = optionsOf(args[at], draft);
        if (options === undefined)
            return undefined;
        draft.note("different-in-r", FAR_FROM_0, { difference: "D1710" });
        const varEqual = booleanOption(options, "varEqual", "var.equal", draft);
        if (typeof args[0] === "string") {
            const frame = testFrameCode(args[0], args[1], {}, draft);
            return frame && callOf("oneway.test", [frame.formula, rArg("data", frame.data), varEqual, naActionOption(options.naAction, draft)]);
        }
        const data = args[1] === undefined || at === 1 ? samplesFrame(args[0], draft) : labelledFrame(args[0], args[1], draft);
        return data && callOf("oneway.test", ["x ~ g", rArg("data", data), varEqual]);
    },
};
/** The data frame of a sample x and its labels g */
export function labelledFrame(x, g, draft) {
    const values = sampleCode(x, "x", draft);
    const labels = groupCode(g, undefined, draft);
    return values === undefined || labels === undefined ? undefined : rCall("data.frame", [rArg("x", values), rArg("g", labels)]);
}
/** The same of an array of samples, its groups numbered from 1 */
export function samplesFrame(groups, draft) {
    if (!isVector(groups) || !Array.prototype.every.call(groups, isVector))
        return draft.refuse("form", "the samples must be an array of arrays, or a sample with its group labels");
    const samples = Array.from(groups);
    const values = samples.flatMap((s) => Array.from(s));
    const sizes = samples.map((s) => s.length);
    return rCall("data.frame", [rArg("x", rVector(values)), rArg("g", rCall("factor", [rCall("rep", [`1:${sizes.length}`, `times = ${rVector(sizes)}`])]))]);
}
/** One or several names of columns */
function namesOption(options, key, draft) {
    const v = options[key];
    if (v === undefined)
        return [];
    const names = typeof v === "string" ? [v] : isVector(v) ? Array.from(v) : [null];
    return names.every((n) => typeof n === "string") ? names : draft.refuse("value", `'${key}' must name columns of the data`, { option: key });
}
const namesArgument = (name, names) => (names.length === 0 ? "" : rArg(name, names.length === 1 ? rString(names[0]) : rVector(names)));
/** aovEz(data, options) */
export const aovEzCode = {
    options: { id: "written", dv: "written", between: "written", within: "written", type: "written", correction: "written", es: "written", observed: "written" },
    write([data, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { id, dv, type } = options;
        if (typeof id !== "string" || typeof dv !== "string")
            return draft.refuse("value", "'id' and 'dv' must name columns of the data");
        const between = namesOption(options, "between", draft);
        const within = namesOption(options, "within", draft);
        const observed = namesOption(options, "observed", draft);
        const es = namesOption(options, "es", draft);
        if (between === undefined || within === undefined || observed === undefined || es === undefined)
            return undefined;
        if (es.some((e) => e !== "ges" && e !== "pes"))
            return draft.refuse("value", "'es' must be \"ges\", \"pes\" or both", { option: "es" });
        if (type !== undefined && type !== 2 && type !== 3)
            return draft.refuse("value", "'type' must be 2 or 3", { option: "type" });
        const correction = chosen(options, "correction", ["GG", "HF", "none"], draft);
        if (correction === undefined)
            return undefined;
        if (within.length > 0) {
            draft.note("different-in-r", "Mauchly's test in summary() of the result: with four measurements or more its p-value differs by up to about 2e-3. The table of the call is the same.", { option: "within", difference: "D1697" });
        }
        const table = [
            options.correction === undefined ? "" : rArg("correction", rString(correction)),
            namesArgument("es", es),
        ].filter((a) => a !== "");
        draft.packages.add("afex");
        return callOf("afex::aov_ez", [
            rArg("id", rString(id)), rArg("dv", rString(dv)), rArg("data", columnsCode(data, [...new Set([id, dv, ...between, ...within])], draft) ?? ""),
            namesArgument("between", between), namesArgument("within", within),
            type === undefined ? "" : rArg("type", rScalar(type)), namesArgument("observed", observed),
            table.length === 0 ? "" : rArg("anova_table", rCall("list", table)),
        ]);
    },
};
/** The all-pairs tests of PMCMRplus: (x, g, { levels }) */
export const allPairsCode = (fn) => ({
    options: { levels: "written" },
    write([x, g, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("PMCMRplus");
        return callOf(`PMCMRplus::${fn}`, [sampleCode(x, "x", draft), groupCode(g, options.levels, draft)]);
    },
});
/** dunnettTest(x, g, options): one-sided only */
export const dunnettTestCode = {
    options: { alternative: "written", levels: "written" },
    write([x, g, given], draft) {
        const options = optionsOf(given, draft);
        const alternative = options && chosen(options, "alternative", ALTERNATIVES, draft);
        if (options === undefined || alternative === undefined)
            return undefined;
        if (alternative === "two.sided") {
            return draft.refuse("different-in-r", "PMCMRplus gives min(1, 2 P(max T >= |t|)) for the two-sided p-values, rStats.js P(max |T| >= |t|), as multcomp's Dunnett contrasts.", { option: "alternative", difference: "D1628" });
        }
        draft.packages.add("PMCMRplus");
        draft.note("different-in-r", "R computes the p-values with random numbers: they differ by about 1e-3, and from run to run.", { difference: "D0127" });
        return callOf("PMCMRplus::dunnettTest", [sampleCode(x, "x", draft), groupCode(g, options.levels, draft), rArg("alternative", rString(alternative))]);
    },
};
export const P_ADJUST = ["holm", "hochberg", "hommel", "bonferroni", "BH", "BY", "fdr", "none"];
/** `p.adjust.method` where it is given */
export function pAdjustOption(options, draft) {
    const { pAdjustMethod: v } = options;
    if (v === undefined)
        return "";
    return P_ADJUST.includes(v) ? rArg("p.adjust.method", rString(v)) : draft.refuse("value", "unknown 'pAdjustMethod'", { option: "pAdjustMethod" });
}
/** pairwiseTTest(x, g, options) */
export const pairwiseTTestCode = {
    options: { poolSd: "written", paired: "written", levels: "written", pAdjustMethod: "written", alternative: "written" },
    write([x, g, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.note("different-in-r", FAR_FROM_0, { difference: "D1710" });
        return callOf("pairwise.t.test", [
            sampleCode(x, "x", draft), groupCode(g, options.levels, draft), pAdjustOption(options, draft), booleanOption(options, "poolSd", "pool.sd", draft),
            booleanOption(options, "paired", "paired", draft), alternativeOption(options, draft),
        ]);
    },
};
/** `ci` of effectsize: a level, or null for no interval */
function ciOption(options, draft) {
    if (options.ci !== null)
        draft.note("different-in-r", "R finds the limits of the interval by an optimiser: they can differ from the exact ones of rStats.js by up to about 3e-3 of their value.", { option: "ci", difference: "D0126" });
    return options.ci === null ? rArg("ci", "NULL") : numberOption(options, "ci", "ci", draft);
}
/** cohensD(x, y, options) and hedgesG */
export const standardizedDifferenceCode = (fn) => ({
    options: {
        pooledSd: "written", mu: "written", paired: "written", ci: "written", alternative: "written",
        ...(fn === "cohens_d" ? { adjust: "written" } : {}),
    },
    nullable: ["ci"],
    write([x, y, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("effectsize");
        draft.note("different-in-r", FAR_FROM_0, { difference: "D1710" });
        return callOf(`effectsize::${fn}`, [
            sampleCode(x, "x", draft), y === undefined ? "" : sampleCode(y, "y", draft), booleanOption(options, "pooledSd", "pooled_sd", draft),
            numberOption(options, "mu", "mu", draft), booleanOption(options, "paired", "paired", draft), booleanOption(options, "adjust", "adjust", draft),
            ciOption(options, draft), alternativeOption(options, draft),
        ]);
    },
});
/** etaSquared(model, options), omegaSquared and epsilonSquared; the model as an R expression */
export const anovaEffectCode = (fn) => ({
    options: { partial: "written", ci: "written", alternative: "written", ...(fn === "eta_squared" ? { generalized: "written" } : {}) },
    nullable: ["ci"],
    write([model, given], draft) {
        if (!isRef(model))
            return draft.refuse("form", "the analysis of variance must be an R expression, as ref(\"fit\")");
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { generalized } = options;
        const observed = isVector(generalized) || typeof generalized === "string" ? namesOption(options, "generalized", draft) : undefined;
        draft.packages.add("effectsize");
        return callOf(`effectsize::${fn}`, [
            model.text, booleanOption(options, "partial", "partial", draft),
            observed === undefined ? booleanOption(options, "generalized", "generalized", draft) : namesArgument("generalized", observed),
            ciOption(options, draft), alternativeOption(options, draft),
        ]);
    },
});
