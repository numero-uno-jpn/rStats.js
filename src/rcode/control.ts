// How exactly R estimates tau^2, written for rCode: the tolerance in proportion to the sampling variances.
//
// Written for rStats.js (no ported code) from the help page of metafor's rma.uni (its `control`).
//
// metafor stops where tau^2 changes by less than 1e-5, an absolute value; rStats.js goes on to the solution. A fixed
// small threshold does not do: below the rounding of a large tau^2 (mean differences in the hundreds) R never gets
// there and stops with an error, and for rates of 1e-3 it is still coarse. 1e-12 of the median variance has given
// tau^2 to 1e-10 for data scaled by 1e-3 to 1e5 (REML, ML, EB and PM), without an error.

import { isRef, isVector, rArg, rCall, rScalar, rVector } from "./text.js";

/** A column as an operand: an expression such as N - nC in parentheses */
const operand = (column: unknown): string => (isRef(column) && !/^[\p{L}\p{N}._$]+$/u.test(column.text.trim()) ? `(${column.text})` : rVector(column));

/** A formula of the variances: as R code and as a function of the values */
export interface VarianceRule {
  code(...columns: string[]): string;
  value(...columns: number[]): number;
}

const median = (x: readonly number[]): number => {
  const s = x.filter((v) => !Number.isNaN(v)).sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length === 0 ? NaN : s.length % 2 === 1 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** The tolerance: a number (one digit) where the values are given, else an expression of the R names */
export function toleranceCode(rule: VarianceRule, columns: readonly unknown[]): string {
  if (columns.every((c) => isVector(c) && !Array.from(c).some(isRef))) {
    const rows = columns.map((c) => Array.from(c as ArrayLike<unknown>, (v) => (typeof v === "number" ? v : NaN)));
    const typical = median(rows[0]!.map((_, i) => rule.value(...rows.map((r) => r[i] ?? NaN))));
    // (nothing to go by: a data set without a usable variance is an error in both)
    return rScalar(typical > 0 && typical < Infinity ? Number((1e-12 * typical).toPrecision(1)) : 1e-14);
  }
  return `1e-12 * median(${rule.code(...columns.map(operand))}, na.rm = TRUE)`;
}

/** The control of an estimator of tau^2; "" for those that do not iterate */
export function controlCode(method: string, tolerance: string): string {
  switch (method) {
    case "REML":
    case "ML":
    case "EB":
      return rArg("control", rCall("list", [rArg("threshold", tolerance), rArg("maxiter", "1000")]));
    case "PM":
    case "PMM":
      return rArg("control", rCall("list", [rArg("tol", tolerance)]));
    default:
      return "";
  }
}
