import { Usage, type DataUsage } from "../internal/dataUsage.js";
/**
 * The option naAction of a test's formula form: checked, and with "fail" an error when a column of the data named in
 * the formula has a missing value (NaN, null or undefined) in a row
 */
export declare function testNaFail(formula: string, data: object, value: unknown, fn: string): void;
/**
 * "fail" checked before a fit on the variables of its formula (a row with a missing value there is a row the fit
 * leaves out), so that a fit that would leave out rows is not run (1.43.0 review); withNaAction checks the rows the fit
 * used after it (weights, offsets and other variables given in the options). A formula the parser does not take is
 * left to the fit.
 */
export declare function failBeforeFit(formula: string, data: object, options: {
    naAction?: unknown;
} | undefined, fn: string): void;
/**
 * Runs the data helper of a test's formula form (twoSampleData, kSampleData, ...) with a sink of dataUsage for the
 * rows of the data (1.46.0), after the check of naAction "fail" on the columns. With "fail" a row left out for another
 * reason is an error too: a value not among the levels given (R's factor() makes it NA, and na.fail stops) or a call
 * whose value is missing (log of a negative number).
 */
export declare function testFormulaData<T>(formula: string, data: object, naAction: unknown, fn: string, f: () => T): {
    value: T;
    usage: Usage;
};
/**
 * Records in `sink` (or a new sink for the rows of the data) the reasons of the rows left out by a fit whose model
 * frame does not record them (its own frame): a missing value in a column of the data that the formula uses, a
 * missing weight (`weights`: a column's name or one value per row) and a weight of 0 (the row is kept but not counted
 * as used). Rows already recorded keep their reasons. A formula the parser does not take records nothing.
 */
export declare function formulaMissing(formula: string, data: object, sink?: Usage, weights?: unknown): Usage;
/** The counts of the rows of a paired test's formula form as pairs (each row a pair; a missing member: an incomplete pair) */
export declare function asPairs(usage: Usage): DataUsage;
