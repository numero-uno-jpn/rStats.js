// The missing-value action of the fitting functions (1.43.0; oracle/naaction-behaviour.md): R's na.omit, na.exclude
// and na.fail. The fit is the same under "omit" and "exclude" (the rows with a missing value in a variable of the model
// are dropped); "exclude" pads the per-row outputs of the extractors (residuals, fitted values, influence measures,
// predict without new data) with NaN at the dropped rows, so that they line up with the input rows (R's naresid and
// napredict); "fail" stops with R's message when a row has a missing value. The result records the dropped rows in
// its field `naAction` (R's attribute na.action).
//
// Provenance: written for rStats.js (1.43.0), from R's outputs (experiments/na143-probe1.R, na143-probe2.R) and the
// help pages' text; no R source read.
const ACTIONS = ["omit", "exclude", "fail"];
/** The option `naAction` checked (default "omit"); the tests take only "omit" and "fail" (no per-row output) */
export function naActionOption(value, fn, withExclude = true) {
    if (value === undefined)
        return "omit";
    const allowed = withExclude ? ACTIONS : ["omit", "fail"];
    if (typeof value !== "string" || !allowed.includes(value)) {
        throw new RangeError(`${fn}: 'naAction' must be ${allowed.map((v) => `"${v}"`).join(", ").replace(/, ([^,]*)$/, " or $1")}`);
    }
    return value;
}
/** R's na.fail: an error when rows were dropped for a missing value (`kept` rows of `nInput`) */
export function naFail(action, kept, nInput) {
    if (action === "fail" && nInput !== undefined && kept < nInput)
        throw new RangeError("missing values in object");
}
/**
 * The input rows (0-based) that a fit's per-row outputs leave out for a weight of 0 although no value is missing
 * (nls). Kept under a symbol, out of the fit's fields: naResid pads them with NaN too, so that an output of "exclude"
 * keeps one value per input row (1.43.0 review; R's nls keeps those rows in its residuals, D1447).
 */
export const ZERO_WEIGHT_ROWS = Symbol("rstats.zeroWeightRows");
/** Records the rows dropped (those of `0..nInput-1` not in `rows`) in the field `naAction` of a fit and returns it */
export function recordNaAction(fit, action, rows, nInput) {
    if (nInput === undefined || rows.length >= nInput)
        return fit;
    const used = new Set(rows);
    const omitted = [];
    for (let i = 0; i < nInput; i++)
        if (!used.has(i))
            omitted.push(i);
    fit.naAction = { type: action === "exclude" ? "exclude" : "omit", omitted, nInput };
    return fit;
}
/** The 0-based input rows a fit used, from its field `rows` or `model.rows` (undefined when it has neither) */
export function rowsUsed(fit) {
    const isRows = (v) => Array.isArray(v) && (v.length === 0 || typeof v[0] === "number");
    const f = fit;
    if (isRows(f.rows))
        return f.rows;
    if (typeof f.model === "object" && f.model !== null && isRows(f.model.rows))
        return f.model.rows;
    return undefined;
}
/** The number of rows of a data frame (its first column), or undefined */
export function frameRows(data) {
    for (const col of Object.values(data))
        if (col !== null && typeof col === "object" && "length" in col)
            return col.length;
    return undefined;
}
/**
 * The action applied after a fit whose rows used are known (`rows`, or found by rowsUsed): "fail" throws when a row
 * was left out, otherwise the rows left out are recorded. The fit is returned.
 */
export function finishNaAction(fit, action, nInput, rows = rowsUsed(fit)) {
    if (rows === undefined)
        return fit;
    naFail(action, rows.length, nInput);
    return recordNaAction(fit, action, rows, nInput);
}
/** finishNaAction with the option read from the options and the number of input rows from the data frame */
export function withNaAction(fit, options, data, fn, rows) {
    return finishNaAction(fit, naActionOption(options?.naAction, fn), frameRows(data), rows ?? rowsUsed(fit));
}
/** The options without naAction, for a fitting function's inner calls (which check their keys) */
export function withoutNaAction(options) {
    if (options === undefined || !Object.hasOwn(options, "naAction"))
        return options;
    const { naAction: _, ...rest } = options;
    return rest;
}
/** The same for a fit that records the rows used as booleans per input row (glm's usedRows) */
export function recordNaActionMask(fit, action, used) {
    if (used === undefined)
        return fit;
    return recordNaAction(fit, action, used.flatMap((u, i) => (u ? [i] : [])), used.length);
}
/**
 * Pads a per-row output of a fit with missing values at the input rows that the fit left out, when the fit was made
 * with `naAction: "exclude"`; otherwise returns the values as they are (a copy). A vector gets NaN, an array of rows
 * a row of NaN (of the width of the first row), an array of strings or labels `null`. Values whose length is not the
 * number of rows used are returned unchanged. Equivalent to R's `naresid()`.
 *
 * @param fit A fitted model (its field `naAction`).
 * @param values One value (or one row) per row used in the fit.
 * @returns One value per input row.
 *
 * @example
 * const fit = lm("y ~ x", { x: [1, 2, 3, 4], y: [2, NaN, 5, 8] }, { naAction: "exclude" });
 * naResid(fit, [0.1, -0.2, 0.1]); // [0.1, NaN, -0.2, 0.1]
 *
 * @category Linear models and ANOVA
 */
export function naResid(fit, values) {
    return padWith(fit, values, undefined);
}
/** naResid with the value of the rows left out given (R pads hat values and dfbeta with 0), or chosen by the type */
function padWith(fit, values, given, weights) {
    const info = fit.naAction;
    const v = Array.from(values);
    if (info?.type !== "exclude")
        return v;
    const k = info.nInput - info.omitted.length;
    // an output that also leaves out the rows of weight 0 (R's hat values and the influence measures of lm and glm):
    // padded at the rows left out for a missing value only, the rows of weight 0 staying out (R's length, n minus the
    // rows of weight 0; R names the values by their rows, 1.43.0 review)
    let skip;
    const zeroRows = fit[ZERO_WEIGHT_ROWS];
    const left = new Set(info.omitted);
    if (v.length !== k && weights === undefined && zeroRows !== undefined && v.length === k - zeroRows.length) {
        for (const i of zeroRows)
            left.add(i);
    }
    else if (v.length !== k) {
        if (weights === undefined || weights.length !== k)
            return v;
        skip = Array.from(weights, (w) => !(w > 0));
        if (v.length !== skip.filter((s) => !s).length)
            return v;
    }
    const first = v[0];
    const base = given === undefined ? NaN : given;
    const fill = Array.isArray(first) ? first.map(() => base) : given !== undefined ? given : typeof first === "number" || first === undefined ? NaN : null;
    const out = [];
    let used = 0, next = 0;
    for (let i = 0; i < info.nInput; i++) {
        if (left.has(i))
            out.push(Array.isArray(fill) ? [...fill] : fill);
        else if (!(skip?.[used++] ?? false))
            out.push(v[next++]);
    }
    return out;
}
/**
 * The output of a per-row extractor padded for a fit made with "exclude": an array of one value (or row) per row used.
 * Anything else is returned as it is (an object's per-row fields are padded by padFields, named). `fill` is the value
 * of the rows left out (default NaN; R's hat values and dfbeta(s) have 0). `weights` (one per row used) are given for
 * an output that also leaves out the rows of weight 0.
 */
export function padOut(fit, value, fill, weights) {
    const info = fit.naAction;
    if (info?.type !== "exclude")
        return value;
    if (Array.isArray(value) || ArrayBuffer.isView(value))
        return padWith(fit, value, fill, weights);
    return value;
}
/** padOut for a prediction: padded only without new data (R's napredict); an object's fields `fit` and `seFit` */
export function padPrediction(fit, newdata, value) {
    if (newdata !== undefined || value === null || typeof value !== "object")
        return value;
    if (Array.isArray(value) || ArrayBuffer.isView(value))
        return padOut(fit, value);
    return padFields(fit, value, ["fit", "seFit"]);
}
/** naResid for a numeric vector, typed */
export const padRows = (fit, values) => naResid(fit, values);
/** naResid for an array of rows, typed */
export const padRowArrays = (fit, values) => naResid(fit, values);
/**
 * Pads the named per-row fields of an object (a copy; fields absent or of another length are left as they are), with
 * padOut's `fill` and `weights`. The fields are named, never guessed by their length (a field of another kind, such as
 * the names of the coefficients, can have the length of the rows, 1.43.0 review).
 */
export function padFields(fit, obj, fields, fill, weights) {
    if (fit.naAction?.type !== "exclude")
        return obj;
    const out = { ...obj };
    for (const f of fields) {
        const v = out[f];
        if (Array.isArray(v) || ArrayBuffer.isView(v))
            out[f] = padWith(fit, v, fill, weights);
    }
    return out;
}
/** The line of a summary about the rows left out (R's naprint), or undefined when none were */
export function naPrintCount(fit) {
    const info = fit.naAction;
    return info === undefined || info.omitted.length === 0 ? undefined : info.omitted.length;
}
