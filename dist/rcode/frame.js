// The formula and the data of a model written in R (rCode): the formula as given, the data as an R expression or
// written out, the levels option as factor(), the packages of the formula's calls.
//
// Written for rStats.js (no ported code).
import { exprVariables, isName } from "../models/formulaExpr.js";
import { parseFormula, splitBarTerms } from "../models/formula.js";
import { compareCodePoints } from "../models/modelFrame.js";
import { formulaText, isFormulaName, isRef, isVector, NotWritable, rArg, rCall, rName, rScalar, rVector } from "./text.js";
/** Functions a formula may call for other models only (survival) */
export const OTHER_MODELS = new Set(["strata", "cluster", "Surv", "tt", "frailty", "frailty.gamma", "frailty.gaussian"]);
function variablesOf(parsed) {
    const out = { all: [], asFactors: [], calls: new Set(), terms: new Set(), inGroups: new Set(), dot: false };
    let group = false;
    const add = (list, name) => {
        if (!list.includes(name))
            list.push(name);
    };
    const inCall = (e) => {
        switch (e.t) {
            case "call": {
                out.calls.add(e.fn);
                const first = e.args[0]?.value;
                if ((e.fn === "factor" || e.fn === "as.factor") && first?.t === "name")
                    add(out.asFactors, first.v);
                for (const a of e.args)
                    inCall(a.value);
                return;
            }
            case "paren":
            case "un":
                inCall(e.arg);
                return;
            case "bin":
                inCall(e.l);
                inCall(e.r);
                return;
            default:
        }
    };
    const expression = (e) => {
        inCall(e);
        for (const name of exprVariables(e)) {
            add(out.all, name);
            if (group)
                out.inGroups.add(name);
        }
    };
    const walk = (n) => {
        switch (n.type) {
            case "bar": {
                walk(n.lhs);
                // (the order of the levels of a grouping factor changes no estimate)
                const factors = [...out.asFactors];
                group = true;
                walk(n.group);
                group = false;
                out.asFactors = factors;
                return;
            }
            case "var":
                if (n.expr !== undefined)
                    expression(n.expr);
                else {
                    add(out.all, n.name);
                    add(out.asFactors, n.name);
                    out.terms.add(n.name);
                }
                return;
            case "dot":
                out.dot = true;
                return;
            case "binary":
                walk(n.left);
                walk(n.right);
                return;
            case "unary":
            case "paren":
            case "Error":
                walk(n.arg);
                return;
            default:
        }
    };
    if (parsed.responseColumns !== undefined)
        for (const c of parsed.responseColumns)
            add(out.all, c);
    else if (parsed.responseExpr !== undefined)
        expression(parsed.responseExpr);
    else if (parsed.response !== undefined)
        add(out.all, parsed.response);
    walk(parsed.rhs);
    return out;
}
/** Refuses a formula with a name that R reads as something else; false where it did */
export function namesAllowed(names, draft, option) {
    const word = names.find((name) => !isFormulaName(name));
    if (word === undefined)
        return true;
    draft.refuse("formula", `'${word}' is not the name of a column in a formula of R: rename the column`, option === undefined ? {} : { option });
    return false;
}
/** A formula given as an option, checked, as R code; undefined where the draft refuses it */
export function formulaOption(formula, option, bars, draft) {
    let vars;
    try {
        vars = variablesOf(parseFormula(formula, false, bars, true));
    }
    catch (e) {
        return draft.refuse("formula", e.message, { option });
    }
    return namesAllowed(vars.all, draft, option) ? formulaText(formula) : undefined;
}
/** Whether a column holds strings (and missing values) */
const holdsStrings = (column) => Array.prototype.some.call(column, (v) => typeof v === "string" && v !== "");
/** Whether the columns given as arrays differ in length (R repeats the shorter ones) */
const unequal = (columns) => new Set(columns.filter(isVector).map((c) => c.length)).size > 1;
/** A column written out; `levels`: made a factor with these levels */
function columnCode(column, levels, factor) {
    if (isRef(column))
        return levels === undefined ? column.text : rCall("factor", [column.text, rArg("levels", rVector(levels))]);
    if (!isVector(column))
        throw new NotWritable("a column of the data must be an array");
    const strings = holdsStrings(column);
    if (strings && Array.prototype.some.call(column, (v) => typeof v === "number" || typeof v === "boolean"))
        throw new NotWritable("a column of the data mixes strings and other values");
    // among numbers an empty string is a missing value, as in the model frames
    const values = strings ? column : Array.from(column, (v) => (v === "" ? null : v));
    if (levels !== undefined)
        return rCall("factor", [rVector(values), rArg("levels", rVector(levels))]);
    if (!strings || !factor)
        return rVector(values);
    // the levels in the order of rStats.js, by code point, whatever the locale of R
    const found = [...new Set(Array.from(values).filter((v) => typeof v === "string"))].sort(compareCodePoints);
    return rCall("factor", [rVector(values), rArg("levels", rVector(found))]);
}
/** The event of Surv() from its two values, [censored, event]: 0, 1, or missing */
export function eventCode(column, levels) {
    if (!isVector(levels) || levels.length !== 2)
        throw new NotWritable("the levels of the event must be two values, [censored, event]");
    return `match(${column}, ${rVector(levels)}) - 1`;
}
/** Names that data.frame() takes as its own arguments */
export const FRAME_ARGUMENTS = new Set(["row.names", "check.rows", "check.names", "fix.empty.names", "stringsAsFactors"]);
/**
 * Writes the formula and the data. With the data as the name of a data frame (ref("data")) the levels become lines of
 * `setup` (data$y <- factor(...)); data given as columns are written out, the columns used only, with their levels.
 */
export function modelFrameCode(formula, data, options, draft) {
    if (typeof formula !== "string")
        return draft.refuse("form", "only the form with a formula (a string) has R code");
    let parsed;
    try {
        parsed = parseFormula(formula, options.error === true, options.bars === true, true);
    }
    catch (e) {
        return draft.refuse("formula", e.message);
    }
    if ((parsed.response === undefined) !== (options.oneSided === true))
        return draft.refuse("formula", `the formula has ${options.oneSided ? "a" : "no"} response`);
    if (options.bars === true && splitBarTerms(parsed.rhs).bars.length === 0)
        return draft.refuse("formula", "the formula has no random-effects term, such as (1 | g)");
    const vars = variablesOf(parsed);
    const other = [...vars.calls].find((fn) => OTHER_MODELS.has(fn) && options.allowed?.includes(fn) !== true);
    if (other !== undefined)
        return draft.refuse("formula", `${other}() has no meaning in the formula of this model`);
    if (!namesAllowed(vars.all, draft))
        return undefined;
    const lost = vars.dot ? undefined : [...vars.inGroups].find((name) => !vars.terms.has(name));
    if (lost !== undefined)
        return draft.refuse("different-in-r", `R does not find '${lost}' in a call among the groups of (… | group): make the group a column of the data.`);
    let event;
    if (options.survival === true) {
        const response = parsed.responseExpr;
        if (response?.t !== "call" || response.fn !== "Surv")
            return draft.refuse("formula", "the response must be Surv(time, status) or Surv(start, stop, status)");
        const last = response.args.at(-1)?.value;
        event = last?.t === "name" ? last.v : undefined;
    }
    // (library(), not splines::ns(): the call is part of the names of the coefficients)
    if (vars.calls.has("ns") || vars.calls.has("bs")) {
        draft.packages.add("splines");
        draft.setup.push("library(splines)");
    }
    const code = { formula: formulaText(formula) };
    const { levels } = options;
    if (levels !== undefined && (typeof levels !== "object" || levels === null || isRef(levels) || isVector(levels))) {
        return draft.refuse("value", "the levels must be given as an object, one array per column", { option: "levels" });
    }
    const response = parsed.responseColumns === undefined && parsed.responseExpr === undefined ? parsed.response : undefined;
    const levelsOf = (levels ?? {});
    const given = Object.keys(levelsOf).filter((name) => levelsOf[name] !== undefined);
    const notes = (open, strings) => {
        if (open.length > 0) {
            draft.note("level-order", "where these variables hold strings, R sorts their levels by its locale, rStats.js by code point: the reference level, and with it the coefficients, can differ. Give their levels to fix the order.", { variables: open, difference: "D0450" });
        }
        if (strings)
            draft.note("string-response", "if the response holds strings, R needs it as a factor. Give its levels.", { variables: [response] });
    };
    if (isRef(data)) {
        const used = given.filter((name) => vars.dot || vars.all.includes(name));
        const frame = data.text.trim();
        if (used.length > 0) {
            if (!isName(frame))
                return draft.refuse("form", "with levels the data must be the name of a data frame, as in ref(\"data\")", { option: "levels" });
            for (const name of used) {
                const column = `${frame}$${rName(name)}`;
                draft.setup.push(name === event ? `${column} <- ${eventCode(column, levelsOf[name])}` : `${column} <- ${rCall("factor", [column, rArg("levels", rVector(levelsOf[name]))])}`);
            }
        }
        const open = vars.asFactors.filter((name) => !given.includes(name) && name !== response);
        if (vars.dot)
            open.push(".");
        notes(open, options.factorResponse === true && response !== undefined && !given.includes(response));
        return { ...code, data: frame };
    }
    if (typeof data !== "object" || data === null || isVector(data))
        return draft.refuse("form", "the data must be an object of columns or an R expression (ref)");
    const columns = data;
    const names = Object.keys(columns).filter((name) => vars.dot || vars.all.includes(name) || (options.columns?.includes(name) ?? false));
    const absent = [...vars.all, ...(options.columns ?? [])].find((name) => !Object.hasOwn(columns, name));
    if (absent !== undefined)
        return draft.refuse("value", `the data have no column '${absent}'`);
    const reserved = names.find((name) => FRAME_ARGUMENTS.has(name));
    if (reserved !== undefined)
        return draft.refuse("value", `a column named '${reserved}' cannot be written in data.frame()`);
    if (unequal(names.map((name) => columns[name])))
        return draft.refuse("value", "the columns of the data differ in length");
    const unknown = names.filter((name) => isRef(columns[name]) && !given.includes(name));
    notes(unknown.filter((name) => name !== response && (vars.dot || vars.asFactors.includes(name))), options.factorResponse === true && response !== undefined && unknown.includes(response));
    const written = names.map((name) => {
        if (name === event) {
            const column = columns[name];
            if (levelsOf[name] !== undefined)
                return rArg(rName(name), eventCode(isRef(column) ? column.text : rVector(column), levelsOf[name]));
            if (isVector(column) && holdsStrings(column))
                throw new NotWritable(`the event '${name}' holds strings: give its levels, [censored, event]`);
        }
        const factor = vars.dot || vars.asFactors.includes(name) || (options.factorResponse === true && name === response);
        return rArg(rName(name), columnCode(columns[name], levelsOf[name], factor));
    });
    if (names.some((name) => rName(name) !== name))
        written.push(rArg("check.names", rScalar(false)));
    return { ...code, data: rCall("data.frame", written) };
}
/**
 * The new data of a prediction: an R expression, or its columns written out. Strings stay strings: R's predict takes
 * the levels of the fit.
 */
export function newDataCode(newdata, draft) {
    draft.note("different-in-r", "a call inside another one, as I(scale(x)^2), is computed by R from the new data alone, by rStats.js as in the fit.", { option: "newdata", difference: "D0830" });
    if (isRef(newdata)) {
        draft.note("factor-column", FACTOR_COLUMN, { option: "newdata" });
        return newdata.text;
    }
    if (typeof newdata !== "object" || newdata === null || isVector(newdata))
        return draft.refuse("form", "the new data must be an object of columns or an R expression (ref)", { option: "newdata" });
    const columns = Object.entries(newdata);
    if (columns.length === 0)
        return draft.refuse("value", "the new data have no columns", { option: "newdata" });
    const reserved = columns.find(([name]) => FRAME_ARGUMENTS.has(name));
    if (reserved !== undefined)
        return draft.refuse("value", `a column named '${reserved[0]}' cannot be written in data.frame()`, { option: "newdata" });
    if (unequal(columns.map(([, column]) => column)))
        return draft.refuse("value", "the columns of the new data differ in length", { option: "newdata" });
    const booleans = (column) => Array.prototype.every.call(column, (v) => typeof v !== "string" || /^(TRUE|FALSE)?$/i.test(v));
    const open = columns.filter(([, column]) => isRef(column) || (isVector(column) && booleans(column))).map(([name]) => name);
    if (open.length > 0)
        draft.note("factor-column", FACTOR_COLUMN, { option: "newdata", variables: open });
    const written = columns.map(([name, column]) => rArg(rName(name), columnCode(column, undefined, false)));
    if (columns.some(([name]) => rName(name) !== name))
        written.push(rArg("check.names", rScalar(false)));
    return rCall("data.frame", written);
}
const FACTOR_COLUMN = "where the option levels of the fit made a factor of numbers or booleans, R stops unless the column of the new data is a factor or strings too. It also stops where a column of booleans is given as strings, and where all values of a column are missing without a type (use NA_real_ or NA_character_).";
