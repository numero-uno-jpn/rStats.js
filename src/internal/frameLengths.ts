// The columns that a formula names are of one length, as those of an R data frame: the code that reads rows by index
// would leave the last rows out, or read undefined, without a sign (1.49.2). A column the formula does not name may be
// of another length.

/** Throws unless the array columns of `data` among `names` have `length` elements (default: the first of them) */
export function checkColumnLengths(data: Readonly<Record<string, unknown>>, names: readonly string[], length?: number): void {
  for (const name of names) {
    const column = Object.hasOwn(data, name) ? (data[name] as { length?: unknown } | null | undefined) : undefined;
    if (typeof column !== "object" || column === null || typeof column.length !== "number") continue;
    length ??= column.length;
    if (column.length !== length) throw new RangeError(`variable lengths differ (found for '${name}')`);
  }
}

/** The names in a formula that may be columns: its words, function names among them (which are not columns) */
export const formulaWords = (formula: string): string[] => formula.match(/[\p{L}_.][\p{L}\p{N}_.]*/gu) ?? [];
