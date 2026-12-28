// The R code of the rank tests (rCode): wilcoxTest, brunnerMunzelTest, kruskalTest, friedmanTest, jonckheereTest,
// pageTest, the all-pairs tests of mean ranks and pairwiseWilcoxTest.
//
// Written for rStats.js (no ported code) from the help pages of stats (wilcox.test, kruskal.test, friedman.test,
// pairwise.wilcox.test), lawstat (brunner.munzel.test), DescTools (JonckheereTerpstraTest), clinfun (jonckheere.test)
// and PMCMRplus (pageTest, kwAllPairsDunnTest, kwAllPairsConoverTest, kwAllPairsNemenyiTest).
import { blocksFrameCode, groupCode, LEVEL_ORDER, sampleCode, testFrameCode } from "./data.js";
import { alternativeOption, P_ADJUST, pAdjustOption } from "./means.js";
import { booleanOption, callOf, chosen, isObject, naActionOption, numberOption, optionsOf } from "./options.js";
import { matrixCode } from "./tables.js";
import { isRef, isVector, operand, rArg, rCall, rName, rScalar, rString } from "./text.js";
/** The place of the options where the second argument may be the options: f(x, options) */
const optionsSecond = (args) => (args.length === 2 && isObject(args[1]) && typeof args[0] !== "string" ? 1 : 2);
/** The options of wilcox.test that wilcoxTest and pairwiseWilcoxTest share */
function wilcoxOptions(options, draft) {
    const { correct, digitsRank, exact } = options;
    if (typeof correct === "number" && ![0, 1, 2, 3].includes(correct))
        draft.refuse("value", "'correct' must be true, false, 0, 1, 2 or 3", { option: "correct" });
    if (digitsRank === undefined) {
        draft.note("different-in-r", "differences that are equal but for the rounding of the computer are ties in rStats.js, not in R: the p-value can differ for data with decimals.", { option: "digitsRank", difference: "D1650" });
    }
    if (exact !== false) {
        draft.note("r-version", "with ties or differences of 0, R computes an exact p-value since R 4.6.0; an older R uses the normal approximation.", { option: "exact" });
    }
    return [
        alternativeOption(options, draft), numberOption(options, "mu", "mu", draft), booleanOption(options, "paired", "paired", draft),
        exact === null ? "" : booleanOption(options, "exact", "exact", draft),
        typeof correct === "number" ? rArg("correct", rScalar(correct)) : booleanOption(options, "correct", "correct", draft),
        numberOption(options, "confLevel", "conf.level", draft), numberOption(options, "tolRoot", "tol.root", draft), numberOption(options, "digitsRank", "digits.rank", draft),
    ];
}
/** wilcoxTest(x, y, options), wilcoxTest(x, options) and wilcoxTest(formula, data, options) */
export const wilcoxTestCode = {
    options: {
        alternative: "written", mu: "written", paired: "written", exact: "written", correct: "written", confInt: "written", confLevel: "written",
        tolRoot: "written", digitsRank: "written", levels: "written", naAction: "written",
    },
    nullable: ["exact"],
    optionsAt: optionsSecond,
    write(args, draft) {
        const at = optionsSecond(args);
        const options = optionsOf(args[at], draft);
        if (options === undefined)
            return undefined;
        const shared = [...wilcoxOptions(options, draft), booleanOption(options, "confInt", "conf.int", draft)];
        if (options.confInt === true) {
            draft.note("different-in-r", "the exact interval of data with ties or differences of 0: R 4.6 tests the shifts between the differences only, so that its limits and level can differ.", { option: "confInt", difference: "D0079" });
            if (options.tolRoot === undefined) {
                draft.note("different-in-r", "the interval of the normal approximation: where the data span less than 0.1, R's tolerance (1e-4, whatever the unit) is too coarse for them.", { option: "tolRoot", difference: "D1651" });
            }
        }
        if (typeof args[0] === "string") {
            if (options.paired !== undefined)
                return draft.refuse("option", "'paired' is not allowed with a formula: Pair(a, b) ~ 1", { option: "paired" });
            const frame = testFrameCode(args[0], args[1], { levels: options.levels }, draft);
            return frame && callOf("wilcox.test", [frame.formula, rArg("data", frame.data), ...shared, naActionOption(options.naAction, draft)]);
        }
        if (options.levels !== undefined)
            return draft.refuse("option", "'levels' is for the form with a formula", { option: "levels" });
        const y = at === 1 ? undefined : args[1];
        return callOf("wilcox.test", [sampleCode(args[0], "x", draft), y === undefined ? "" : sampleCode(y, "y", draft), ...shared]);
    },
};
/** brunnerMunzelTest(x, y, options) */
export const brunnerMunzelTestCode = {
    options: { alternative: "written", confLevel: "written" },
    write([x, y, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const level = numberOption(options, "confLevel", "level", draft);
        draft.packages.add("lawstat");
        return callOf("lawstat::brunner.munzel.test", [
            sampleCode(x, "x", draft), sampleCode(y, "y", draft), alternativeOption(options, draft),
            level === undefined || level === "" ? level : rArg("alpha", `1 - ${isRef(options.confLevel) ? operand(options.confLevel.text) : rScalar(options.confLevel)}`),
        ]);
    },
};
/** An array of samples as an R list */
export function samplesCode(groups, draft) {
    if (!isVector(groups) || !Array.prototype.every.call(groups, isVector))
        return draft.refuse("form", "the samples must be an array of arrays, or a sample with its group labels");
    const samples = Array.from(groups).map((s, i) => sampleCode(s, `x[${i}]`, draft));
    return callOf("list", samples);
}
/** The k-sample tests (x, g), (samples) and (formula, data, { naAction }) of R */
export const kSampleCode = (fn) => ({
    options: { naAction: "written" },
    write([x, g, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        if (typeof x === "string") {
            const frame = testFrameCode(x, g, {}, draft);
            return frame && callOf(fn, [frame.formula, rArg("data", frame.data), naActionOption(options.naAction, draft)]);
        }
        if (g === undefined)
            return isRef(x) ? rCall(fn, [x.text]) : callOf(fn, [samplesCode(x, draft)]);
        return callOf(fn, [sampleCode(x, "x", draft), groupCode(g, undefined, draft)]);
    },
});
/** The tests of a matrix of blocks by treatments, or of "y ~ w | b" */
export const blockTestCode = (fn) => ({
    options: { naAction: "written" },
    write([y, data, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        if (typeof y === "string") {
            const frame = blocksFrameCode(y, data, draft);
            return frame && callOf(fn, [frame.formula, rArg("data", frame.data), naActionOption(options.naAction, draft)]);
        }
        return callOf(fn, [matrixCode(y, draft, "the blocks", () => true)?.code]);
    },
});
/** jonckheereTest(x, g, options) */
export const jonckheereTestCode = {
    options: { alternative: "written", exact: "written", variant: "written", levels: "written" },
    write([x, g, given], draft) {
        const options = optionsOf(given, draft);
        const alternative = options && chosen(options, "alternative", ["two.sided", "increasing", "decreasing"], draft);
        const variant = options && chosen(options, "variant", ["DescTools", "clinfun"], draft);
        if (options === undefined || alternative === undefined || variant === undefined)
            return undefined;
        if (variant === "DescTools" && options.exact !== false) {
            return draft.refuse("different-in-r", "the exact p-value of DescTools' JonckheereTerpstraTest is wrong on R 4.6 (it can be negative). Give variant \"clinfun\" (clinfun's jonckheere.test), or exact: false.", { option: "exact", difference: "D0263" });
        }
        if (variant === "clinfun" && options.exact !== undefined)
            return draft.refuse("option", "clinfun's jonckheere.test has no option 'exact'", { option: "exact" });
        const ties = "with ties R's variance is that of data without ties, which is too large.";
        if (isRef(x))
            draft.note("different-in-r", ties, { difference: "D0075" });
        else if (isVector(x)) {
            const present = Array.from(x).filter((v) => typeof v === "number" && !Number.isNaN(v));
            if (new Set(present).size < present.length)
                return draft.refuse("different-in-r", ties, { difference: "D0075" });
        }
        const { levels } = options;
        const labels = groupCode(g, levels === undefined ? undefined : { g: levels }, draft);
        const values = sampleCode(x, "x", draft);
        if (labels === undefined || values === undefined)
            return undefined;
        draft.packages.add(variant);
        const side = options.alternative === undefined ? "" : rArg("alternative", rString(alternative));
        if (variant === "clinfun")
            return callOf("clinfun::jonckheere.test", [values, rCall("as.integer", [labels]), side]);
        if (alternative === "two.sided")
            draft.note("different-in-r", "the two-sided p-value of R can be above 1, that of rStats.js is at most 1.", { difference: "D0262" });
        return callOf("DescTools::JonckheereTerpstraTest", [values, rCall("as.ordered", [labels]), side, rArg("exact", rScalar(false))]);
    },
};
/** pageTest(matrix, options), pageTest(formula, data, options) and pageTest(x, groups, blocks, options) */
export const pageTestCode = {
    options: { alternative: "written", levels: "written", naAction: "written" },
    optionsAt: (args) => (args.length <= 2 ? 1 : args.length === 3 && typeof args[0] === "string" ? 2 : 3),
    write(args, draft) {
        const [y, second, blocks] = args;
        const formula = typeof y === "string";
        const long = !formula && args.length > 2;
        const options = optionsOf(args[formula ? 2 : long ? 3 : 1], draft);
        const alternative = options && chosen(options, "alternative", ["two.sided", "less", "greater"], draft);
        if (options === undefined || alternative === undefined)
            return undefined;
        if (alternative === "less") {
            return draft.refuse("different-in-r", "PMCMRplus takes the continuity correction toward the same side whatever the alternative.", { option: "alternative", difference: "D1596" });
        }
        if (alternative === "two.sided") {
            draft.note("different-in-r", "where the trend is against the order of the treatments, PMCMRplus takes the continuity correction away from 0, rStats.js towards it.", { option: "alternative", difference: "D1596" });
        }
        if (options.levels !== undefined && !long)
            return draft.refuse("option", "'levels' is for the form (x, groups, blocks)", { option: "levels" });
        draft.packages.add("PMCMRplus");
        const side = alternativeOption(options, draft);
        if (formula) {
            // (PMCMRplus has no form with a formula: the columns as the three arguments; both rank a missing value last)
            const frame = blocksFrameCode(y, second, draft);
            if (frame === undefined)
                return undefined;
            if (options.naAction !== undefined && options.naAction !== "omit")
                return draft.refuse("option", "PMCMRplus's pageTest has no na.action", { option: "naAction" });
            if (!/^[\w.]+$/.test(frame.data))
                return draft.refuse("form", "with a formula the data must be the name of a data frame, as in ref(\"data\")");
            draft.note("level-order", LEVEL_ORDER, { variables: [frame.names[1]], difference: "D0450" });
            const [v, w, b] = frame.names.map((name) => `${frame.data}$${rName(name)}`);
            return callOf("PMCMRplus::pageTest", [v, rCall("factor", [w]), rCall("factor", [b]), side]);
        }
        if (!long)
            return callOf("PMCMRplus::pageTest", [matrixCode(y, draft, "the blocks", () => true)?.code, side]);
        const { levels } = options;
        return callOf("PMCMRplus::pageTest", [
            sampleCode(y, "x", draft), groupCode(second, levels, draft, "groups"), groupCode(blocks, undefined, draft, "blocks"), side,
        ]);
    },
};
/** The all-pairs tests of mean ranks with a method of adjustment */
export const allPairsRanksCode = (fn, methods = P_ADJUST) => ({
    options: { pAdjustMethod: "written", levels: "written" },
    write([x, g, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("PMCMRplus");
        const adjust = methods.includes(options.pAdjustMethod) ? rArg("p.adjust.method", rString(options.pAdjustMethod)) : pAdjustOption(options, draft);
        return callOf(`PMCMRplus::${fn}`, [sampleCode(x, "x", draft), groupCode(g, options.levels, draft), adjust]);
    },
});
/** kwAllPairsNemenyiTest(x, g, options) */
export const nemenyiTestCode = {
    options: { dist: "written", levels: "written" },
    write([x, g, given], draft) {
        const options = optionsOf(given, draft);
        const dist = options && chosen(options, "dist", ["Tukey", "Chisquare"], draft);
        if (options === undefined || dist === undefined)
            return undefined;
        draft.packages.add("PMCMRplus");
        return callOf("PMCMRplus::kwAllPairsNemenyiTest", [sampleCode(x, "x", draft), groupCode(g, options.levels, draft), options.dist === undefined ? "" : rArg("dist", rString(dist))]);
    },
};
/** pairwiseWilcoxTest(x, g, options) */
export const pairwiseWilcoxTestCode = {
    options: {
        mu: "written", paired: "written", exact: "written", correct: "written", confLevel: "refused", tolRoot: "refused", digitsRank: "written",
        levels: "written", pAdjustMethod: "written", alternative: "written",
    },
    nullable: ["exact"],
    write([x, g, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const unused = ["confLevel", "tolRoot"].find((k) => options[k] !== undefined);
        if (unused !== undefined)
            return draft.refuse("option", `'${unused}' changes nothing here: the p-values alone are given`, { option: unused });
        return callOf("pairwise.wilcox.test", [sampleCode(x, "x", draft), groupCode(g, options.levels, draft), pAdjustOption(options, draft), ...wilcoxOptions(options, draft)]);
    },
};
