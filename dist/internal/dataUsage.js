// The report of the observations a test or a fit used and left out (1.46.0, the field `dataUsage`; the design:
// briefs/levels/design-b-datausage.ja.md). Not an R object: R has nobs(), naprint(na.action) and the like, each for
// some functions, with different meanings; dataUsage gives the same counts for every test and fit.
//
// How the counts are collected, as the warnings are (src/internal/warnings.ts): a function makes a sink (`Usage`)
// for its input and gives it to the functions that leave out rows (dropNaN, completePairs, labelledGroups,
// completeRows take it as an argument); code far from the function's body (modelFrame inside design) records into
// the sink set by `withUsage`, as `warn` into the sink of `withWarnings`. The function puts the sink's counts in its
// result at its end (`attachUsage`, or recordNaAction for a fit, whose rows used decide what was left out). A public
// function called inside another one through `unreported` records nothing into the outer sink (its rows are not the
// outer function's input rows), as its warnings are not passed to the handler. A result made from a fit or a test it
// was given (`reported(source, result, fit)`: summary, anova, confint, predict, emmeans, ...) gets the given object's
// dataUsage, or one part per object when it was given several (a comparison of fits).
//
// Written for rStats.js (1.46.0), no ported code.
/**
 * The sink of the units a function leaves out of its input (`nInput` units of `unit`). A unit left out for several
 * variables keeps its first reason and lists every variable.
 */
export class Usage {
    unit;
    nInput;
    left = new Map();
    /** The parts (samples, groups, fits, subjects), by name, in order */
    parts = new Map();
    /**
     * Whether the input is the parts together (samples given apart: x and y, a list of samples), each part with its own
     * row numbers: the counts are then the sums of the parts' and `dropped` lists the parts' (each with its variable)
     */
    combined = false;
    constructor(unit, nInput) {
        this.unit = unit;
        this.nInput = nInput;
    }
    /** The counts of samples given apart (x and y, a list): one part per sample, named, with its own row numbers */
    static ofSamples(unit, samples) {
        const u = new Usage(unit, 0);
        u.combined = true;
        for (const [name, n] of Object.entries(samples))
            u.part(name, unit, n);
        return u;
    }
    /** The part named `name` made by part or ofSamples (undefined when there is none) */
    sample(name) {
        const p = this.parts.get(name);
        return p instanceof Usage ? p : undefined;
    }
    /** Records that unit `row` (0-based) was left out for `reason`, by `variable` when known */
    drop(row, reason, variable) {
        const had = this.left.get(row);
        if (had === undefined)
            this.left.set(row, { reason, variables: variable === undefined ? [] : [variable] });
        else if (variable !== undefined && !had.variables.includes(variable))
            had.variables.push(variable);
    }
    /** Whether unit `row` was left out */
    has(row) {
        return this.left.has(row);
    }
    /** The reason unit `row` was left out (undefined when it was not) */
    reasonOf(row) {
        return this.left.get(row);
    }
    /** The number of units left out */
    get count() {
        return this.left.size;
    }
    /** A new part (a sample, a group), kept in order */
    part(name, unit, nInput) {
        const p = new Usage(unit, nInput);
        this.parts.set(name, p);
        return p;
    }
    /** The counts as a result's field */
    build() {
        if (this.combined) {
            const parts = Object.fromEntries([...this.parts].map(([k, p]) => [k, p instanceof Usage ? p.build() : p]));
            const all = Object.entries(parts);
            const dropped = all.flatMap(([k, p]) => p.dropped.map((d) => (d.variable === undefined ? { reason: d.reason, variable: k, count: d.count, rows: d.rows } : d)));
            const sum = (f) => all.reduce((a, [, p]) => a + f(p), 0);
            return { unit: this.unit, nInput: sum((p) => p.nInput), nUsed: sum((p) => p.nUsed), dropped, parts };
        }
        const rows = [...this.left.keys()].sort((a, b) => a - b);
        const groups = new Map();
        for (const r of rows) {
            const left = this.left.get(r);
            const key = [left.reason, ...left.variables].join("\u0000");
            let g = groups.get(key);
            if (g === undefined)
                groups.set(key, (g = { left, rows: [] }));
            g.rows.push(r);
        }
        const dropped = [...groups.values()].map(({ left: { reason, variables }, rows: r }) => ({
            reason,
            ...(variables.length > 0 ? { variable: variables[0] } : {}),
            ...(variables.length > 1 ? { variables: [...variables] } : {}),
            count: r.length,
            rows: r,
        }));
        const out = { unit: this.unit, nInput: this.nInput, nUsed: this.nInput - rows.length, dropped };
        if (this.parts.size > 0)
            out.parts = Object.fromEntries([...this.parts].map(([k, p]) => [k, p instanceof Usage ? p.build() : p]));
        return out;
    }
}
/**
 * A sink for the rows of vectors or a matrix given without a data frame: row `i` (of `n`) is left out for the first of
 * `variables` that is missing there (`missing(i)`), then for a missing weight; a row kept with a weight of 0 is
 * recorded as such.
 */
export function rowUsage(n, variables, weights, weightName = "(weights)") {
    const u = new Usage("row", n);
    for (let i = 0; i < n; i++) {
        for (const v of variables)
            if (v.missing(i))
                u.drop(i, v.reason ?? "missing", v.name);
        if (weights === undefined)
            continue;
        if (Number.isNaN(weights[i]))
            u.drop(i, "missingWeight", weightName);
        else if (!u.has(i) && weights[i] === 0)
            u.drop(i, "zeroWeight", weightName);
    }
    return u;
}
/**
 * The values of a sample that `keep` keeps (default: those not NaN); the others are recorded in `sink` for `variable`:
 * a NaN as missing, an infinite value as not finite, any other as invalid
 */
export function keptValues(x, sink, variable, keep = (v) => !Number.isNaN(v)) {
    const out = [];
    for (let i = 0; i < x.length; i++) {
        const v = x[i];
        if (keep(v))
            out.push(v);
        else
            sink?.drop(i, Number.isNaN(v) ? "missing" : Number.isFinite(v) ? "invalidValue" : "nonFinite", variable);
    }
    return out;
}
/**
 * The counts of two variables observed together (x[i] with y[i]): a unit is left out when either is missing (unit
 * "row" and reason "missing" for the rows of two variables; unit "pair" and "incompletePair" for a paired test)
 */
export function pairUsage(x, y, unit = "row", names = ["x", "y"]) {
    const u = new Usage(unit, x.length);
    const reason = unit === "pair" ? "incompletePair" : "missing";
    for (let i = 0; i < x.length; i++) {
        if (Number.isNaN(x[i]))
            u.drop(i, reason, names[0]);
        if (Number.isNaN(y[i]))
            u.drop(i, reason, names[1]);
    }
    return u;
}
/**
 * The counts of the samples of a one- or two-sample test that leaves out missing values (NaN): pairs when `paired`
 * (an incomplete pair left out), one sample, or the two samples apart (parts x and y). `keep` decides which values are
 * used (default: those not NaN).
 */
export function sampleUsage(x, y, paired = false, keep) {
    if (paired && y !== undefined)
        return pairUsage(x, y, "pair");
    if (y === undefined) {
        const u = new Usage("row", x.length);
        keptValues(x, u, "x", keep);
        return u;
    }
    const u = Usage.ofSamples("row", { x: x.length, y: y.length });
    keptValues(x, u.sample("x"), "x", keep);
    keptValues(y, u.sample("y"), "y", keep);
    return u;
}
/**
 * The counts of two factors observed together (x[i] with y[i], labels): a row is left out when either label is
 * missing (null, undefined or NaN)
 */
export function labelPairUsage(x, y, names = ["x", "y"]) {
    const u = new Usage("row", x.length);
    const missing = (v) => v === null || v === undefined || (typeof v === "number" && Number.isNaN(v));
    for (let i = 0; i < x.length; i++) {
        if (missing(x[i]))
            u.drop(i, "missing", names[0]);
        if (missing(y[i]))
            u.drop(i, "missing", names[1]);
    }
    return u;
}
/**
 * The number of counts given (the cells of a table, nested to any depth; a number is one): the units of dataUsage for
 * a test of counts, which are the counts given, not the observations they count
 */
export function countEntries(x) {
    if (Array.isArray(x) || ArrayBuffer.isView(x)) {
        let n = 0;
        for (const v of Array.from(x))
            n += Array.isArray(v) || ArrayBuffer.isView(v) ? countEntries(v) : 1;
        return n;
    }
    return 1;
}
/** The counts of a table of counts given as `x` (nested to any depth): its cells, none left out (unit "cell") */
export function cellUsage(x) {
    return fullUsage(countEntries(x), "cell");
}
/**
 * The counts of variables observed together (one value per unit in each; a unit given as an array of values is
 * missing when one of them is): a unit is left out when a value is missing (NaN), for each variable that has one
 */
export function columnsUsage(n, columns, unit = "row") {
    const u = new Usage(unit, n);
    const missing = (v) => v === null || v === undefined || (typeof v === "number" && Number.isNaN(v)) || (Array.isArray(v) && v.some((t) => Number.isNaN(t)));
    for (const [name, col] of Object.entries(columns)) {
        if (col === undefined)
            continue;
        for (let i = 0; i < n; i++)
            if (missing(col[i]))
                u.drop(i, "missing", name);
    }
    return u;
}
/** Whether a value is missing: null, undefined or NaN, or an array (a row) holding one */
function isMissingValue(v) {
    if (v === null || v === undefined || (typeof v === "number" && Number.isNaN(v)))
        return true;
    return (Array.isArray(v) || ArrayBuffer.isView(v)) && Array.from(v).some(isMissingValue);
}
/**
 * The counts of a fit of parallel arrays whose rows used are known (`kept`, 0-based): each row left out gets the
 * variables of `variables` missing there (with the reason given, default "missing"; a row without one: "missing"
 * without a variable). With `id` (the subject of each row, counting process data), the part `subject` counts the
 * subjects: those with no row used are left out (their indices in the order of first appearance). A row used with a
 * weight of 0 (`weights`) is recorded as such.
 */
export function keptUsage(n, kept, variables, id, weights) {
    const used = new Set(kept);
    const u = new Usage("row", n);
    for (let i = 0; i < n; i++) {
        if (used.has(i)) {
            // a row of weight 0 is kept but not counted as used
            if (weights?.[i] === 0)
                u.drop(i, "zeroWeight", "(weights)");
            continue;
        }
        for (const v of variables)
            if (v.values !== undefined && isMissingValue(v.values[i]))
                u.drop(i, v.reason ?? "missing", v.name);
        if (!u.has(i))
            u.drop(i, "missing");
    }
    if (id !== undefined)
        u.parts.set("subject", subjectUsage(id, used));
    return u.build();
}
/**
 * The counts of the subjects of counting process data: the subjects (distinct ids, not missing, in the order of first
 * appearance) with a row among `usedRows` are used, the others left out (their indices in that order); a row without
 * an id belongs to no subject. With `unit` "group", the levels of a grouping factor (`id` its values) are counted the
 * same way.
 */
export function subjectUsage(id, usedRows, unit = "subject") {
    const used = usedRows instanceof Set ? usedRows : new Set(usedRows);
    const order = new Map();
    const hasUsed = new Set();
    for (let i = 0; i < id.length; i++) {
        const v = id[i];
        if (isMissingValue(v))
            continue;
        const key = `${typeof v}:${String(v)}`;
        let k = order.get(key);
        if (k === undefined)
            order.set(key, (k = order.size));
        if (used.has(i))
            hasUsed.add(k);
    }
    const u = new Usage(unit, order.size);
    for (let k = 0; k < order.size; k++)
        if (!hasUsed.has(k))
            u.drop(k, "missing");
    return u.build();
}
/**
 * Adds to a fit's counts (unit "row") the part `subject` of the subjects given by `id` (one per input row), from the
 * rows the counts say were used; the fit is returned
 */
export function withSubjects(fit, id) {
    const u = usageOf(fit);
    if (id === undefined || u === undefined || u.unit !== "row" || id.length !== u.nInput)
        return fit;
    const out = new Set(u.dropped.filter((d) => d.reason !== "zeroWeight").flatMap((d) => d.rows));
    const used = Array.from({ length: u.nInput }, (_, i) => i).filter((i) => !out.has(i));
    return attachUsage(fit, { ...u, parts: { ...u.parts, subject: subjectUsage(id, used) } });
}
/**
 * Gives a meta-analysis of the meta package's kind (the studies' TE and seTE, as given, NaN for a study without
 * weight) the counts of its studies: a study with a missing estimate or standard error, or a standard error that is
 * not positive, is left out of the pooling (R's k against k.all). A study with a missing value (NaN) in one of the
 * `inputs` (the function's data vectors by their names: e1, n1, ...) is left out as missing in those variables (1.47.0,
 * D1425); the others by their TE and seTE as before. Returns the result.
 */
export function withStudies(result, inputs, noEvents = []) {
    const te = result.TE ?? [];
    const se = result.seTE ?? [];
    const u = new Usage("study", te.length);
    // (their TE and seTE are NaN or Inf, but no input of theirs is missing)
    for (const i of noEvents)
        u.drop(i, "noEvents");
    if (inputs !== undefined)
        for (const [name, v] of Object.entries(inputs))
            for (let i = 0; i < te.length; i++)
                if (Number.isNaN(v[i]))
                    u.drop(i, "missing", name);
    for (let i = 0; i < te.length; i++) {
        if (u.has(i))
            continue;
        // a standard error given as 0 (metagen puts NaN in its place in the result) is a value, not a missing one
        if (inputs?.seTE !== undefined && inputs.seTE[i] === 0)
            u.drop(i, "invalidValue", "seTE");
        else if (Number.isNaN(te[i]))
            u.drop(i, "missing", "TE");
        else if (!Number.isFinite(te[i]))
            u.drop(i, "nonFinite", "TE");
        if (noEvents.includes(i))
            continue;
        const s = se[i];
        // (a given standard error of 0 is in the result as NaN: it was counted as missing)
        if (inputs?.["seTE"]?.[i] === 0)
            u.drop(i, "invalidValue", "seTE");
        else if (s === undefined || Number.isNaN(s))
            u.drop(i, "missing", "seTE");
        else if (!Number.isFinite(s))
            u.drop(i, "nonFinite", "seTE");
        else if (!(s > 0))
            u.drop(i, "invalidValue", "seTE");
    }
    return attachUsage(result, u);
}
/**
 * The counts of the comparisons (rows) of a network meta-analysis: a comparison with a missing estimate or standard
 * error, or a standard error of 0, is left out
 */
export function comparisonUsage(TE, seTE) {
    const u = new Usage("row", TE.length);
    for (let i = 0; i < TE.length; i++) {
        if (Number.isNaN(TE[i]))
            u.drop(i, "missing", "TE");
        if (Number.isNaN(seTE[i]))
            u.drop(i, "missing", "seTE");
        else if (seTE[i] === 0)
            u.drop(i, "invalidValue", "seTE");
    }
    return u;
}
/**
 * The counts of the `n` studies (or rows) of a meta-analysis of which those in `kept` were used; the others are left
 * out for `reason` (default "missing"), with the variable `variableOf` names when it does
 */
export function studyUsage(n, kept, unit = "study", variableOf, reason = "missing") {
    const used = new Set(kept);
    const u = new Usage(unit, n);
    for (let i = 0; i < n; i++)
        if (!used.has(i))
            u.drop(i, reason, variableOf?.(i));
    return u;
}
/**
 * Adds to a mixed model's counts (unit "row") one part per grouping factor (by its name, `g` or `g1:g2` of the data's
 * columns; a name that is not made of columns, such as a nested term's, gets none), with the unit "group": the
 * levels (distinct values, not missing, in the order of first appearance) with a row used are used, those all of
 * whose rows were left out are left out (R's ngrps after its model frame). The fit is returned.
 */
export function withGroups(fit, data, groups) {
    const u = usageOf(fit);
    if (u === undefined || u.unit !== "row")
        return fit;
    const out = new Set(u.dropped.filter((d) => d.reason !== "zeroWeight").flatMap((d) => d.rows));
    const cols = data;
    const parts = {};
    for (const g of new Set(groups)) {
        const names = g.split(":");
        const columns = names.map((nm) => (Object.hasOwn(cols, nm) ? cols[nm] : undefined));
        if (columns.some((c) => c === undefined || c.length !== u.nInput))
            continue;
        const id = Array.from({ length: u.nInput }, (_, i) => {
            const vals = columns.map((c) => c[i]);
            return vals.some(isMissingValue) ? null : vals.map((v) => `${typeof v}:${String(v)}`).join("\u0000");
        });
        parts[g] = subjectUsage(id, Array.from({ length: u.nInput }, (_, i) => i).filter((i) => !out.has(i)), "group");
    }
    if (Object.keys(parts).length === 0)
        return fit;
    return attachUsage(fit, { ...u, parts: { ...u.parts, ...parts } });
}
let usageHook;
/** Sets the hook of the contract audit (undefined: none) and returns the previous one */
export function setUsageHook(hook) {
    const previous = usageHook;
    usageHook = hook;
    return previous;
}
/** Tells the hook of the contract audit, when one is set, of a result (and of the public function that made it) */
export function noteUsage(result, source) {
    if (usageHook !== undefined && typeof result === "object" && result !== null)
        usageHook(result, source);
}
/** The counts of an input of `n` units of which none was left out */
export function fullUsage(n, unit = "row") {
    return { unit, nInput: n, nUsed: n, dropped: [] };
}
/**
 * Puts the counts in a result's field `dataUsage` (replacing any: the counts of an inner call on the rows kept are
 * not the input's) and returns the result. `usage` is a sink, the counts, or the number of input units (none left
 * out).
 */
export function attachUsage(result, usage, unit = "row") {
    const u = typeof usage === "number" ? fullUsage(usage, unit) : usage instanceof Usage ? usage.build() : usage;
    result.dataUsage = u;
    noteUsage(result);
    return result;
}
/**
 * The counts of a test's formula form whose inner call counts other units (the blocks of a matrix made from the rows):
 * the rows of the data, with the inner counts as the part named by their unit
 */
export function rowsWithInner(result, rows) {
    const inner = usageOf(result);
    const u = rows instanceof Usage ? rows.build() : rows;
    return attachUsage(result, inner === undefined ? u : { ...u, parts: { ...u.parts, [inner.unit]: inner } });
}
/** The dataUsage of an object (a fit or a test given to a function), or undefined */
export function usageOf(x) {
    if (typeof x !== "object" || x === null || Array.isArray(x))
        return undefined;
    const u = x.dataUsage;
    return typeof u === "object" && u !== null ? u : undefined;
}
/**
 * The counts of a result made from the objects it was given (fits, tests): the one object's, or, for several, the
 * first one's with one part per object (`"1"`, `"2"`, ...). Undefined when none has counts.
 */
export function usageFromGiven(given) {
    const all = given.map(usageOf);
    const some = all.filter((u) => u !== undefined);
    if (some.length === 0)
        return undefined;
    if (some.length === 1)
        return some[0];
    const parts = {};
    all.forEach((u, i) => {
        if (u !== undefined)
            parts[String(i + 1)] = u;
    });
    const { parts: _, ...first } = some[0];
    return { ...first, parts };
}
/**
 * Gives a result the counts of the objects it was made from (usageFromGiven), unless it has counts of its own or is
 * not a plain object (an array of values, a number). Returns the result.
 */
export function inheritUsage(result, given) {
    if (typeof result !== "object" || result === null || Array.isArray(result) || ArrayBuffer.isView(result))
        return result;
    if (Object.hasOwn(result, "dataUsage") || Object.isFrozen(result))
        return result;
    const u = usageFromGiven(given);
    if (u !== undefined) {
        result.dataUsage = u;
        noteUsage(result);
    }
    return result;
}
/**
 * The counts of a fit: the rows of the input (`nInput`) not among `rows` (the 0-based input rows the fit used) were
 * left out, for the reasons recorded in `sink` (a row without one: `"missing"`); the rows of `rows` that the sink
 * records with a weight of 0 (or listed in `zeroWeightRows`) are kept in the fit but not counted as used. `naAction`
 * (R's na.action) lists the same rows left out, so that the two cannot disagree.
 */
export function fitUsage(rows, nInput, given, zeroWeightRows) {
    // (a sink of another input, such as an outer call's, says nothing of these rows)
    const sink = given?.nInput === nInput ? given : undefined;
    const u = new Usage("row", nInput);
    // nothing left out, the usual case: every row used once, in order
    if ((sink === undefined || (sink.count === 0 && sink.parts.size === 0)) && zeroWeightRows === undefined && rows.length === nInput) {
        let i = 0;
        while (i < nInput && rows[i] === i)
            i++;
        if (i === nInput)
            return u.build();
    }
    const used = new Set(rows);
    for (let i = 0; i < nInput; i++) {
        const why = sink?.reasonOf(i);
        if (!used.has(i)) {
            if (why === undefined || why.reason === "zeroWeight")
                u.drop(i, "missing");
            else
                for (const v of why.variables.length === 0 ? [undefined] : why.variables)
                    u.drop(i, why.reason, v);
        }
        else if (why?.reason === "zeroWeight")
            u.drop(i, "zeroWeight", why.variables[0]);
    }
    for (const i of zeroWeightRows ?? [])
        if (used.has(i) && !u.has(i))
            u.drop(i, "zeroWeight", "(weights)");
    if (sink !== undefined)
        for (const [k, p] of sink.parts)
            u.parts.set(k, p);
    return u.build();
}
/** The sink of the code running under withUsage (none outside it) */
let current;
/**
 * Runs f with `sink` as the sink of the units left out by code far from the function's body (modelFrame), as
 * withWarnings sets the sink of `warn`. `undefined` runs f with no sink (an inner public call, `unreported`).
 */
export function withUsage(sink, f) {
    const saved = current;
    current = sink;
    try {
        return f();
    }
    finally {
        current = saved;
    }
}
/** The sink set by withUsage, or undefined */
export function currentUsage() {
    return current;
}
