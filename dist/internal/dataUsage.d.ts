/**
 * What a result's {@link DataUsage} counts: input rows (`"row"`), pairs of a paired test (`"pair"`), blocks of a
 * blocked design (`"block"`), studies of a meta-analysis (`"study"`), subjects (`"subject"`: those of a survival fit
 * in the counting process form, or of a repeated measures design), series (`"series"`), the cells of a table of counts
 * (`"cell"`: a contingency table, the counts of a goodness-of-fit test), or groups (`"group"`: the groups of counts of
 * successes and trials or of events, as `propTest`'s, one for `binomTest(7, 20)`; the levels of a mixed model's
 * grouping factor). For a table or groups of counts, the units are the counts given, not the observations they count.
 *
 * @category Hypothesis tests
 */
export type DataUsageUnit = "row" | "pair" | "block" | "study" | "subject" | "series" | "cell" | "group";
/**
 * Why units were left out of a computation:
 * - `"missing"`: a missing value (NaN, or `null` / `undefined` in a data frame) in a variable;
 * - `"missingWeight"`: a missing weight;
 * - `"zeroWeight"`: a weight of 0 (the row stays in a fit's rows and per-row outputs, as in R, but is not counted as
 *   used: R's `nobs()` and degrees of freedom leave it out);
 * - `"nonFinite"`: an infinite value where only finite values are used;
 * - `"missingLabel"`: a missing group label;
 * - `"notInLevels"`: a value that is not among the levels given by the option `levels` (R's `factor(x, levels)`
 *   makes it NA);
 * - `"incompletePair"`: a pair with a missing value in either member;
 * - `"incompleteBlock"`: a block with a missing value in one of its cells;
 * - `"emptyGroup"`: the unit's group was left out as a whole;
 * - `"noEvents"`: a study with no events, or only events, in both groups, which has no estimate of the measure
 *   (`metabin`);
 * - `"invalidValue"`: a value outside the range the computation takes;
 * - `"unmatched"`: a unit to be matched (`match`) that found no match (within the caliper, or none left without
 *   replacement) and is in no pair.
 *
 * @category Hypothesis tests
 */
export type DataDropReason = "missing" | "missingWeight" | "zeroWeight" | "nonFinite" | "missingLabel" | "notInLevels" | "incompletePair" | "incompleteBlock" | "emptyGroup" | "noEvents" | "invalidValue" | "unmatched";
/**
 * Units left out for one reason (and one set of variables), in {@link DataUsage}'s `dropped`.
 *
 * @category Hypothesis tests
 */
export interface DataDrop {
    /** Why the units were left out. */
    reason: DataDropReason;
    /** The variable whose value left them out, when known (the first one when several). */
    variable?: string;
    /** All the variables whose values left them out, when there are more than one. */
    variables?: string[];
    /** How many units were left out. */
    count: number;
    /** The 0-based indices of the units left out, in the input (the rows of the data, the elements of a sample). */
    rows: number[];
}
/**
 * The observations a test or a fit used and left out (1.46.0; not an R object). `nInput` is `nUsed` plus the sum of
 * the counts of `dropped` (the rows of weight 0 included). Present on every test and fit and on the results made from
 * a fit, also when nothing was left out (`dropped` is then `[]`); a summary that returns a number (`mean` with `naRm`)
 * cannot carry it.
 *
 * R's counts: for a linear or generalized linear model (and `nls`), `nUsed` is R's `nobs()` (rows of weight 0 not
 * counted), and the rows of `dropped` other than those of weight 0 are R's `na.action` (the count of `naprint`). For a
 * Cox model, `nUsed` is the rows used (R's `fit$n`), not R's `nobs()`, which is the number of events; the part
 * `subject` is R's `n.id`. For a mixed model, the part of a grouping factor is R's `ngrps()`. For a meta-analysis,
 * `nUsed` and `nInput` are R's `k` and `k.all`. R's `quade.test` counts a block with a missing value among its blocks;
 * here it is left out (`"incompleteBlock"`). `format()` shows the counts in a line of their own, in place of R's
 * `naprint` line.
 *
 * @category Hypothesis tests
 */
export interface DataUsage {
    /** What is counted. */
    unit: DataUsageUnit;
    /** The number of units in the input. */
    nInput: number;
    /** The number of units the computation used. */
    nUsed: number;
    /** The units left out, by reason (`[]` when none was). */
    dropped: DataDrop[];
    /**
     * The counts of each sample (`x` and `y` of a two-sample test), each group (by its label), each fit of a comparison
     * (by its position, `"1"`, `"2"`, ...), or of the subjects or groups of a fit (`"subject"`; a grouping factor's name,
     * with the unit `"group"`).
     */
    parts?: Record<string, DataUsage>;
}
/**
 * The field of a result that reports the observations used and left out.
 *
 * @category Hypothesis tests
 */
export interface DataUsageResult {
    /** The observations used and left out (1.46.0). */
    dataUsage?: DataUsage;
}
/** A unit left out: its first reason and the variables that left it out */
interface Left {
    reason: DataDropReason;
    variables: string[];
}
/**
 * The sink of the units a function leaves out of its input (`nInput` units of `unit`). A unit left out for several
 * variables keeps its first reason and lists every variable.
 */
export declare class Usage {
    readonly unit: DataUsageUnit;
    nInput: number;
    private readonly left;
    /** The parts (samples, groups, fits, subjects), by name, in order */
    readonly parts: Map<string, DataUsage | Usage>;
    /**
     * Whether the input is the parts together (samples given apart: x and y, a list of samples), each part with its own
     * row numbers: the counts are then the sums of the parts' and `dropped` lists the parts' (each with its variable)
     */
    private combined;
    constructor(unit: DataUsageUnit, nInput: number);
    /** The counts of samples given apart (x and y, a list): one part per sample, named, with its own row numbers */
    static ofSamples(unit: DataUsageUnit, samples: Readonly<Record<string, number>>): Usage;
    /** The part named `name` made by part or ofSamples (undefined when there is none) */
    sample(name: string): Usage | undefined;
    /** Records that unit `row` (0-based) was left out for `reason`, by `variable` when known */
    drop(row: number, reason: DataDropReason, variable?: string): void;
    /** Whether unit `row` was left out */
    has(row: number): boolean;
    /** The reason unit `row` was left out (undefined when it was not) */
    reasonOf(row: number): Left | undefined;
    /** The number of units left out */
    get count(): number;
    /** A new part (a sample, a group), kept in order */
    part(name: string, unit: DataUsageUnit, nInput: number): Usage;
    /** The counts as a result's field */
    build(): DataUsage;
}
/**
 * A sink for the rows of vectors or a matrix given without a data frame: row `i` (of `n`) is left out for the first of
 * `variables` that is missing there (`missing(i)`), then for a missing weight; a row kept with a weight of 0 is
 * recorded as such.
 */
export declare function rowUsage(n: number, variables: readonly {
    name: string;
    missing: (i: number) => boolean;
    reason?: DataDropReason;
}[], weights?: ArrayLike<number>, weightName?: string): Usage;
/**
 * The values of a sample that `keep` keeps (default: those not NaN); the others are recorded in `sink` for `variable`:
 * a NaN as missing, an infinite value as not finite, any other as invalid
 */
export declare function keptValues(x: ArrayLike<number>, sink: Usage | undefined, variable?: string, keep?: (v: number) => boolean): number[];
/**
 * The counts of two variables observed together (x[i] with y[i]): a unit is left out when either is missing (unit
 * "row" and reason "missing" for the rows of two variables; unit "pair" and "incompletePair" for a paired test)
 */
export declare function pairUsage(x: ArrayLike<number>, y: ArrayLike<number>, unit?: DataUsageUnit, names?: readonly [string, string]): Usage;
/**
 * The counts of the samples of a one- or two-sample test that leaves out missing values (NaN): pairs when `paired`
 * (an incomplete pair left out), one sample, or the two samples apart (parts x and y). `keep` decides which values are
 * used (default: those not NaN).
 */
export declare function sampleUsage(x: ArrayLike<number>, y?: ArrayLike<number>, paired?: boolean, keep?: (v: number) => boolean): Usage;
/**
 * The counts of two factors observed together (x[i] with y[i], labels): a row is left out when either label is
 * missing (null, undefined or NaN)
 */
export declare function labelPairUsage(x: ArrayLike<unknown>, y: ArrayLike<unknown>, names?: readonly [string, string]): Usage;
/**
 * The number of counts given (the cells of a table, nested to any depth; a number is one): the units of dataUsage for
 * a test of counts, which are the counts given, not the observations they count
 */
export declare function countEntries(x: unknown): number;
/** The counts of a table of counts given as `x` (nested to any depth): its cells, none left out (unit "cell") */
export declare function cellUsage(x: unknown): DataUsage;
/**
 * The counts of variables observed together (one value per unit in each; a unit given as an array of values is
 * missing when one of them is): a unit is left out when a value is missing (NaN), for each variable that has one
 */
export declare function columnsUsage(n: number, columns: Readonly<Record<string, ArrayLike<number | readonly number[]> | undefined>>, unit?: DataUsageUnit): Usage;
/**
 * The counts of a fit of parallel arrays whose rows used are known (`kept`, 0-based): each row left out gets the
 * variables of `variables` missing there (with the reason given, default "missing"; a row without one: "missing"
 * without a variable). With `id` (the subject of each row, counting process data), the part `subject` counts the
 * subjects: those with no row used are left out (their indices in the order of first appearance). A row used with a
 * weight of 0 (`weights`) is recorded as such.
 */
export declare function keptUsage(n: number, kept: Iterable<number>, variables: readonly {
    name: string;
    values: ArrayLike<unknown> | undefined;
    reason?: DataDropReason;
}[], id?: ArrayLike<unknown>, weights?: ArrayLike<unknown>): DataUsage;
/**
 * The counts of the subjects of counting process data: the subjects (distinct ids, not missing, in the order of first
 * appearance) with a row among `usedRows` are used, the others left out (their indices in that order); a row without
 * an id belongs to no subject. With `unit` "group", the levels of a grouping factor (`id` its values) are counted the
 * same way.
 */
export declare function subjectUsage(id: ArrayLike<unknown>, usedRows: ReadonlySet<number> | Iterable<number>, unit?: DataUsageUnit): DataUsage;
/**
 * Adds to a fit's counts (unit "row") the part `subject` of the subjects given by `id` (one per input row), from the
 * rows the counts say were used; the fit is returned
 */
export declare function withSubjects<T extends object>(fit: T, id: ArrayLike<unknown> | undefined): T;
/**
 * Gives a meta-analysis of the meta package's kind (the studies' TE and seTE, as given, NaN for a study without
 * weight) the counts of its studies: a study with a missing estimate or standard error, or a standard error that is
 * not positive, is left out of the pooling (R's k against k.all). A study with a missing value (NaN) in one of the
 * `inputs` (the function's data vectors by their names: e1, n1, ...) is left out as missing in those variables (1.47.0,
 * D1425); the others by their TE and seTE as before. Returns the result.
 */
export declare function withStudies<T extends {
    TE?: readonly number[];
    seTE?: readonly number[];
}>(result: T, inputs?: Readonly<Record<string, ArrayLike<number>>>, noEvents?: readonly number[]): T;
/**
 * The counts of the comparisons (rows) of a network meta-analysis: a comparison with a missing estimate or standard
 * error, or a standard error of 0, is left out
 */
export declare function comparisonUsage(TE: ArrayLike<number>, seTE: ArrayLike<number>): Usage;
/**
 * The counts of the `n` studies (or rows) of a meta-analysis of which those in `kept` were used; the others are left
 * out for `reason` (default "missing"), with the variable `variableOf` names when it does
 */
export declare function studyUsage(n: number, kept: Iterable<number>, unit?: DataUsageUnit, variableOf?: (i: number) => string | undefined, reason?: DataDropReason): Usage;
/**
 * Adds to a mixed model's counts (unit "row") one part per grouping factor (by its name, `g` or `g1:g2` of the data's
 * columns; a name that is not made of columns, such as a nested term's, gets none), with the unit "group": the
 * levels (distinct values, not missing, in the order of first appearance) with a row used are used, those all of
 * whose rows were left out are left out (R's ngrps after its model frame). The fit is returned.
 */
export declare function withGroups<T extends object>(fit: T, data: object, groups: readonly string[]): T;
/**
 * A hook for the contract audit (test/helpers/contract.ts): it is told of each result that gets counts (attachUsage,
 * inheritUsage) and of each public function's result as it reports its warnings (`source` its name; warnings.ts's
 * `reported` outside `unreported`). Not set in normal use.
 */
export type UsageHook = (result: object, source?: string) => void;
/** Sets the hook of the contract audit (undefined: none) and returns the previous one */
export declare function setUsageHook(hook: UsageHook | undefined): UsageHook | undefined;
/** Tells the hook of the contract audit, when one is set, of a result (and of the public function that made it) */
export declare function noteUsage(result: unknown, source?: string): void;
/** The counts of an input of `n` units of which none was left out */
export declare function fullUsage(n: number, unit?: DataUsageUnit): DataUsage;
/**
 * Puts the counts in a result's field `dataUsage` (replacing any: the counts of an inner call on the rows kept are
 * not the input's) and returns the result. `usage` is a sink, the counts, or the number of input units (none left
 * out).
 */
export declare function attachUsage<T extends object>(result: T, usage: Usage | DataUsage | number, unit?: DataUsageUnit): T;
/**
 * The counts of a test's formula form whose inner call counts other units (the blocks of a matrix made from the rows):
 * the rows of the data, with the inner counts as the part named by their unit
 */
export declare function rowsWithInner<T extends object>(result: T, rows: Usage | DataUsage): T;
/** The dataUsage of an object (a fit or a test given to a function), or undefined */
export declare function usageOf(x: unknown): DataUsage | undefined;
/**
 * The counts of a result made from the objects it was given (fits, tests): the one object's, or, for several, the
 * first one's with one part per object (`"1"`, `"2"`, ...). Undefined when none has counts.
 */
export declare function usageFromGiven(given: readonly unknown[]): DataUsage | undefined;
/**
 * Gives a result the counts of the objects it was made from (usageFromGiven), unless it has counts of its own or is
 * not a plain object (an array of values, a number). Returns the result.
 */
export declare function inheritUsage<T>(result: T, given: readonly unknown[]): T;
/**
 * The counts of a fit: the rows of the input (`nInput`) not among `rows` (the 0-based input rows the fit used) were
 * left out, for the reasons recorded in `sink` (a row without one: `"missing"`); the rows of `rows` that the sink
 * records with a weight of 0 (or listed in `zeroWeightRows`) are kept in the fit but not counted as used. `naAction`
 * (R's na.action) lists the same rows left out, so that the two cannot disagree.
 */
export declare function fitUsage(rows: readonly number[], nInput: number, given?: Usage, zeroWeightRows?: readonly number[]): DataUsage;
/**
 * Runs f with `sink` as the sink of the units left out by code far from the function's body (modelFrame), as
 * withWarnings sets the sink of `warn`. `undefined` runs f with no sink (an inner public call, `unreported`).
 */
export declare function withUsage<T>(sink: Usage | undefined, f: () => T): T;
/** The sink set by withUsage, or undefined */
export declare function currentUsage(): Usage | undefined;
export {};
