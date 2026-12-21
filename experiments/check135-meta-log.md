# check135-meta: metafor and meta on random inputs with combinations of options (1.35.0)

The log of the meta-analysis area of 1.35.0 (briefs/check-1.35.ja.md; the design in experiments/check135-fuzz-log.md),
in time order, failed attempts included. All runs on `rstats-oracle-amd64:4.6.2` (x86_64 R 4.6.2, metafor 5.2.1,
meta 8.5.0) with `--network none`. Only the output of exported functions and the help pages (`tools::Rd_db`, printed
with `tools::Rd2txt`) were looked at; no source of R or of the packages.

## The experiment (experiments/fuzz135-meta.R, seed 135004)

- Data: estimates and sampling variances (variances alike, spread x100 or x1e5; no, small, medium or large
  heterogeneity, or under-dispersed estimates that put tau2 at 0; scale 1, 1e-3 or 1e3), 2 x 2 tables (common, rare
  with zero cells and double zeros, nearly all events, groups of 3 to 12 or 500 to 5000), events and person-times,
  means and standard deviations (a standard deviation of 0 now and then; scale 1, 1e-3, 1e3), correlations up to
  +-0.999, single proportions and rates. 2 to 40 studies.
- The iterations follow the differences database: rma's Fisher scoring keeps metafor's default in rStats.js, but EB and
  PM are solved to the root (D0666), so rma with EB or PM always gets `control = list(threshold = 1e-12, tol = 1e-12,
  maxiter = 1000)` (the other methods at random, 30%); confint's uniroot stops at eps^0.25 (D0668), so confint always
  gets `control = list(tol = 1e-12)`; meta's functions iterate to the maximum in rStats.js, equal to R's with
  `control = list(threshold = 1e-14)` (D0829), so every meta call gets `control = list(threshold = 1e-14, tol = 1e-14,
  maxiter = 1000)` (R's trimfill refits without it).
- metaprop and metarate get `method = "Inverse"` (rStats.js's metaprop is the inverse variance one; the GLMM is
  metapropGlmm); metabias gets 10 to 40 studies (meta's k.min is 10).

## 1. First run (2820 calls, 21 min under the x86_64 emulation)

- Seed 135004; escalc 320, rma 420, confint 160, predict 160, regtest 120, ranktest 60, rma.mh 160, rma.peto 80,
  metagen 220, metabin 220, metacont 120, metaprop 90, metamean 60, metainc 90, metacor 60, metarate 60, subgroups 80,
  metabias 150 (90 on metagen, 60 on metabin), trimfill 70, metainf 60, metacum 60.
- First comparison: 1150 cases differed. The first look:
  - Copying errors of the test (fixed in the test): trimfill's `left` (R: studies missing on the left, filled there) is
    rStats.js's `side: "right"` (the side trimmed), not "left"; R's trimfill of a meta object takes no `method.tau`
    (its `...` only catches deprecated arguments; probe 3), so rStats.js gets none either; R's tol of rma's control is
    uniroot's absolute one, rStats.js's a relative one, so only threshold and maxiter are passed on.
  - **The tight control failed in R**: 52 calls with "Fisher scoring algorithm did not converge", almost all at the
    scale 1e3 (an absolute threshold 1e-14 or 1e-12 on a tau2 near 1e5 is below its rounding). The thresholds were
    scaled with the data (1e-12 times the square of the scale, the same draws) and the experiment run again (2).
  - meta's tau2 intervals: within uniroot's absolute eps^0.25 (largest 1.211e-4; meta does not pass the control on to
    them): D0668, compared on the scale tau2 / 1.2207e-4 * 1e-6 (so 1.22e-4 absolute below 122, 1e-6 relative above).
  - metaprop, metamean, metarate: R's statistic and p-value NA in every case (null.effect = NA by default).

## 2. Second run (scaled control, 21 min)

- The R failures fell from 52 to 13 (10 metacont, the scale-free SMD and ROM given the scaled threshold; metacor,
  metabin, one subgroup case at the scale 1).
- The scale field added to the means' generator reached escalc's `...` ("Extra argument ('scale') disregarded."):
  escalc takes only the six columns now (a third run, 3).

## 3. Probe 1 (experiments/check135-meta-probe1.R, the data of the cases written in; 1 min)

- A (rma, intercept = FALSE): R's QE 0.996 where sum((yi - x b)^2 / vi) is 71.93 (= rStats.js's); the same at yi x
  1000. Not explained.
- B (R2 of EE/FE fits with moderators): R 37.98, 33.39, 11.19, 3.28; neither the share of QE explained nor R2 of the
  REML or DL fits. Not explained.
- C (SJ with moderators): R's tau2 equals the update from the crude start sum((yi - mean(yi))^2) / k to all digits
  (4 of 4), not from the residuals of the moderators' least squares fit (rStats.js) nor with k - p or k - 1.
- D (HSk with moderators): R's tau2 = max(0, (k / (k - p) QE - k) / sum(w)) to all digits (2 of 2; the third, without
  intercept and p = 1, agrees with both).
- E (metabias Thompson): R's statistic, estimate and se equal rma(TE, seTE^2, mods = seTE, method = <the fit's>):
  DL for DL fits (2 of 2), REML for the REML fit.
- F (PL intervals of PM, EB, SJ, HSk fits): R's bounds satisfy neither 2 (ll_REML(max) - ll(t)) = cutoff nor the ML
  version from its maximum; rStats.js's give 3.80 to 3.98 on REML (cutoff 3.84). Followed up in probe 2.
- G (predict, predtype "Riley", k - p - 1 = 0): R's critical value is qt(0.975, 1) = 12.706 (3 of 3), rStats.js NaN.

## 4. Probe 2 (experiments/check135-meta-probe2.R; 1 min)

- A: R's own Pearson residuals give 71.93 (rStats.js's QE), its fitted values are b x, its model matrix x: R's QE
  0.996 is not from its residuals. Two experiments without an explanation: left as unresolved (NEW-meta-1).
- B: R2 of the random-effects fits by DL, HE, HS, HSk, SJ, ML, REML, EB, PM: none is R's. Unresolved (NEW-meta-3).
- F: **R's PL bounds for a fit by another estimator are where 2 (ll_ML(tau2-hat) - ll_ML(tau2)) equals the cutoff**:
  the ML log-likelihood relative to its value at the fit's estimate (3.841459 at both bounds in 2 cases, at the upper
  in 2 whose lower bound is 0). rStats.js does otherwise (BUG-meta-11).

## 5. The triage of the second run (test/fuzz135-meta.test.ts)

- Each known difference is a condition on the case, mostly "the case agrees once these fields are R's (or rStats.js's
  value corrected)", so that a case with another difference stays unexpected. In the order found:
  - rma: knha (R's standard errors are rStats.js's times one factor below 1 in every coefficient: rStats.js truncates
    s2 at 1, which is metafor's "adhoc"); QM with test t / knha and m > 1 (R's is the Wald statistic over m, exactly);
    H2 of EE/FE fits (R's QE / (k - p), not truncated; I2 0 with k = p); R2 of EE/FE fits with moderators (open);
    SJ and HSk with moderators (probe 1); intercept = FALSE (open); R's error for k = p; EB/PM se.tau2 (D0667, the
    differences up to a factor 36, not the 1.9% of the entry's example); REML at the scale 1e-3 (D0806: both stop
    after one step, R at a small positive tau2, rStats.js at 0); R2 from tau2 at the rounding level (R 6e-14 and an
    R2 of 81%); one se.tau2 4.4e-6 relative (allowed, unexplained).
  - A REML log-likelihood check found **rStats.js's REML stuck at 0** (metacor, sm COR, r = 0.99 with n = 1000: R's
    tau2 0.0275 has log-likelihood 35.99, 0 has -860.0): the Fisher step from the HE start goes below 0, rStats.js
    clamps to 0, and at 0 the step is below the absolute threshold because one variance is 4e-7 (BUG-meta-9).
  - confint: R's empty Q-profile set is [0, 0] (rStats.js NaN); R's upper bound at the end of its search (100 at
    least; the help: "only able to determine that a bound is ... above a certain limit"); PL of other estimators (probe
    2).
  - predict: Riley with k - p - 1 = 0 (probe 1); knha as rma.
  - regtest: R's "Model matrix not of full rank" at the scale 1e-3; rStats.js's lm path singular at variances 1e-9;
    PM fits (D0666).
  - rma.mh / rma.peto: the warnings "Recoded to NAs" and "n studies with NAs omitted from model fitting." missing;
    degenerate QE (IRD with add 0: R Inf) and I2 (R NA).
  - meta: R's capped tau2 upper bound (also at 10 tau2 and other ends of at least 100); null.effect NA; Q.Cochrane's
    warning; RR studies with only events; MH with DL: R gives no tau2 interval; seTE Inf against NaN; PM's tau2.max
    (R's error); Thompson's test by the fit's estimator (probe 1); Begg's ties; Harbord with sm RR.
- **Speed**: the test takes 70 s. A few calls take seconds: metagen with method.tau.ci "BJ" (or "J") on variances
  spread over 1e4 (8.5 s, 7.0 s, 2.7 s, 1.3 s) and metainf of 40 such studies (10 s): BUG-meta-25.

## 6. Probe 3 (experiments/check135-meta-probe3.R; 1 min)

- regtest at the scale 1e-3: R errors; the same data times 1000 give z 0.2011709 (rStats.js 0.2011707 at the original
  scale, the REML stopping) and 1.6775538397970535 (rStats.js 1.6775538397971197). R's failure is its scale.
- metabin(sm = "RR", method = "Inverse") with two studies of only events: R keeps them, TE 0, seTE 0.0976 and 0.0494
  (incr 0.5), k = 3. (The guess sqrt(1/10.5 - 1/11 + 1/10.5 - 1/11) = 0.0930 is not R's seTE; not followed.)
- trimfill(m, method.tau = "SJ") on a REML metagen: tau2 0, the same as trimfill(m); trimfill of the SJ metagen gives
  2.9277e-5 (rStats.js's value for the case): R's trimfill of a meta object ignores method.tau.

## 7. Third run (escalc without the scale field; 25 min)

- 2820 calls; the outputs of the other functions are those of the second run. The escalc warnings went away. With the
  known differences above every case agrees or is listed (755 differing cases; 325 more agree only on the uniroot
  scale of meta's tau2 interval, D0668); `FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-meta.test.ts` passes
  (70 s).
