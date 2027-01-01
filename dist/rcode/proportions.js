// The R code of the tests of proportions and of contingency tables (rCode): chisqTest, fisherTest, boschlooTest,
// binomTest, mcnemarTest, stuartMaxwellTest, mantelhaenTest, propTrendTest and lblTest.
//
// Written for rStats.js (no ported code) from the help pages of stats (chisq.test, fisher.test, binom.test,
// mcnemar.test, mantelhaen.test, prop.trend.test), exact2x2 (fisher.exact), Exact (exact.test), DescTools
// (StuartMaxwellTest) and coin (lbl_test).
import { groupCode, sampleCode } from "./data.js";
import { alternativeOption } from "./means.js";
import { booleanOption, callOf, chosen, isObject, numberOption, optionsOf } from "./options.js";
import { matrixCode } from "./tables.js";
import { isRef, isVector, rArg, rCall, rScalar, rString, rVector } from "./text.js";
import { binomialAdds, fisherAdds, isTwoSided, largerFisherAdds, strataAdd, tieNote } from "./ties.js";
const isMatrix = (x) => isVector(x) && x.length > 0 && isVector(x[0]);
const countsCode = (x, draft, size) => matrixCode(x, draft, "the table", (v) => v >= 0 && v < Infinity, size);
/** simulate.p.value and B, with the note on the random numbers */
export function simulationOptions(options, draft) {
    if (options.simulatePValue === true)
        randomNote(draft, "simulatePValue");
    return [booleanOption(options, "simulatePValue", "simulate.p.value", draft), numberOption(options, "B", "B", draft)];
}
/** The note for a result that depends on random numbers which are the same in both */
export function randomNote(draft, option) {
    draft.note("random", "the result depends on random numbers: with set.seed(s) before the call, R gives the same as rStats.js after setSeed(s).", option === undefined ? {} : { option });
}
/** Where the options are: f(table, options), f(x, y, options) */
const optionsSecond = (args) => (args.length === 2 && isObject(args[1]) ? 1 : 2);
/** chisqTest(counts or table, options) and chisqTest(x, y, options) */
export const chisqTestCode = {
    options: { correct: "written", levels: "written", p: "written", rescaleP: "written", simulatePValue: "written", B: "written", nMinus1: "refused" },
    optionsAt: optionsSecond,
    write(args, draft) {
        const at = optionsSecond(args);
        const options = optionsOf(args[at], draft);
        if (options === undefined)
            return undefined;
        if (options.nMinus1 === true)
            return draft.refuse("not-in-r", "R has no 'N - 1' chi-squared test", { option: "nMinus1", difference: "D0494" });
        const [x, y] = args;
        const given = [
            booleanOption(options, "correct", "correct", draft), options.p === undefined ? "" : rArg("p", sampleCode(options.p, "p", draft) ?? ""),
            booleanOption(options, "rescaleP", "rescale.p", draft), ...simulationOptions(options, draft),
        ];
        if (at === 2 && y !== undefined)
            return callOf("chisq.test", [groupCode(x, options.levels, draft, "x"), groupCode(y, options.levels, draft, "y"), ...given]);
        if (options.levels !== undefined)
            return draft.refuse("option", "'levels' is for the form with two factors", { option: "levels" });
        return callOf("chisq.test", [isMatrix(x) ? countsCode(x, draft)?.code : sampleCode(x, "x", draft), ...given]);
    },
};
/** fisherTest(table, options) */
export const fisherTestCode = {
    options: { alternative: "written", confInt: "written", confLevel: "written", or: "written", simulatePValue: "written", B: "written", midp: "written" },
    write([table, given], draft) {
        const options = optionsOf(given, draft);
        const x = countsCode(table, draft);
        if (options === undefined || x === undefined)
            return undefined;
        const small = x.rows === undefined || (x.rows.length === 2 && x.rows[0].length === 2);
        const midp = options.midp === true;
        // (the mid-p test is the central one, and a simulated p-value has a slack for rounding only)
        const adds = midp || (small ? !isTwoSided(options) : options.simulatePValue === true) ? false
            : x.rows === undefined || isRef(options.or) || isRef(options.alternative) ? undefined
                : small ? fisherAdds(x.rows, options.or ?? 1) : largerFisherAdds(x.rows);
        if (small) {
            draft.note("different-in-r", `for a 2 x 2 table the odds ratio and its limits: R finds them by a search with a coarse tolerance, rStats.js solves for them exactly.${adds === false ? " The p-value is the same." : ""}`, { difference: midp ? "D0069" : "D0061" });
        }
        if (x.rows === undefined || !small) {
            draft.note("different-in-r", "for a table larger than 2 x 2, R stops where its 'workspace' is too small (give a larger one).", { difference: "D1462" });
        }
        tieNote(draft, adds);
        if (!midp) {
            return callOf("fisher.test", [
                x.code, numberOption(options, "or", "or", draft), alternativeOption(options, draft), booleanOption(options, "confInt", "conf.int", draft),
                numberOption(options, "confLevel", "conf.level", draft), ...simulationOptions(options, draft),
            ]);
        }
        const other = ["simulatePValue", "B", "confInt"].find((k) => options[k] !== undefined);
        if (other !== undefined)
            return draft.refuse("option", `no R code for '${other}' together with 'midp'`, { option: other });
        // (the package works only when it is attached)
        draft.packages.add("exact2x2");
        draft.setup.push("library(exact2x2)");
        return callOf("fisher.exact", [
            x.code, numberOption(options, "or", "or", draft), alternativeOption(options, draft), rArg("tsmethod", rString("central")),
            numberOption(options, "confLevel", "conf.level", draft), rArg("midp", rScalar(true)),
        ]);
    },
};
/** boschlooTest(table, options) */
export const boschlooTestCode = {
    options: { alternative: "written", tsmethod: "written" },
    write([table, given], draft) {
        const options = optionsOf(given, draft);
        const method = options && chosen(options, "tsmethod", ["square", "central"], draft);
        const x = countsCode(table, draft, { rows: 2, columns: 2 });
        if (options === undefined || method === undefined || x === undefined)
            return undefined;
        draft.packages.add("Exact");
        draft.note("different-in-r", "R searches the largest p-value on 100 points and rounds it to 12 digits: it can be about 1e-8 below that of rStats.js.", { difference: "D0070" });
        if ((options.alternative ?? "two.sided") === "two.sided" && method === "square") {
            draft.note("different-in-r", "two-sided: R can count tables whose statistic equals the observed one only up to a coarse rounding.", { option: "tsmethod", difference: "D0489" });
        }
        return callOf("Exact::exact.test", [
            x.code, alternativeOption(options, draft), rArg("method", rString("boschloo")), options.tsmethod === undefined ? "" : rArg("tsmethod", rString(method)), rArg("to.plot", rScalar(false)),
        ]);
    },
};
/** binomTest(x, n, options), also binomTest([successes, failures], options) */
export const binomTestCode = {
    options: { p: "written", alternative: "written", confLevel: "written" },
    optionsAt: optionsSecond,
    write(args, draft) {
        const at = optionsSecond(args);
        const options = optionsOf(args[at], draft);
        if (options === undefined)
            return undefined;
        const [x] = args;
        const n = at === 1 ? undefined : args[1];
        const isNumber = (v) => isRef(v) || (typeof v === "number" && v >= 0);
        if (!isVector(x) && !isNumber(x))
            return draft.refuse("value", "the number of successes must be a count, a pair of counts or an R expression");
        if (n !== undefined && !isNumber(n))
            return draft.refuse("value", "the number of trials must be a count or an R expression");
        if (n === undefined && typeof x === "number")
            return draft.refuse("form", "the number of trials is missing");
        if (isTwoSided(options)) {
            const [k, size] = isVector(x) ? [x[0], Number(x[0]) + Number(x[1])] : [x, n], p = options.p ?? 0.5;
            tieNote(draft, typeof k === "number" && typeof size === "number" && typeof p === "number" && !isRef(options.alternative) ? binomialAdds(k, size, p) : undefined);
        }
        return callOf("binom.test", [
            isVector(x) ? rVector(x) : rScalar(x), n === undefined || isVector(x) ? "" : rScalar(n), numberOption(options, "p", "p", draft), alternativeOption(options, draft),
            numberOption(options, "confLevel", "conf.level", draft),
        ]);
    },
};
/** mcnemarTest(table, options) and mcnemarTest(x, y, options) */
export const mcnemarTestCode = {
    options: { correct: "written", levels: "written" },
    optionsAt: optionsSecond,
    write(args, draft) {
        const at = optionsSecond(args);
        const options = optionsOf(args[at], draft);
        if (options === undefined)
            return undefined;
        const [x, y] = args;
        const correct = booleanOption(options, "correct", "correct", draft);
        if (at === 1 || y === undefined) {
            if (options.levels !== undefined)
                return draft.refuse("option", "'levels' is for the form with two samples", { option: "levels" });
            return callOf("mcnemar.test", [countsCode(x, draft)?.code, correct]);
        }
        // (both factors need the same levels)
        let { levels } = options;
        if (levels === undefined && isVector(x) && isVector(y)) {
            const all = [...new Set([...Array.from(x), ...Array.from(y)].filter((v) => v !== null && v !== undefined && !Number.isNaN(v)))];
            const order = all.every((v) => typeof v === "number") ? all.sort((a, b) => a - b) : all.sort((a, b) => (a < b ? -1 : 1));
            const code = rVector(order);
            return callOf("mcnemar.test", [rCall("factor", [rVector(x), rArg("levels", code)]), rCall("factor", [rVector(y), rArg("levels", code)]), correct]);
        }
        if (levels === undefined)
            return callOf("mcnemar.test", [groupCode(x, levels, draft, "x"), groupCode(y, levels, draft, "y"), correct]);
        if (!isObject(levels))
            return draft.refuse("value", "the levels must be given as an object, { x: [...], y: [...] }", { option: "levels" });
        const { x: ofX, y: ofY } = levels;
        if (!isVector(ofX ?? ofY) || !isVector(ofY ?? ofX))
            return draft.refuse("value", "the levels must be arrays", { option: "levels" });
        const factor = (v, order) => rCall("factor", [rVector(v), rArg("levels", rVector(order))]);
        return callOf("mcnemar.test", [factor(x, ofX ?? ofY), factor(y, ofY ?? ofX), correct]);
    },
};
/** stuartMaxwellTest(table) */
export const stuartMaxwellTestCode = {
    options: {},
    write([table], draft) {
        const x = countsCode(table, draft);
        if (x === undefined)
            return undefined;
        const message = "a category without counts off the diagonal is left out by both, but DescTools keeps the degrees of freedom of the whole table.";
        if (x.rows === undefined)
            draft.note("different-in-r", message, { difference: "D0491" });
        else {
            const { rows } = x;
            if (rows.length !== rows[0].length)
                return draft.refuse("value", "the table must be square");
            if (rows.some((row, i) => row.every((v, j) => i === j || (v === 0 && rows[j][i] === 0))))
                return draft.refuse("different-in-r", message, { difference: "D0491" });
        }
        draft.packages.add("DescTools");
        return callOf("DescTools::StuartMaxwellTest", [x.code]);
    },
};
/** mantelhaenTest(strata, options): the strata are the third dimension of R's array */
export const mantelhaenTestCode = {
    options: { alternative: "written", correct: "written", exact: "written", confLevel: "written" },
    write([strata, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        let x, adds;
        if (isRef(strata))
            x = strata.text;
        else {
            const tables = isVector(strata) ? Array.from(strata).map((s) => countsCode(s, draft)?.rows) : [];
            const first = tables[0];
            if (first === undefined || tables.some((t) => t?.length !== first.length || t[0].length !== first[0].length))
                return draft.refuse("form", "the strata must be tables of one shape");
            const values = tables.flatMap((t) => first[0].flatMap((_, j) => t.map((row) => row[j])));
            x = rCall("array", [rVector(values), rArg("dim", rVector([first.length, first[0].length, tables.length]))]);
            if (options.exact === true && first.length === 2 && first[0].length === 2 && !isRef(options.alternative))
                adds = strataAdd(tables);
        }
        if (options.exact === true)
            draft.note("different-in-r", "the exact odds ratio and its limits: R finds them by a search with a coarse tolerance, rStats.js solves for them exactly.", { option: "exact", difference: "D0061" });
        if (options.exact === true && isTwoSided(options))
            tieNote(draft, adds);
        return callOf("mantelhaen.test", [
            x, alternativeOption(options, draft), booleanOption(options, "correct", "correct", draft), booleanOption(options, "exact", "exact", draft), numberOption(options, "confLevel", "conf.level", draft),
        ]);
    },
};
/** propTrendTest(x, n, score) and propTrendTest(x, n, { score }) */
export const propTrendTestCode = {
    options: { score: "written" },
    write([x, n, given], draft) {
        const score = isObject(given) ? given.score : given;
        return callOf("prop.trend.test", [sampleCode(x, "x", draft), sampleCode(n, "n", draft), score === undefined ? "" : sampleCode(score, "score", draft)]);
    },
};
/** lblTest(table, options) */
export const lblTestCode = {
    options: { alternative: "written", rowScores: "written", colScores: "written" },
    write([table, given], draft) {
        const options = optionsOf(given, draft);
        const x = countsCode(table, draft);
        if (options === undefined || x === undefined)
            return undefined;
        const message = "coin does not order a factor with two levels: the sign of Z turns, and a 2 x 2 table is refused.";
        if (x.rows === undefined)
            draft.note("different-in-r", message, { difference: "D0493" });
        else if (x.rows.length === 2 || x.rows[0].length === 2)
            return draft.refuse("different-in-r", message, { difference: "D0493" });
        const { rowScores, colScores } = options;
        if (x.rows === undefined && (rowScores !== undefined || colScores !== undefined))
            return draft.refuse("option", "scores need the table written out: R takes them by the names of its dimensions", { option: rowScores === undefined ? "colScores" : "rowScores" });
        const scores = [["Var1", rowScores], ["Var2", colScores]].filter(([, v]) => v !== undefined).map(([name, v]) => rArg(name, sampleCode(v, "scores", draft) ?? ""));
        draft.packages.add("coin");
        // (as.data.frame() names the dimensions Var1 and Var2)
        const code = x.rows === undefined ? rCall("as.table", [x.code]) : rCall("as.table", [x.code.replace(/\)$/, ", dimnames = list(Var1 = NULL, Var2 = NULL))")]);
        return callOf("coin::lbl_test", [code, alternativeOption(options, draft), scores.length === 0 ? "" : rArg("scores", rCall("list", scores))]);
    },
};
