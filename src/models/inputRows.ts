// The number of input rows a fit was given (before the rows with a missing value were dropped), for the functions that
// take one value per input row of a fit (vcovCL's cluster). Kept in the result, as its field `inputRowCount`.
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rStats.js, no ported code. Its
// lines from 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API
// documentation, made from R's output and the reports, not from R's source.

import type { DataFrame } from "./modelFrame.js";

/** Records the number of input rows of a fit (its field `inputRowCount`) and returns the fit */
export function setInputRowCount<T extends object>(fit: T, n: number | undefined): T {
  if (n !== undefined) (fit as { inputRowCount?: number }).inputRowCount = n;
  return fit;
}

/**
 * The number of input rows of a fit: as recorded, or else one more than the last row used (a fit made elsewhere,
 * whose trailing rows dropped for a missing value cannot be known)
 */
export function inputRowCount(fit: object, rows: readonly number[]): number {
  const n = (fit as { inputRowCount?: unknown }).inputRowCount;
  return typeof n === "number" ? n : rows.length === 0 ? 0 : rows[rows.length - 1]! + 1;
}

/** The number of rows of a data frame: the length of a column of the formula's variables, else of its first column */
export function dataRowCount(data: DataFrame, variables: readonly string[]): number | undefined {
  for (const v of variables) if (Object.hasOwn(data, v)) return data[v]!.length;
  return Object.values(data)[0]?.length;
}
