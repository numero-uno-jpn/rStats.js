# 1.35.0 (metafor, the rest): the record of the trial and error

The clean-room evidence for metafor's remaining parts in 1.35.0: rma.uni's estimators PMM, GENQ and GENQM with user
weights, vcalc's time2 and rvars, robust's clubSandwich (CR2) and rma.glmm's experimental measures RR, RD, PLN and PR.
Every attempt in order, the failed ones too. Nobody read the source of R or of the packages: the help pages (printed as
text with `print(help(topic, package = ..., help_type = "text"))`), the cited papers and the output of exported
functions. All runs: R 4.6.2 x86_64 (`rstats-oracle-amd64:4.6.2`, metafor 5.2.1, metadat 1.6.0, sandwich), scripts
checked with `scripts/r-experiment-check.mjs`, run with `--network none --memory 1200m`. The fixture
`test/fixtures/metafor135.json` (`oracle/metafor135.R`, copies `oracle/_metafor135-*.R`), the tests
`test/metafor135.test.ts`. Not done: rma.mv's known correlation matrices `R`, the spatial, CAR and GEN structures and
`sparse` (item 2 of the brief, the last in its priority order).

## Experiment 0: the help pages (`feat135-metafor-help.R`, 2026-12-03)

rma.uni, rma.mv, robust, vcalc, rma.glmm, misc-models, misc-options, confint.rma, predict.rma, weights.rma (the text is
not kept: 4300 lines; the script is). What they state:

1. rma.uni: `method = "GENQ"` the generalized Q-statistic estimator (DerSimonian and Kacker 2007; Jackson et al. 2014),
   "a general method-of-moments estimator requiring the specification of weights (the HE and DL estimators are just
   special cases with equal and inverse sampling variance weights)"; `"PMM"` and `"GENQM"` the median-unbiased versions
   of PM and GENQ, which "equate the respective estimating equations not to their expected values, but to the medians
   of their theoretical distributions" (Viechtbauer 2021). PM, PMM and GENQM use uniroot with `tol` eps^0.25 and the
   upper end max(100, 10 mad(yi)^2). `weights`: user-defined weights (the model fitted with them).
2. confint.rma: `type` "QP", "GENQ", "PL" or "HT"; the generalized Q-statistic interval (Hartung and Knapp 2005,
   Jackson 2013) "is automatically used when the model was fitted with method="GENQ" or method="GENQM"".
3. vcalc: `time2` the time points of the second condition of contrasts (within-subjects designs with time1, grp1,
   grp2); `rvars` "the variables that correspond to the correlation matrices of the studies": the first k_i variables
   of the k_i rows of a cluster, the lower triangle; "the rows ... corresponding to a particular study are in
   consecutive order"; as many variables as the rows of the largest cluster; the other arguments ignored.
4. robust: `clubSandwich = TRUE` uses the clubSandwich package: CR2 (Bell and McCaffrey 2002, Tipton 2015, Pustejovsky
   and Tipton 2018), Satterthwaite df for the t tests, the HTZ test (Zhang 2012, 2013; Tipton and Pustejovsky 2015).
   **clubSandwich is not installed in the image** (`installed.packages()`), nor in the checker's allowed packages.
5. rma.glmm: the help names only OR, IRR, PLO and IRLN.

## Experiment 1: PMM, GENQ, GENQM on bcg (`feat135-metafor-est1`)

RR of dat.bcg, with and without ablat, with `weights = n` (the total sizes), tight `tol` 1e-12.

1. GENQ and GENQM without weights: "Must specify the 'weights' argument when method='GENQ'." (and 'GENQM').
2. **User weights change the coefficients of every estimator** (REML, DL, EE, PM, PMM: beta −0.2356 with the weights n
   against −0.71 without) but not tau2 (REML's 0.3132 either way): the weighted least squares b = (X'AX)^-1 X'Ay.
3. Candidates checked in TS (scratch, not kept): GENQ tau2 = (Q_a − tr(P_a V)) / tr(P_a), P_a = A − AX(X'AX)^-1X'A; its
   se sqrt(2 tr(P_a M P_a M)) / tr(P_a); vb = (X'AX)^-1 X'A M A X (X'AX)^-1, M = diag(v + tau2): all to 1e-15.
   GENQ with weights 1/vi gives DL's tau2 and se.tau2 (as the help says).
4. weights(fit): the percentages of the user weights.
5. A slip of the script: `out$PMMmods` was assigned twice (the loop's weighted fit, then a fit without weights), so
   the key holds the unweighted fit. It looked first like R ignoring the weights for PMM with moderators; experiment 3
   (`pmmModsW`) shows the weighted fit is weighted as for every other estimator. Kept as it is (the test says so).
6. R's default tol (eps^0.25) moves PMM's tau2 by 6e-5 relative (0.343409 against 0.343388 with tol 1e-12).

## Experiment 2: weights in the tests, predict, confint; the boundaries (`feat135-metafor-est2`)

1. test = "knha" with weights: the factor s2 is the inverse-variance fit's Q(tau2)/(k − p) (candidate a: 1e-15), not
   the weighted residuals' (candidate b). predict: se from the sandwich vb, the PI with tau2 added.
2. A weight 0: the same values as the fit without the study (it takes no part); NA: R omits the study with its
   warning; −1: "Negative weights are not allowed."; a shorter vector: "Length of 'yi' and 'weights' are not the same."
3. PMM: Q(tau2) = qchisq(0.5, k − p) (1e-13 in tau2). PMM's se.tau2 is not the delta method of PM in rStats.js
   (8 % apart, 0.1848 against 0.1998); PM's se.tau2 is already a known difference (D0667: R's formula unknown); the
   candidates of D0667 (ML and REML information, delta with tr P) were tried again for PMM: none (two studies: the
   REML form). Not pursued (the rule of two experiments).
4. GENQM solves P(Q_a ≤ q_obs | tau2) = 1/2 with the eigenvalues of S^(1/2) P_a S^(1/2): 1e-12 with the existing
   pWeightedChisq (Ruben's series, Imhof's integral). GENQM's se.tau2 is GENQ's formula at the GENQM estimate (1e-12).
5. confint with R's default tolerance: the intervals differ by 1e-4 (uniroot): experiment 3 repeats them with
   control tol 1e-13.

## Experiment 3: the functions of a weighted fit; edges (`feat135-metafor-est3`)

1. The QP and the profile-likelihood intervals agree to 1e-9 with control tol 1e-13. The PL interval of a weighted fit
   uses the ML likelihood at the weighted coefficients (−16.9539 for the GENQ fit, R's fitstats; with the
   inverse-variance coefficients −12.71); for REML the same residuals with −½ log|X'WX| of the inverse-variance weights
   (the interval to 1e-15; R's REML logLik with weights, −15.751, was not reproduced by three candidates, but the
   interval is).
2. **The GENQ interval differs from rStats.js's roots by up to 1e-3 relative** with control tol 1e-13. rStats.js's
   bounds checked by an independent Imhof integral (relTol 1e-13): P(Q_a ≤ q) at rStats.js's lower bound 0.0681936 is
   0.9750000000000298; at R's 0.0682112 it is 0.9749791840. R's cdf (or root search) is less accurate in the tails;
   its GENQM estimate (the median) agrees to 1e-12. NEW-metafor-1.
3. confint(type = "GENQ") of a REML fit (with or without weights): "Model must be fitted with method="GENQ" or
   method="GENQM" to use this option."
4. robust, weights(), baujat and regtest of a GENQ fit use the weights (regtest refits with them; baujat's leave-one-out
   fits too; robust's B = C X'A): rStats.js changed accordingly, to 1e-9 or better.
5. Edges: × 1e150 / 1e300 R's se.tau2 is NA (overflow), × 1e−150 / 1e−300 R's GENQM is 0 and PMM's se wrong;
   rStats.js fits at unit scale (as rma since 1.20.0). Weights × 1e±200: R's se.tau2 NA, the rest equal. ablat + 1e8:
   R "Model matrix not of full rank", rStats.js fits (the slope and tau2 of ablat). All weights 0: R "singular matrix
   'a' in solve". Ties (all yi equal): tau2 0. Variance 0 with GENQ: R fits with warnings; rStats.js's error (D0979).
6. **Two positive weights among zeros: R's GENQM is 0, rStats.js's 0.272** — with one df Q_a = λ chi2_1, λ =
   (a1 a2/(a1 + a2)) (v1 + v2 + 2 tau2), and the median equation has the closed form 0.272 (checked in the test).
7. **k = 200 (random data): R's GENQM 0 and its GENQ interval empty (ci.null) although GENQ is 0.049**; rStats.js's
   GENQM 0.04996 with P(Q_a ≤ q) = 0.5 to 1e-12. Speed: 3.7 s with the Jacobi eigenvalues of genqInterval; with the
   symmetric QR (`eigen`) 1.4 s (GENQM) and 2.2 s (the interval).

## Experiment 4 (probe): where R's GENQM fails (`feat135-metafor-est4`)

Two studies with Q_a between the median and the mean: R's GENQM 0.00973 = rStats.js's closed form (GENQ 0); adding a
third study with weight 0 or 1e−9: R's GENQM 0 (rStats.js 0.00973). The first 25, 50, 100, 150 of the 200 studies:
R's GENQM agrees to 1e-11 and its intervals to 6e-3; at 200 it fails. So R's distribution of Q_a fails with a zero (or
tiny) eigenvalue and with many studies. NEW-metafor-3 (two experiments; the cause inside R not pursued).

## Experiment 5: vcalc's time2 and rvars (`feat135-metafor-vcalc1`)

1. time2: the candidate "conditions (group, time) with means of variance 1/w (each row's own weights) and covariance
   phi^|t − t'| / sqrt(w w') within a group; the estimate the contrast of its two conditions" reproduces R's V to 5e-16
   in six designs (within-subjects 2-1, 3-1, 4-1; a chain 2-1, 3-2, 4-3; weights; between-subjects at one time; a
   mixed design; with obs and rho, whose factor multiplies). First try, no alternative needed.
2. R's errors: time2 without grp2 "Must specify 'grp2' when 'time2' is specified."; without time1 "Either specify only
   'time1', both 'time1' and 'time2', or neither."; without phi "Must specify 'phi' when 'time1' and/or 'time2' is
   specified." (rStats.js used "... when 'time1' is specified." for time1 alone: changed to R's text).
3. rvars: V_ab = r_ab sqrt(v_a v_b) from the a-th row's b-th variable (b ≤ a) **including the diagonal** (the berkey
   example has vi = 1 and the variances on the diagonal of v1i, v2i); the upper triangle ignored (99 there). Errors:
   "There are 4 variables specified via 'rvars', but no cluster with this many rows." (subgroups split the clusters),
   "There are 3 variables specified via 'rvars', but there are clusters with more rows.". Other arguments: "Arguments
   'obs,rho' ignored for when 'rvars' is specified.". A missing value used: NA in V and "There are missing values in
   'rvals' for cluster 1." (R's spelling), no check of positive definiteness then. 1.5 off the diagonal: the
   not-positive-definite warning, no range error.
4. Rows of a cluster not consecutive: R pairs the rows of different clusters (V[1,2] = 0.6 √(0.1 × 0.3) between
   studies 1 and 2). rStats.js: an error (Choice 22).
5. Edges in TS: weights near 1e200 gave NaN (products of weights out of range; also in the grp path of 1.27.0): the
   square roots taken apart. Variances 1e±300: V scales. 2000 estimates: 30 ms.

## Experiment 6: CR2 (`feat135-metafor-cr1`)

robust(clubSandwich = TRUE): "Please install the 'clubSandwich' package to make use of its methods.". As a partial
reference, sandwich::vcovCL(type = "HC2") of the weighted lm (weights 1/(vi + tau2)), which is Bell and McCaffrey's
adjustment of the whitened model.

1. Implemented from Pustejovsky and Tipton (2018): A_j = D_j' B_j^(+1/2) D_j with D_j'D_j = Phi_jj (upper Cholesky),
   B_j = D_j (I − H)_j Phi (I − H)_j' D_j' (so that A_j E[e_j e_j'] A_j = Phi_jj), vb = C Σ X_j'W_j A_j e_j e_j' A_j
   W_j X_j C; Satterthwaite's ν = (Σ g_j'Phi g_j)² / Σ (g_i'Phi g_j)²; HTZ η = q(q + 1) / Σ_ij [tr(K_ij)² + tr(K_ij²)]
   with K_ij the normalized g_i'Phi g_j (the total variance of a Wishart W_q(η, I/η) matched), F = (η − q + 1)/(η q) Q.
2. First run: the CR2 matrix 1e5 times too small: C applied twice (L_j already holds C). Fixed.
3. Then against vcovCL(cadjust = FALSE): a factor (n − 1)/n for clusters of one estimate (bangert), 0.11 and 0.19
   relative otherwise. A hypothesis that sandwich's clustered HC2 uses only the diagonal hat values (computed in TS)
   did not match either.

## Experiment 7 (probe): sandwich's HC2 variants (`feat135-metafor-cr2`)

1. vcovHC(type = "HC2") (no clusters) = vcovCL(type = "HC2") with its default cadjust = rStats.js's CR2 for clusters
   of one estimate (0.00211302059136832, 1e-15).
2. OLS with clusters: rStats.js 0.04808 against vcovCL 0.05620 (default) and 0.04683 (cadjust FALSE): still apart.
   Then found **rStats.js's error**: symmetricEigen returns the eigenvectors as columns (array of rows); the B^(+1/2)
   and Omega^(-1/2) were built from rows. Fixed: OLS clustered CR2 = vcovCL HC2 (default) to 1e-15; WLS with equal
   variances within clusters = vcovCL HC2 (default) to 1e-15; balanced intercept-only Satterthwaite df = J − 1 = 3
   exactly (Bell and McCaffrey's closed form; before the fix 3.009), the two-group balanced slope 2.
3. Unequal variances within clusters: rStats.js and the whitened HC2 differ (3 % in the example): Pustejovsky and
   Tipton's A_j (with D_j'D_j = Phi_jj and W_j in the meat) is not the whitened model's adjustment then. Which one
   clubSandwich computes was not checked (not in the image). Stopped here (two experiments).
4. Edges in TS: variances 1e±300 gave NaN (W and C out of range): Phi divided by a power of two s, W × s, C / s,
   e / √s inside the CR2 (A and the df do not change). 300 estimates in 60 clusters: 0.5 s.

## Experiment 8: rma.glmm's other measures (`feat135-metafor-glmm1`)

RR and RD with UM.FS and UM.RS fit (with "The use of this 'measure' is experimental - treat results with caution."),
with CM.EL and CM.AL "Cannot use this measure with model='CM.EL' or model='CM.AL'."; PLN and PR fit (experimental);
PAS, PFT, IRD, IRSD, IR: "Unknown 'measure' specified.". RD UM.RS with ML: "Cannot fit ML model".

## Experiment 9: their fits (`feat135-metafor-glmm2`)

The models as those of OR, PLO with the binomial log link (RR, PLN) and identity link (RD, PR): RR UM.FS ML 1.6e-4 in
beta (R's glmer warned "Model failed to converge with max|grad| = 0.00461"; with coding 1, where it did not warn, 4e-6),
UM.RS 5e-6, EE to the glm convergence (3e-7); PLN 1e-6; the heterogeneity tests 1e-13; yi, vi from escalc. RD and PR
with ML: rStats.js's glmer stops ("the minimisation of the deviance did not converge"); R's lme4 fits with "variance-
covariance matrix computed from finite-difference Hessian is not positive definite". Not resolved (remaining).
EE fits of PLN, PR with a proportion 0 or 1: rStats.js's glm "no valid set of coefficients" from the family's starting
means: a start from the least squares of the link of the shrunken proportions.

## Experiment 10: escalc's PLN, PR; edges of the glmm (`feat135-metafor-glmm3`)

1. escalc PLN: log(a / (a + b)), 1/a − 1/(a + b) with a = x + add, b = m + add when x = 0 or x = n (only0), PR: a/(a +
   b) with p(1 − p)/(a + b); to "none": PLN −Inf recoded with the warning, PR 0 with variance 0 kept. 1e-15.
2. PLN with a proportion 1 and PR with 0 or 1, EE: R "Cannot fit saturated model (set 'verbose=TRUE' to obtain further
   details)." with QE NA and the deviance NA: reproduced by that rule (single groups; for RR and RD not checked).
3. A table with no events: dropped as for OR (drop00) to 1e-7. t tests, coding 1, RD with a moderator: to 5e-5.
