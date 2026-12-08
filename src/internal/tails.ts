// Small helpers for the tails of distribution functions.
//
// Written for rStats.js in the clean-room rewrite of 2026-12 (experiments/precleanroom-log.md). log(1 - e^-x) is
// switched at x = log 2 between log(-expm1(-x)) and log1p(-exp(-x)), the choice that keeps both accurate
// (M. Mächler, "Accurately computing log(1 - exp(-|a|))", the Rmpfr package's vignette, 2012).

/** log(1 - e^(-x)) for x >= 0 (-Infinity at 0, NaN below) */
export function log1mexp(x: number): number {
  if (Number.isNaN(x) || x < 0) return NaN;
  return x <= Math.LN2 ? Math.log(-Math.expm1(-x)) : Math.log1p(-Math.exp(-x));
}

/** A probability P of the lower tail and Q = 1 - P of the upper, given as log Q (<= 0), in the requested form */
export function fromLogUpper(logQ: number, lowerTail: boolean, logP: boolean): number {
  if (lowerTail) return logP ? log1mexp(-logQ) : -Math.expm1(logQ);
  return logP ? logQ : Math.exp(logQ);
}

/** The same from log P of the lower tail */
export function fromLogLower(logP0: number, lowerTail: boolean, logP: boolean): number {
  return fromLogUpper(logP0, !lowerTail, logP);
}
