// Tables of sums of squares in the units of the response as fitted (divided by 2^k, so that 2^2k scales the tables
// that the functions return), kept in the result object (its field `scaledTable`) for the effect sizes: those are
// ratios of sums of squares, which the returned tables can no longer give where their sums of squares overflow (data
// around 1e154). Written for rStats.js.
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rStats.js, no ported code. Its
// lines from 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API
// documentation, made from R's output and the reports, not from R's source.

/**
 * A table with the columns of the returned one, its sums of squares in the units of the fit (the field `scaledTable`
 * of the results of `anova`, `aovSummary`, `aovEz` and `aov` with `Error()`).
 *
 * @category Linear models and ANOVA
 */
export interface ScaledTable {
  colNames: string[];
  rowNames: string[];
  table: number[][];
}

/**
 * The scaled table of anova(), aovSummary() and aovEz() results; the scaled strata of aov() with Error() and its
 * summary (the field `scaledTable`), if the object has one
 */
export function scaledTableOf(x: unknown): ScaledTable | ScaledTable[] | undefined {
  const s = typeof x === "object" && x !== null ? (x as { scaledTable?: unknown }).scaledTable : undefined;
  return typeof s === "object" && s !== null ? (s as ScaledTable | ScaledTable[]) : undefined;
}
