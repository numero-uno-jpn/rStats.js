# 1.35.0 boot_t_TOST: the outside reader's steps checked against R, and the implementation (bootTTOST)

Clean room with the reader and the implementer separated: the owner sent `experiments/feat135-boottost-chatgpt-request.md`
to an outside reader (ChatGPT), who read TOSTER 0.8.6's source and described the steps of `boot_t_TOST` in words and
formulas only; the answer is `experiments/feat135-boottost-chatgpt-answer.md` (one internal function name masked on
receipt). The implementer (Claude, this log) read no R or package code, no URL of the answer, only the answer, TOSTER's
help pages (experiments/feat135-diag2-help3.txt) and the output of public functions (the earlier experiments of
experiments/feat135-diag2-log.md 10-11 and feat135-diag3-log.md 18-21, and the oracle below). The answer was used as a
list of candidates: each step was taken only once R's output agreed with it. R 4.6.2 in `rstats-oracle-amd64:4.6.2`
(random fixture) with `--network none`. rStats.js's generator gives R's stream for the same seed, so the resamples of
R's calls were rebuilt outside R (temporary scripts in the job's directory, not kept).

## 2026-12-03

1. **The resampled statistic, on the 60 seeds of experiments/feat135-diag3-boot1.txt** (R = 19; two samples with eqb 1,
   0.3 and mu 0.5, paired, one sample with eqb c(2, 3); 297 calls, 3 p-values each). The resamples rebuilt as in
   diag2-log 10 (two and one sample: `matrix(sample(v, n R, TRUE), nrow = R)`; paired: per replicate) reproduce
   `boot$raw` of every call (the mu case: `boot$raw` is d* − mu). Candidates for the statistic counted against the
   printed p-values (thresholds: the t-test row's t0 = (d − mu)/se, the bounds' tL = (d − low)/se, tU = (d − high)/se):
   - **A, the answer's two-sample formula as written**: x̄c* = x̄* − x̄ + z̄ (z̄ the mean of both samples), the variance of
     the resample **about x̄c*** (not about its own mean x̄*), T* = (x̄c* − ȳc*)/sqrt(s*x²/nx + s*y²/ny): **180 of 180**
     two-sample calls on all three p-values (mu 0.5 included).
   - B, Efron and Tibshirani's studentized statistic (each resample's own variance): two-sided 178/180, lower 172/180,
     upper 174/180 (the diag3 finding: "almost").
   - C, the raw difference over the observed SE: 130/180, 118/180, 98/180.
   - Paired, **A in the answer's paired form** (M* = z̄* − z̄, the variance of the resampled differences **about M***):
     **59 of 59**; B: 59/59 two-sided, 40/59 and 37/59 for the bounds.
   - **One sample**: the answer writes the variance about the resample's own mean x̄* (form B); that matches only 24/58
     (two-sided) and 0-1/58 (bounds). **The paired form A (variance about M* = x̄* − x̄) matches 58 of 58.** The answer's
     one-sample paragraph is wrong (as flagged on receipt: it disagreed with its own paired paragraph); one sample is
     computed as the paired case on x.
   - The answer's inequalities and denominators: lower #(T* > tL)/R, upper #(T* < tU)/R, two-sided
     2 min(#(T* ≤ t0), #(T* > t0))/R, denominator R (not R + 1): all confirmed by the counts above. The bounds are not
     shifted by mu (confirmed: the mu case matched with tL = (d − low)/se); the centring ignores mu (confirmed).
   - What explained diag3's "thresholds 0.3-1% (two samples) and 6-7% (paired) beyond the printed t": the extra term of
     the variance about the shifted mean, n(x̄ − z̄)² (two samples) or n z̄² (paired, one sample), which inflates every
     resample's SE by the same amount; not a factor on the thresholds.
2. **The intervals and the rest, on the 21 blocks of experiments/feat135-diag2-toster4.txt** (seed 11; stud, basic,
   perc; R = 19 and 50; var.equal, MET, mu 0.1):
   - p-values with A: 21 of 21 blocks (MET: lower #(T* < tL), upper #(T* > tU); var.equal: A is unchanged, Welch's form
     in the resamples, while tL and tU use the pooled SE; not so: see 5).
   - `boot$raw` = d* − mu; Raw SE = sd(boot$raw); Raw estimate = d − mu: 21/21.
   - `boot$SMD`: the standardised difference of each resample as t_TOST's (rStats.js's tTOST on the resample) with
     `smd_ci = "z"`; paired from the resampled pairs (the differences alone do not give its SE): 21/21 with mu 0; with
     mu 0.1 it is the SMD of d* **+** mu (tTOST with −mu), TOSTER's t_TOST convention already documented (decision 20).
   - **stud** (the answer's 5-1 to 5-5): Q* = (θ* − θ)/se* with θ* = d* − mu and se* the resample's t-test SE (pooled
     with var.equal), limits θ − se q(1 − α) and θ − se q(α) with se the observed t-test SE, q interpolated on the
     normal scale between the order statistics floor((R + 1)p) and the next (Davison and Hinkley 1997, eq. 5.8, written
     from the book; the extreme order statistic where the index is 0 or R): raw 9/9 and SMD 9/9 stud blocks (the SMD's
     se* its "z" SE; the mu block's SMD with TOSTER's d* + mu). The level is 1 − 2α (confirmed at alpha 0.05; other alphas in the oracle).
   - **basic**: 2θ − q(1 − α), 2θ − q(α) with the same interpolation: 6/6 (raw and SMD).
   - **perc**: the answer says only that it is selectable. The normal-score interpolation does not match (0/6); R's
     quantile types 1-9 of the replicates at α and 1 − α (rStats.js's quantile): **type 7 only, 12 of 12** (raw and SMD).
   - Not in the answer and confirmed: the TOST table's t, SE and df are t_TOST's (the observed t tests).
3. **Decision on the statistic** (the rule of the project: R's errors are not imitated). TOSTER's statistic takes each
   resample's variance about a mean that is not the resample's: the shifted mean x̄* − x̄ + z̄ (two samples) or
   x̄* − x̄ (one sample, pairs). For one sample and pairs it is not invariant to the location: adding c to the data and
   to the bounds adds n(x̄ + c)²/(n − 1) to every resample's variance and changes the p-values (the oracle has x8,
   x8 + 10 and x8 − 5.5 with the same seed and moved bounds). The vignette (diag3-log 18) cites Efron and Tibshirani's
   algorithm 16.2, whose statistic is studentized by each (shifted) resample's own SD, i.e. B. rStats.js uses B (with
   the pooled SE where varEqual, the same form as the observed t); TOSTER's statistic is kept as an internal option of
   the core function only for the tests against R (it is not exported).
4. **oracle/boottost.R → test/fixtures/bootTTOST.json**: the designs and interval types (the diag2 data), varEqual,
   MET, mu (with the cases whose bounds are moved by mu: TOSTER's bound tests equal rStats.js's of the unmoved case),
   alpha 0.1, 0.01, 0.2, the forms of the bounds (one negative value, reversed, lowEqbound/highEqbound), eqboundType
   SMD, biasCorrection, glass1/glass2, rmCorrection, larger samples at R = 1999 and 499, the diag3 data, the location
   shifts, NaN, R = 3 and 2. Beside TOSTER's output the oracle recomputes the p-values from the same resamples drawn
   again in R by its own code: `own.toster` (statistic A, which must equal TOSTER's p-values) and `own.et` (statistic B
   with rStats.js's bounds, d − mu against [low, high]), so that rStats.js's p-values are checked against R as well.
5. **First run of the oracle** (53 cases, 0 errors in R; 14 minutes on the emulated x86_64 R, mostly the two cases
   at R = 1999), compared with rStats.js (test/bootTTOST.test.ts; the fixture of this run kept only in the job's
   temporary directory):
   - **var.equal**: at n 30 and 25 (R = 499) TOSTER's lower p-value is 0.98397 (491/499) where the answer's form
     (Welch's SE from the shifted-mean variances) gives 0.98798 (493/499) and the pooled SE of the same variances gives
     0.98397: TOSTER pools with var.equal (the answer is incomplete there; diag2's and this oracle's x8/y9 cases did
     not separate the two). The internal TOSTER statistic and the oracle's `own.toster` now pool with varEqual, as
     does rStats.js's studentized statistic (Choice 7 had chosen the pooled form for consistency; it is also TOSTER's).
     The oracle's `own.et` had used Welch's form with varEqual: corrected (two cases).
   - **glass, rm_correction**: ignored by TOSTER's boot_t_TOST (labels "Hedges's g(av)" and "Hedges's g(z)", SMD bounds
     those of g, the SMD replicates those without them). rStats.js applies them (Choice 11); not compared.
   - **MET note**: TOSTER prints it in both MET cases whose bounds include 0, where neither the bootstrap nor t_TOST's
     p-values satisfy tTOST's condition (MET p ≤ two-sided p): so it is shown whenever the bounds include 0. Changed.
   - **boot's warning**: R warns also at R = 19 and α 0.05, where (R + 1)α = 1 and (R + 1)(1 − α) = 19 pick the first
     and last order statistics exactly; at R = 50 (interpolation inside) it does not. Changed to warn in both cases.
   - **NA**: TOSTER drops it (its t tests and the resamples of the 8 remaining values: TOSTER's statistic in rStats.js
     reproduces its p-values); the oracle's own counts did not drop it (fixed for the second run).
   - **R = 3 and 2** run in TOSTER with these data (diag3's failures at R = 1 and 3 were with x5/y6).
   - Everything else agreed: TOSTER's statistic (internal) reproduces all of TOSTER's p-values with mu 0 and the
     two-sided ones with mu; the replicates (1e-13 of the data's scale), the raw and SMD estimates, bootstrap SEs and
     intervals of the three types (1e-11), the t, SE and df, the bounds, the method, the labels and the notes.
6. **Edge cases** (test/bootTTOSTEdge.test.ts): exact scale invariance at 2^±498 and 2^±996 (≈ 1e±150, 1e±300) in the
   three designs. A decimal factor (1e150) is not exact: the paired differences 0.1 (three of them) round apart, a
   resample of them has an SE of about 1e-17 instead of 0, and its huge (not infinite, so kept) pivot moves the
   studentized interval: the bootstrap-t's known fragility with near-constant resamples, the same in R. Shift
   invariance (two samples by a common shift; one sample and pairs with the bounds), the stream position after the call
   (R's 288th and 97th uniform after set.seed(3), diag2 toster3), 0/0 replicates (two samples [1, 1, 3] and [0, 0, 2]),
   R = 2, NaN, the options' checks, and the speed: 4000 + 4000 observations at R = 1999 (16 million draws) in about 1.4
   s, nearly all of it the index draws (one pass of the draws with Welford's updates of each replicate's mean and sum
   of squares; a first version drew the stream twice).
7. **Second run of the oracle** (after the fixes of 5: `own.toster` and `own.et` pooled with varEqual, NA dropped in the
   oracle's own counts; a run in between was stopped by me when the varEqual finding came up, before it wrote anything):
   53 cases, 0 errors. All of test/bootTTOST.test.ts passes: rStats.js's p-values equal `own.et` in all 53 cases
   (exactly: multiples of 1/R), TOSTER's statistic (internal) and `own.toster` equal TOSTER's p-values (with mu only the
   two-sided one), and the rest as in 5.
