// "fail" of naAction checked on the variables of a formula, from its parsed terms (1.43.0 review): the formula forms
// of the tests (which have no model frame of their own) and the fits whose rows are known only after the fit. Kept
// apart from naAction.ts so that the option types (scripts/option-keys.mjs reads them) do not depend on the formula
// parser's module.
//
// Provenance: written for rStats.js (1.43.0); no R source read.
import { dotColumns, parseFormula } from "./formula.js";
import { exprVariables } from "./formulaExpr.js";
import { naActionOption } from "./naAction.js";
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
