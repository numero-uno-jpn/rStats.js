# 1.35.0 (metafor's rma.mv: R, CAR, the spatial structures, GEN, sparse): the record of the trial and error

The clean-room evidence for rma.mv's known correlation matrices `R` (with `Rscale`), the structures CAR, SPEXP, SPGAU,
SPLIN, SPRAT, SPSPH (with the distances of `dist`) and GEN, and `sparse`. Every attempt in order, the failed ones too.
Nobody read the source of R or of the packages: the help pages (printed as text with `print(help(topic, package = ...,
help_type = "text"))`), the cited papers and the output of exported functions. All runs: R 4.6.2 x86_64
(`rstats-oracle-amd64:4.6.2`, metafor 5.2.1, metadat 1.6.0), scripts checked with `scripts/r-experiment-check.mjs`, run
with `--network none --memory 1200m`. The fixture `test/fixtures/rmamv135.json` (`oracle/rmamv135.R`, copies
`oracle/_rmamv135-*.R` of the experiments R1, S1, P1, E1), the tests `test/rmamv135.test.ts`.

## Experiment 0: the help pages (`feat135-rmamv-help.R`, `feat135-rmamv-help2.R`, 2026-12-03)

rma.mv, misc-options and the pages of dat.konstantopoulos2011, dat.moura2021, dat.besson2016, dat.crede2010,
dat.berkey1998, dat.ishak2007, dat.fine1993, dat.maire2019, dat.obrien2003, dat.lim2014 (the text is not kept: about
2700 lines; the scripts are). What they state:

1. `R`: "an optional named list of known correlation matrices corresponding to (some of) the components specified
   via the random argument"; for a `~ 1 | id` term, `R = list(id = Cor)`; "the column/row names of the correlation
   matrix ... must therefore correspond to the unique values of the id variable"; for several `~ 1 | id` terms, none,
   some or all may have one. `Rscale`: "none" (0, FALSE) no scaling; "cor" (1, TRUE) cov2cor; "cor0" (2) cov2cor then
   (R − min R) / (1 − min R); "cov0" (3) R − min R.
2. CAR: "the values of the inner variable should reflect the exact time points"; tau2 and rho of length 1.
3. Spatial: `random = ~ var1 + var2 + ... | outer`, distances (by default Euclidean) between points with the same outer
   value; the correlations (after Pinheiro and Bates 2000): SPEXP exp(−d/rho), SPGAU exp(−d²/rho²), SPLIN
   (1 − d/rho) I(d < rho), SPRAT 1 − (d/rho)² / (1 + (d/rho)²), SPSPH (1 − 1.5 (d/rho) + 0.5 (d/rho)³) I(d < rho); the
   covariance is the correlation times tau². The "undocumented" `dist`: "maximum", "manhattan", "gcd" (great-circle,
   WGS84 ellipsoid, longitude and latitude), or a distance matrix as a list element with `random = ~ id | outer`.
   dat.maire2019's example: `random = ~ site_station | const, struct = "SPGAU", dist = list(dmat), control =
   list(rho.init = 10)` with the note that the start of rho had to be adjusted "so that the optimizer does not get
   stuck in a local maximum".
4. GEN: `random = ~ var1 + var2 | outer` adds "random slopes" (and a random intercept unless removed from the inner
   term) with "a general unstructured (but positive definite)" covariance; dat.obrien2003's `random = ~ bmicent |
   study, struct = "GEN"`.
5. `sparse`: "use sparse matrix objects to the extent possible (can speed up model fitting substantially for certain
   models)"; the Note: the function works with the whole k x k marginal covariance, `sparse = TRUE` uses the Matrix
   package.
6. Installed: Matrix yes, ape no (the phylogenies of dat.moura2021 and dat.lim2014 cannot be made into matrices: the
   experiments make their own correlation matrices), sp and geosphere no.

## Experiment 1: R (`feat135-rmamv-R1`)

24 estimates of 8 "species" with a covariance matrix C = Z Z' + diag (Z 8 x 3, rounded), the fits with tight nlminb
(rel.tol 1e-12, falling back to the default where it does not converge) and at fixed sigma2 (0.05).

1. The model is M = V + sigma2 R[g_a, g_b] for every pair of estimates (all levels correlated, not only those in a
   group): the REML and ML log-likelihoods at fixed sigma2 agree with rStats.js's to 6e-16 for the four Rscale, the
   coefficients and standard errors to 1e-15 (checked in TS after the implementation).
2. Rscale: 0, 1, 2, 3, TRUE, FALSE are none, cor, cor0, cov0, cor, none; "foo": match.arg's error ("'arg' should be
   one of ..."); 4: "Unknown 'Rscale' value specified.". "none" and "cov0" have the same REML likelihood (R − min R
   adds a multiple of 11' to M, which the restricted likelihood does not see with an intercept) but different
   standard errors; likewise "cor" and "cor0".
3. The names: another order gives the same fit; extra levels in R are allowed, with the warning "There are rows/columns
   in the 'R' matrix for 'species' for which there are no data."; a missing level: "There are levels in 'species' for
   which there are no matching rows/columns in the corresponding 'R' matrix."; no dimnames: "Elements of 'R' must have
   dimension names."; row names only: works; row and column names that differ (the column names reversed): another
   value (−11.33 against −12.61), not pursued (rStats.js's matrix has one set of names, Choice 26).
4. A list name not in random: the warning "Argument 'R' specified, but list name(s) not in 'random'." and the matrix
   ignored; an unnamed list or a bare matrix: "Argument 'R' must be a *named* list."; a matrix that is not symmetric:
   "Elements of 'R' must be symmetric matrices."; a singular R: fitted; a correlation of −3 (Rscale none, not positive
   semi-definite): "Final variance-covariance matrix is not positive definite." (also at fixed sigma2 0.01).
5. Nested `~ 1 | species/id`: R for "species" (the outer term) works; R for "id" gives the "not in 'random'" warning:
   the names of R are the terms' names ("species", "species/id"), not the variables.
6. A single species (with R): R's warning about the single-level factor, then the error "'V' is not a square numeric
   matrix" (an R failure: a 1 x 1 matrix dropped to a vector, presumably). rStats.js fixes sigma2 to 0 with the
   warning, as for a single-level factor without R (Choice 29).
7. profile, confint (sigma2 of the R term: 0 at its bound, R 5e-12), predict (the PI adds the sum of the sigma2),
   robust by species: as for the other rma.mv fits.

## Experiment 2: CAR, the spatial structures, GEN; probes of R (`feat135-rmamv-S1`)

1. CAR on dat.ishak2007 (long format, the times in months 3, 6, 12, 24): at fixed tau2 30 and rho 0.9 the objective
   is tau2 rho^|t − t'| within a study (rStats.js 3e-16 after the implementation); g.nlevels (4, 46) are the distinct
   times and studies; g.levels NULL. The tight fit: "Optimizer (nlminb) did not achieve convergence"; the default fit:
   rho 0.9999999997 (at its bound 1). A negative fixed rho: "Specified value(s) of rho must be in [0,1]."; a character
   inner variable: "Inner variable in '~ inner | outer' term must be numeric for 'struct="CAR"'."; fractional times
   (months / 12) are used as they are.
2. Spatial on 30 random points (x, y in [0, 10], three regions): at tau2 0.1 and rho 3 the five correlations of the help
   give R's objective to 2e-15, with one outer level and with three; "maximum" (the largest coordinate difference)
   and "manhattan" (the sum) too; one coordinate (`~ x | const`) works. g.nlevels (30, 1): the distinct locations
   (29 when two estimates share a place); g.names the coordinates and the outer variable. "gcd": "Please install the
   'sp' package to compute great-circle distances." (not in the image); an unknown dist: "Argument 'dist' must be one
   of 'euclidean', 'maximum', 'manhattan', or 'gcd'.".
3. The fits: tight nlminb fails for SPEXP and SPRAT ("did not achieve convergence"), the default converges; for SPGAU,
   SPLIN and SPSPH R stops at a range below the smallest distance (0.087, 0.48, 0.43), where every correlation is 0
   and the likelihood is flat in the range: the same log-likelihood as rStats.js's fits at other ranges (to 2e-15).
4. dat.maire2019 (35 stations, a river-distance matrix, SPGAU): at tau2 0.5, rho 20 the objective to 2e-15. With
   `rho.init = 10` R reaches ll −198.169 (rho 15.06); with its default start it stops at a lower local maximum, ll
   −202.628 (rho 129). `dist = dmat` (not in a list) works too. Two terms (`~ 1 | site/station` and the spatial one):
   no convergence with tight control. The profile over rho (1 to 200): NA at 4 of 6 points (R's refits fail).
5. GEN on dat.obrien2003 (the percentages of the help): at tau2 (10, 0.2), rho 0.3 the objective is z_a' G z_b with
   z = (1, bmicent) and G = D^(1/2) R D^(1/2) (rStats.js 8e-14); g.nlevels (33, 13): the distinct rows of the inner
   model matrix and the studies; g.names ("intrcpt", "bmicent", "study"). `~ 0 + bmicent` and `~ bmicent − 1`: one
   column, rho empty; two slopes (`~ bmicent + bmi`): three variances, three correlations column-wise; a factor
   (`~ factor(grp > 2)`) expands to its dummy as in a model formula. predict: no prediction interval (pi.lb absent).
   `struct = "UN"` with this inner variable: the 33 levels as a factor (another model).
6. **A difference found in the tests**: GEN with one column and tau2 fixed (`~ 0 + bmicent`, tau2 0.2): R's AIC is
   −2 ll + 6, BIC −2 ll + 3 log(k − p): it counts 3 parameters with p = 2 and no estimated component (with two
   columns and every component fixed it counts 2). rStats.js counts the estimated parameters (2): Choice 31.
7. Probes of R's handling of R: the minimum of cor0 and cov0 is over the levels with data (a level D with −0.6 to the
   others, no data: the same values as without it, with the "no data" warning); a level whose rows all have NA yi:
   the same "no data" warning before R's "3 rows with NAs omitted from model fitting."; `~ 1 | cl/sub` with R for
   "sub": not a term's name (warning). Row names NULL and column names present: works; row and column names in other
   orders: another value (as experiment 1).

## Experiment 3: profile, confint, predict, sparse, boundaries (`feat135-rmamv-P1`)

1. CAR on simulated data (30 studies, times among 0, 1, 2.5, 4, 7, true rho 0.6): REML rho 0.496. profile's default
   range for rho: 0 to est + 0.5 (est − 0.5 < 0 clamped to 0); for tau2 est/4 to 4 est. confint(rho): (0.145, 0.712).
   `confint(fit)` for all components failed in my wrapper ("'data' must be of a vector type"): the components one by
   one instead.
2. SPEXP (experiment 2's data): profile's default range for rho est/2 to 2 est. confint(rho): (0.1092, 10.924) =
   (est/10, 10 est) exactly: the ends of R's search, where the profile is still above the cut (rStats.js's profile
   at both is −16.28 and −17.62 against the cut −18.02; its interval (0, 1712), the profile at 1e6 −18.021): Choice 30.
3. GEN: profile's default range for rho est − 0.5 to 0.99999 (a correlation).
4. sparse = TRUE: the same fits as FALSE within nlminb's stopping (CAR 1e-11, SPEXP 4e-10, GEN 3e-9 in the
   components); the spatial fit with the warning of the Matrix package "Setting class(x) to multiple strings ...;
   result will no longer be an S4 object" (not imitated: Choice 27).
5. A spatial fixed rho 0: every result NaN (d/0); −1: "Specified value(s) of rho must be >= 0.". rStats.js: at 0 the
   limit, all correlations 0 (Choice 28), below 0 R's error.
6. One location (all coordinates equal) and GEN with a constant column (`~ one | study`): "Cannot fit model since
   inner term only has a single level." (fixed or not). One time of CAR: the warning "Inner factor has only a single
   level, so fixed value of rho to 0." and the fit.
7. GEN rho 1.5: "Specified value(s) of rho must be in [-1,1]." (rStats.js keeps its message of the other structures,
   "Fixed correlations must be between -1 and 1.").
8. dist matrices: a level missing: "There are levels in 'site_station' for which there are no matching rows/columns in
   the corresponding 'dist' matrix." (also without names); not symmetric: "Distance matrices specified via 'dist'
   must be symmetric matrices.".
9. Two inner | outer terms: CS (region | const) with SPGAU, SPEXP with SPRAT, and one struct for both: objectives
   agree (2e-15); h.names as g.names.

## Experiment 4: the edges (`feat135-rmamv-E1`)

1. Scales: estimates × 1e150 and variances × 1e300: R fits R, CAR and SPEXP (its components within 3e-4 of the unit
   scale fits; the R term's near-zero sigma2 1e-8 of the other instead of 0); its GEN stays at the start (tau2 equal,
   rho 0.5). × 1e−150: R's R fit is wrong (sigma2 7.8e-8 against 5e-302 expected), CAR and SPEXP give tau2 0, GEN
   "Final variance-covariance matrix is not positive definite." rStats.js: the same fit scaled (1e-7) at both.
2. Coordinates × 1e±100: R's fits and fixed objectives follow (rho × 1e±100); GEN's column × 1e100: R "not positive
   definite", × 1e−100: "Model matrix not of full rank". rStats.js: the range and the slope's variance follow.
3. + 1e8: R's SPEXP fit with yi, x and y + 1e8 loses digits (ll 4e-11 apart from the unshifted, QM 8e17); CAR's times
   + 1e8 (exact) give the same objective.
4. NA in a random term's variable: R's errors "No NAs allowed in variables specified in the 'random' argument." (a
   `~ 1 | id` term) and "... specified via the 'random' argument." (an inner | outer term), not the omission of the
   row. rStats.js before 1.35.0 took NA as a level of a `~ 1 | id` term (a bug found here: Choice 32).
5. Ties: two estimates of a study at one CAR time (correlation 1): fitted as R. An R of ones with cor0: (R − 1) / 0,
   R's fit is NaN (rStats.js: an error, Choice 33); an identity R gives the fit without R; equal estimates: sigma2 0.
6. Larger fits: 400 levels with R = exp(−|i − j| / 50): R 12 s (under emulation), rStats.js 5.8 s; 300 points of
   SPEXP: R 41 s, rStats.js 7.6 s (seven starts of the range). Both reach R's log-likelihood (1e-12).

## The implementation and its checks (in TS, after experiments 1 to 4)

1. The structures are J x J covariances of the inner "levels" (CAR: the times; spatial: the locations, by their
   coordinates or the names of the dist matrix; GEN: the distinct rows of the inner model matrix, via the moderators'
   formula code), so the pairs within an outer level and the block structure of 1.27.0 stay. R terms add sigma2 R to
   every pair and join the blocks of levels with a non-zero correlation.
2. The internal scale: distances divided by a power of two (the range with them), GEN's columns by powers of two (their
   variances with the squares); CAR's times are not scaled (rho^d changes with the unit).
3. The spatial range: several starts (quantiles 0.1 to 0.9 of the positive distances, half the smallest, twice the
   largest), the best fit kept (dat.maire2019: −198.169 without a start; R's default −202.628). The first version
   took the quantiles only and found a lower local maximum for SPSPH (−16.48 against −16.27): the start below the
   smallest distance added. On the flat part (range below the smallest distance) Fisher scoring's step was NaN (the
   information 0, its inverse Infinity × 0): such steps now go to the next ridge (it took 12 s and returned NaN).
4. checkOptions skips arrays (the generated check of `dist`'s matrix keys met `dist: [matrix]`).
