# P6: meta-analysis (findings M1 to M10 of review4), time order

The scripts load two bundles of src/entries/tests.ts, the base ebf04c169 and the new code (`O` and `N` of h5.mjs); the bundles are not kept.

- M1: Newton steps for the mode of the integrand cycled between two points in some tables, so the quadrature sat beside the mode (errors of the log-likelihood up to 5e5 in random tables). Bracketed steps now. Then found: the 40-node rule itself is off for wide random effects (1e-7 at tau = 2, 1e-2 at tau = 16): from |tau| > 1.5 the trapezoid rule on the whole integrand, checked against a finer one (1e-9). The Hessian is taken in centred, scaled moderators. cmel.mjs, 240 sets: likelihood short 5, standard errors wrong 4, dependent on the origin 3 before; 0 after. 700 more sets: 1 whose standard error moves by 2e-4 with the origin.
- M3: 01-metaprop-equal.R: R's ML fit fails for equal proportions and meta falls back to the common-effect fit. The random fit is now that, tau2 0. (degenerate134-mixmeta: two known differences disappeared and were taken off the list.)
- M2, M4: rows are matched to the columns as given (`modsGiven` of the fit). First version: a redundancy check failed at a value of 0 from rounding in the coefficients; those below 1e-10 of the largest are set to 0.
- M6: highest maximum over a grid that follows from the variances (ratio 1.3), rmax.mjs. First attempt at M8, a stop at a step below 0.01 standard errors, left cases short; replaced by the gain of the log-likelihood (1e-5).
- M5: the same grid in rmaMv; line scans, then (t5.mjs) also a term's correlation with a common variance, one level without variance, and short runs of the scoring from the starts, each added because a multi-start search still found a higher point. The refits of profileRmaMv and confintRmaMv give starts and do not search.
- M10: the search after the iterations run out also with maxiter given (100 or more).
- M7: designCoordinates; pred, se and QM of a cubic in years agree with those of year - 2005 to 1e-10 (before: se off by 20 %, pred of rmaMv by 8 %, QM of robustRma by a factor of 3).
- M9: Imhof's integrand falls slowly and oscillates for few, very unequal weights. A contour integral of the Laplace transform for up to 8 weights (tal.mjs: 3e-14 for two weights, against up to 1.2e-3 before); with more weights the integral stays (it agrees to 1e-10).
- Found by the new test of M10, in the new search: a stop on a flat stretch was taken for the maximum the grid climbs to from there, which was then skipped (0.167 below). Repaired in rma and rmaMv.
- Found by numerics15: the grid did not end for subnormal variances (its first point was 0). Repaired.
- My test of M8 first asked for equal tau2 in all units; the rule only promises a log-likelihood within 1e-5, and the test now says that.
- bits.mjs: 5780 calls on ordinary data (rma, metareg-like models, predictions, robustRma, metagen, rmaMv, metaprop, rmaGlmm, genqInterval): all keep their bits.
- warningInventory: the ledger holds the line of a warning of rmaMv.ts, which moved by more than its 200 lines; the line number was updated.
