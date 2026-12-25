/** Throws unless the array columns of `data` among `names` have `length` elements (default: the first of them) */
export declare function checkColumnLengths(data: Readonly<Record<string, unknown>>, names: readonly string[], length?: number): void;
/** The names in a formula that may be columns: its words, function names among them (which are not columns) */
export declare const formulaWords: (formula: string) => string[];
