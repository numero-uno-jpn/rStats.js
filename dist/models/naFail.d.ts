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
