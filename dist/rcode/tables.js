// The R code of the effect sizes of contingency tables and their intervals (rCode): binomCI, binomDiffCI, binomRatioCI,
// oddsRatio, diagnosticTests, goodmanKruskalGamma, kappa2, kappamFleiss, polychor, esH and esW2.
//
// Written for rStats.js (no ported code) from the help pages of DescTools (BinomCI, BinomDiffCI, BinomRatioCI,
// GoodmanKruskalGamma), epitools (oddsratio), epiR (epi.tests), irr (kappa2, kappam.fleiss), polycor (polychor) and pwr
// (ES.h, ES.w2).
import { booleanOption, callOf, chosen, numberOption, optionsOf } from "./options.js";
import { isRef, isVector, rArg, rCall, rScalar, rString, rVector } from "./text.js";
import { fisherAdds, tieNote } from "./ties.js";
/** A number that passes `ok`, or an R expression */
const numberCode = (v, what, ok, draft) => isRef(v) || (typeof v === "number" && ok(v)) ? rScalar(v) : draft.refuse("value", what);
const isCount = (v) => typeof v === "number" && Number.isInteger(v) && v >= 0;
/** x successes of n trials, both as arguments */
function trialsCode(x, n, draft) {
    if (isCount(x) && isCount(n) && x > n)
        return [draft.refuse("value", "more successes than trials")];
    return [
        numberCode(x, "the number of successes must be a count or an R expression", isCount, draft),
        numberCode(n, "the number of trials must be a positive count or an R expression", (v) => isCount(v) && v > 0, draft),
    ];
}
/** A matrix given as an array of rows, or an R expression; the entries must pass `ok` */
export function matrixCode(given, draft, what, ok, size = {}) {
    if (isRef(given))
        return { code: given.text };
    const rows = isVector(given) ? Array.from(given) : [];
    if (rows.length === 0 || !rows.every(isVector))
        return draft.refuse("form", `${what} must be an array of rows, or an R expression`);
    const values = rows.map((r) => Array.from(r, (v) => v ?? NaN));
    const columns = values[0].length;
    if (columns === 0 || values.some((r) => r.length !== columns))
        return draft.refuse("form", `${what} must have rows of equal length`);
    if ((size.rows ?? rows.length) !== rows.length || (size.columns ?? columns) !== columns) {
        return draft.refuse("form", `${what} must have ${[size.rows && `${size.rows} rows`, size.columns && `${size.columns} columns`].filter(Boolean).join(" and ")}`);
    }
    if (!values.every((r) => r.every((v) => typeof v === "number" && ok(v))))
        return draft.refuse("value", `${what} has a value that is not allowed`);
    return { code: rCall("matrix", [rVector(values.flat()), rArg("nrow", String(rows.length)), rArg("byrow", rScalar(true))]), rows: values };
}
const tableCode = (given, draft, size) => matrixCode(given, draft, "the table", (v) => v >= 0 && v < Infinity, size);
const SIDES = ["two.sided", "left", "right"];
/** The level of an interval as conf.level; a one-sided one is at least 0.5 (as rStats.js) */
function levelOption(options, draft, lowest = 0) {
    const { confLevel: v } = options;
    if (typeof v === "number" && !(v > 0 && v < 1 && v >= lowest))
        return draft.refuse("value", `'confLevel' must be in ${lowest > 0 ? `[${lowest}` : "(0"}, 1)`, { option: "confLevel" });
    return numberOption(options, "confLevel", "conf.level", draft);
}
/** `method`, `conf.level` and `sides` of the intervals of DescTools */
function intervalArguments(options, method, draft) {
    const sides = chosen(options, "sides", SIDES, draft);
    return [
        levelOption(options, draft, sides === "two.sided" ? 0 : 0.5),
        sides && (options.sides === undefined ? "" : rArg("sides", rString(sides))),
        rArg("method", rString(method)),
    ];
}
const rootsOf = (what) => `R finds the limits of ${what} by a search with a coarse tolerance; rStats.js solves for them exactly, so the values differ.`;
/** binomCI(x, n, options) */
export const binomCICode = {
    options: { method: "written", confLevel: "written", sides: "written" },
    write([x, n, given], draft) {
        const options = optionsOf(given, draft);
        const method = options && chosen(options, "method", ["wilson", "wald", "wilsoncc", "agresti-coull", "jeffreys", "clopper-pearson", "midp"], draft);
        if (options === undefined || method === undefined)
            return undefined;
        if (method === "midp")
            return draft.refuse("different-in-r", rootsOf("the mid-p interval"), { option: "method", difference: "D0062" });
        const { confLevel } = options;
        if (typeof confLevel === "number" && confLevel > 0 && confLevel < 0.5) {
            return draft.refuse("different-in-r", "BinomCI takes no level below 0.5", { option: "confLevel", difference: "D0487" });
        }
        draft.packages.add("DescTools");
        return callOf("DescTools::BinomCI", [...trialsCode(x, n, draft), ...intervalArguments(options, method, draft)]);
    },
};
/** binomDiffCI(x1, n1, x2, n2, options) */
export const binomDiffCICode = {
    options: { method: "written", confLevel: "written", sides: "written" },
    write([x1, n1, x2, n2, given], draft) {
        const options = optionsOf(given, draft);
        const method = options && chosen(options, "method", ["ac", "wald", "score", "mn", "mee"], draft);
        if (options === undefined || method === undefined)
            return undefined;
        if (method === "mn" || method === "mee")
            return draft.refuse("different-in-r", rootsOf(`the method "${method}"`), { option: "method", difference: "D0064" });
        const { confLevel } = options;
        // (the score method takes Wilson's intervals from BinomCI, a one-sided level c as the two-sided 2c - 1)
        const lowest = chosen(options, "sides", SIDES, draft) === "two.sided" ? 0.5 : 0.75;
        if (method === "score" && typeof confLevel === "number" && confLevel > 0 && confLevel < lowest) {
            return draft.refuse("different-in-r", `BinomDiffCI takes no level below ${lowest} for this interval with the method "score"`, { option: "confLevel", difference: "D0487" });
        }
        draft.packages.add("DescTools");
        return callOf("DescTools::BinomDiffCI", [...trialsCode(x1, n1, draft), ...trialsCode(x2, n2, draft), ...intervalArguments(options, method, draft)]);
    },
};
/** binomRatioCI(x1, n1, x2, n2, options) */
export const binomRatioCICode = {
    options: { method: "written", confLevel: "written", sides: "written" },
    write([x1, n1, x2, n2, given], draft) {
        const options = optionsOf(given, draft);
        const method = options && chosen(options, "method", ["katz.log", "koopman"], draft);
        const sides = options && chosen(options, "sides", SIDES, draft);
        if (options === undefined || method === undefined || sides === undefined)
            return undefined;
        if (method === "koopman")
            return draft.refuse("different-in-r", rootsOf("Koopman's interval"), { option: "method", difference: "D0065" });
        if (sides !== "two.sided") {
            return draft.refuse("different-in-r", "BinomRatioCI gives both limits also for a one-sided interval; rStats.js gives 0 or Infinity for the other.", { option: "sides", difference: "D0487" });
        }
        draft.packages.add("DescTools");
        return callOf("DescTools::BinomRatioCI", [...trialsCode(x1, n1, draft), ...trialsCode(x2, n2, draft), ...intervalArguments(options, method, draft)]);
    },
};
const smallP = (which, draft) => draft.note("different-in-r", `R subtracts from 1 to get ${which}: a very small one (about 1e-13 and below) loses its digits or is 0 in R.`);
/** oddsRatio(table, options): Wald's only; the default of both, the mid-p, is found by a coarse search in R */
export const oddsRatioCode = {
    options: { method: "written", confLevel: "written" },
    write([table, given], draft) {
        const options = optionsOf(given, draft);
        const method = options && chosen(options, "method", ["midp", "fisher", "wald", "score"], draft);
        if (options === undefined || method === undefined)
            return undefined;
        if (method !== "wald") {
            const [what, difference] = { midp: ["the mid-p method (the default)", "D0066"], fisher: ["Fisher's method", "D0061"], score: ["the score method", "D0068"] }[method];
            return draft.refuse("different-in-r", rootsOf(what), { option: "method", difference });
        }
        const x = tableCode(table, draft, { rows: 2, columns: 2 });
        draft.packages.add("epitools");
        smallP("the mid-p p-value", draft);
        if (x !== undefined)
            tieNote(draft, x.rows === undefined ? undefined : fisherAdds(x.rows));
        return callOf("epitools::oddsratio", [x?.code, rArg("method", rString(method)), levelOption(options, draft)]);
    },
};
/** diagnosticTests(table, options) */
export const diagnosticTestsCode = {
    options: { method: "written", confLevel: "written", prevalence: "refused" },
    write([table, given], draft) {
        const options = optionsOf(given, draft);
        const method = options && chosen(options, "method", ["exact", "wilson", "jeffreys"], draft);
        const x = tableCode(table, draft, { rows: 2, columns: 2 });
        if (options === undefined || method === undefined || x === undefined)
            return undefined;
        if (options.prevalence !== undefined)
            return draft.refuse("option", "epi.tests has no predictive values at a given prevalence", { option: "prevalence" });
        if (method === "jeffreys") {
            const message = "with a zero cell the Jeffreys limits of a proportion of 0 or 1 are 0 and 1 in rStats.js, the quantiles of the beta distribution in R.";
            if (x.rows === undefined)
                draft.note("different-in-r", message, { option: "method", difference: "D0502" });
            else if (x.rows.flat().includes(0))
                return draft.refuse("different-in-r", message, { option: "method", difference: "D0502" });
        }
        if (x.rows === undefined || x.rows[0][0] * x.rows[1][1] === x.rows[0][1] * x.rows[1][0]) {
            draft.note("different-in-r", "where the sensitivity and the specificity add up to 1, the number needed to diagnose is infinite in rStats.js, and can be a very large number of either sign in R (rounding).", { difference: "D0502" });
        }
        draft.packages.add("epiR");
        return callOf("epiR::epi.tests", [rCall("as.table", [x.code]), rArg("method", rString(method)), levelOption(options, draft)]);
    },
};
/** goodmanKruskalGamma(table, options): DescTools gives the interval only with conf.level */
export const goodmanKruskalGammaCode = {
    options: { confLevel: "written" },
    write([table, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("DescTools");
        return callOf("DescTools::GoodmanKruskalGamma", [tableCode(table, draft)?.code, levelOption({ confLevel: options.confLevel ?? 0.95 }, draft)]);
    },
};
/** kappa2(ratings, options) */
export const kappa2Code = {
    options: { weight: "written", levels: "refused" },
    write([ratings, given], draft) {
        const options = optionsOf(given, draft);
        const weight = options && chosen(options, "weight", ["unweighted", "equal", "squared"], draft);
        if (options === undefined || weight === undefined)
            return undefined;
        if (options.levels !== undefined) {
            return draft.refuse("different-in-r", "irr's kappa2 ignores the order of the levels and sorts the ratings as text.", { option: "levels", difference: "D1492" });
        }
        // (a missing rating drops the row in both)
        const x = matrixCode(ratings, draft, "the ratings", (v) => Math.abs(v) !== Infinity, { columns: 2 });
        if (x === undefined)
            return undefined;
        const constant = "where a rater gives every subject the same rating, rStats.js gives kappa 0 and no test, R rounding errors or NaN.";
        if (x.rows === undefined)
            draft.note("different-in-r", constant, { difference: "D1682" });
        else {
            const complete = x.rows.filter((r) => !r.some(Number.isNaN));
            if ([0, 1].some((j) => complete.every((r) => r[j] === complete[0][j])))
                return draft.refuse("different-in-r", constant, { difference: "D1682" });
        }
        if (weight !== "unweighted" && (x.rows === undefined || x.rows.flat().some((v) => v < 0))) {
            draft.note("level-order", "the weights follow the ratings sorted as text, and the place of a negative number depends on R's locale.", { difference: "D0450" });
        }
        smallP("the p-value", draft);
        draft.packages.add("irr");
        return callOf("irr::kappa2", [x.code, options.weight === undefined ? "" : rArg("weight", rString(weight))]);
    },
};
/** kappamFleiss(ratings, options) */
export const kappamFleissCode = {
    options: { exact: "written" },
    write([ratings, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const x = matrixCode(ratings, draft, "the ratings", Number.isFinite);
        if (x === undefined)
            return undefined;
        if (x.rows === undefined)
            draft.note("different-in-r", "a missing rating is an error in rStats.js; R leaves the subject out.", { difference: "D1323" });
        if (options.exact !== true)
            smallP("the p-value", draft);
        draft.packages.add("irr");
        return callOf("irr::kappam.fleiss", [x.code, booleanOption(options, "exact", "exact", draft)]);
    },
};
/** polychor(table, options) or polychor(x, y, options): the two-step estimate only */
export const polychorCode = {
    options: { ML: "written", stdErr: "written" },
    // the options of a table are the second argument
    optionsAt: ([, second]) => (second === undefined || isRef(second) || isVector(second) ? 2 : 1),
    write(args, draft) {
        const [x, second, third] = args;
        const vectors = isRef(second) || isVector(second);
        if (!vectors && second !== undefined && third !== undefined)
            return draft.refuse("form", "the options are given twice");
        const options = optionsOf(vectors ? third : (second ?? third), draft);
        if (options === undefined)
            return undefined;
        for (const key of ["ML", "stdErr"]) {
            if (options[key] === true)
                return draft.refuse("different-in-r", "R's optimiser stops short of the maximum of the likelihood; rStats.js gives the maximum, so the values differ.", { option: key });
        }
        const vector = (v, name) => isRef(v) || (isVector(v) && Array.from(v).every((e) => typeof e === "number" || e === null)) ? rVector(v) : draft.refuse("form", `'${name}' must be an array of numbers, or an R expression`);
        const data = vectors ? [vector(x, "x"), vector(second, "y")] : [tableCode(x, draft)?.code];
        if (isVector(x) && isVector(second) && x.length !== second.length)
            return draft.refuse("form", "'x' and 'y' must have the same length");
        draft.note("different-in-r", "near a correlation of -1 or 1 the likelihood is flat, and R can stop at another point.", { difference: "D1318" });
        draft.packages.add("polycor");
        return callOf("polycor::polychor", [...data, booleanOption(options, "ML", "ML", draft), booleanOption(options, "stdErr", "std.err", draft)]);
    },
};
const isProbability = (v) => v >= 0 && v <= 1;
/** esH(p1, p2) */
export const esHCode = {
    options: {},
    write(args, draft) {
        draft.packages.add("pwr");
        return callOf("pwr::ES.h", [0, 1].map((i) => numberCode(args[i], `p${i + 1} must be a probability or an R expression`, isProbability, draft)));
    },
};
/** esW2(p) */
export const esW2Code = {
    options: {},
    write([p], draft) {
        const x = matrixCode(p, draft, "the matrix of probabilities", isProbability);
        if (x === undefined)
            return undefined;
        const message = "an empty row or column adds nothing in rStats.js; R gives NaN.";
        if (x.rows === undefined)
            draft.note("different-in-r", message, { difference: "D1312" });
        else if (x.rows.some((r) => r.every((v) => v === 0)) || x.rows[0].some((_, j) => x.rows.every((r) => r[j] === 0))) {
            return draft.refuse("different-in-r", message, { difference: "D1312" });
        }
        draft.packages.add("pwr");
        return callOf("pwr::ES.w2", [x.code]);
    },
};
