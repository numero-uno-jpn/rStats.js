// "fail" of naAction checked on the variables of a formula, from its parsed terms (1.43.0 review): the formula forms
// of the tests (which have no model frame of their own) and the fits whose rows are known only after the fit. Kept
// apart from naAction.ts so that the option types (scripts/option-keys.mjs reads them) do not depend on the formula
// parser's module.
//
// Provenance: written for rStats.js (1.43.0); no R source read.
import { dotColumns, parseFormula } from "./formula.js";
import { exprVariables } from "./formulaExpr.js";
import { frameRows, naActionOption } from "./naAction.js";
import { Usage, withUsage } from "../internal/dataUsage.js";
/**
 * The option naAction of a test's formula form: checked, and with "fail" an error when a column of the data named in
 * the formula has a missing value (NaN, null or undefined) in a row
 */
export function testNaFail(formula, data, value, fn) {
    if (naActionOption(value, fn, false) !== "fail")
        return;
    failOnColumns(formulaColumns(formula, Object.keys(data)), data);
}
/** R's error "missing values in object" when a named column of the data has a missing value (NaN, null, undefined) */
function failOnColumns(named, data) {
    const miss = (v) => v === null || v === undefined || (typeof v === "number" && Number.isNaN(v));
    for (const k of named) {
        const col = data[k];
        for (let i = 0; i < col.length; i++)
            if (miss(col[i]))
                throw new RangeError("missing values in object");
    }
}
/**
 * "fail" checked before a fit on the variables of its formula (a row with a missing value there is a row the fit
 * leaves out), so that a fit that would leave out rows is not run (1.43.0 review); withNaAction checks the rows the fit
 * used after it (weights, offsets and other variables given in the options). A formula the parser does not take is
 * left to the fit.
 */
export function failBeforeFit(formula, data, options, fn) {
    if (naActionOption(options?.naAction, fn) !== "fail")
        return;
    let named;
    try {
        named = formulaColumns(formula, Object.keys(data));
    }
    catch {
        return;
    }
    failOnColumns(named, data);
}
/**
 * The columns of the data that a test's formula uses, from its parsed terms (1.43.0 review: a regular expression
 * missed the columns of `.` and took a column named as a function, `log` in `log(y) ~ g`): the response's variables
 * (those of a call such as `Pair(a, b)` or `log(y)`), the right-hand side's (`.` the columns not in the response;
 * `y ~ g | b` the group and the block).
 */
function formulaColumns(formula, columns) {
    // Pair(a, b) of the paired tests is read as cbind(a, b) (the two columns of the response)
    const parsed = parseFormula(formula.replace(/^\s*Pair\s*\(/, "cbind("), false, true, true);
    const out = new Set();
    const add = (name, expr) => { for (const v of expr === undefined ? [name] : exprVariables(expr))
        out.add(v); };
    if (parsed.responseExpr !== undefined)
        add("", parsed.responseExpr);
    else
        for (const r of parsed.responseColumns ?? (parsed.response === undefined ? [] : [parsed.response]))
            add(r);
    const dot = dotColumns(parsed, columns);
    const walk = (n) => {
        switch (n.type) {
            case "var":
                add(n.name, n.expr);
                return;
            case "dot":
                for (const c of dot)
                    out.add(c);
                return;
            case "num": return;
            case "binary":
                walk(n.left);
                if (n.op !== "^")
                    walk(n.right);
                return;
            case "unary":
            case "paren":
            case "Error":
                walk(n.arg);
                return;
            case "bar":
                walk(n.lhs);
                walk(n.group);
        }
    };
    walk(parsed.rhs);
    return columns.filter((c) => out.has(c));
}
/**
 * Runs the data helper of a test's formula form (twoSampleData, kSampleData, ...) with a sink of dataUsage for the
 * rows of the data (1.46.0), after the check of naAction "fail" on the columns. With "fail" a row left out for another
 * reason is an error too: a value not among the levels given (R's factor() makes it NA, and na.fail stops) or a call
 * whose value is missing (log of a negative number).
 */
export function testFormulaData(formula, data, naAction, fn, f) {
    testNaFail(formula, data, naAction, fn);
    const usage = new Usage("row", -1);
    const value = withUsage(usage, f);
    if (usage.nInput < 0)
        usage.nInput = frameRows(data) ?? 0;
    if (naActionOption(naAction, fn, false) === "fail" && usage.count > 0)
        throw new RangeError("missing values in object");
    return { value, usage };
}
/**
 * Records in `sink` (or a new sink for the rows of the data) the reasons of the rows left out by a fit whose model
 * frame does not record them (its own frame): a missing value in a column of the data that the formula uses, a
 * missing weight (`weights`: a column's name or one value per row) and a weight of 0 (the row is kept but not counted
 * as used). Rows already recorded keep their reasons. A formula the parser does not take records nothing.
 */
export function formulaMissing(formula, data, sink, weights) {
    const n = frameRows(data) ?? 0;
    const u = sink ?? new Usage("row", n);
    if (u.nInput < 0)
        u.nInput = n;
    if (u.nInput !== n)
        return u;
    let named;
    try {
        named = formulaColumns(formula, Object.keys(data));
    }
    catch {
        return u;
    }
    const miss = (v) => v === null || v === undefined || (typeof v === "number" && Number.isNaN(v));
    const cols = data;
    const w = typeof weights === "string" ? (Object.hasOwn(cols, weights) ? cols[weights] : undefined)
        : Array.isArray(weights) || ArrayBuffer.isView(weights) ? weights : undefined;
    for (let i = 0; i < n; i++) {
        if (u.has(i))
            continue;
        for (const k of named)
            if (miss(cols[k][i]))
                u.drop(i, "missing", k);
        if (u.has(i) || w === undefined || w.length !== n)
            continue;
        if (miss(w[i]))
            u.drop(i, "missingWeight", "(weights)");
        else if (w[i] === 0)
            u.drop(i, "zeroWeight", "(weights)");
    }
    return u;
}
/** The counts of the rows of a paired test's formula form as pairs (each row a pair; a missing member: an incomplete pair) */
export function asPairs(usage) {
    const u = usage.build();
    return { ...u, unit: "pair", dropped: u.dropped.map((d) => (d.reason === "missing" ? { ...d, reason: "incompletePair" } : d)) };
}
