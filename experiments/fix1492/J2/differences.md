# New or changed departures from R

- D0654, D1303 (changed): survreg/tobit at toler.chol up to the default compare each Cholesky pivot with that column's own diagonal entry (not with the largest one), so results do not depend on a covariate's unit; a looser toler.chol and a design with no more rows than columns keep the largest-diagonal rule. Exactly aliased columns are found on the design itself. Evidence: test/fix1492-review-surv.test.ts (least squares by hand), survreg fixtures and fuzz tests unchanged.
- survreg: a NaN or null cluster label leaves the row out (R's na.action does the same).
- metaSubgroup: a missing subgroup label is an error.
- discomb/netcomb: an `inactive` naming no component is an error.
- metacont SMD beyond 1000 degrees of freedom: J and the variance are formed without cancellation.
- rmaGlmm CM.EL ML: a second search in centred, scaled moderators; its result is taken only where the likelihood is higher.
- powerFree1wayTest solving n: the smallest n whose group sizes are integers (multiples for a fractional allocRatio); classes of probability 0 are dropped.
- free1wayConfint PI/AUC/OVL: of the shift itself; OVL of loglog/cloglog beyond |8| by the crossing point of the two densities.
- D0942 (only if h1-fix.patch is applied): at mu != 0 the permutation statistic is T - E over the standard deviation from the information at mu (times N/(N-1) in variance, block by block); no exact or Monte Carlo p-value there.
