# Reliability

English | [日本語](ja/reliability.md)

How far the results of rStats.js can be trusted, in numbers. The numbers between the marked comments are written by
`node scripts/reliability.mjs` from the files that hold them, at each release; the text around them is not.
How a single comparison with R passes is in [accuracy](accuracy.md); where rStats.js and R differ on purpose, and why,
is in [differences from R](differences-from-r.md).

## In short

<!-- reliability:summary -->
| | |
|---|---|
| Compared with | R 4.6.2 (x86_64), CRAN packages from a dated snapshot (oracle/Dockerfile*) |
| Functions compared with R | 848 (0 not on the covering arrays) |
| Cases of the covering arrays (compared with R) | 153,332 (126 experiments) |
| Tests | 12,302 |
| Line coverage of src/ | 98.1 % (105,579 lines) |
<!-- /reliability:summary -->

The tests and the line coverage are those of the last run of the whole suite with coverage (the number of tests grows
between runs).

## How the results are checked

- **Against R.** Every exported function is compared with R on the inputs of its tests, and from 1.35.1 also on
  covering arrays: every pair of options with every pair of their values, and the triples of options that the source
  reads together, on random and real data, with missing values, ties, extreme scales and the other edges
  (`briefs/check-1.35.1/`). Where R itself is wrong, the reference is a high-precision computation (Rmpfr, gmp) and the
  difference is recorded.
- **Without R.** An invariance audit (shifting, scaling and reordering the data must change the results as the
  mathematics says) and a contract audit of every public function: inputs are not changed in place, the same call gives
  the same result, a missing row, a zero weight, a short or empty input and `null` against `NaN` behave as documented,
  errors are the library's and not the JavaScript engine's, and no call runs away.
- **Independent reviews.** From 1.44.1, reviewers without the history of the code read one area at a time (the
  model-fitting core, the readers of data files, emmeans, survival analysis, and the changes of each release) and must
  show every finding with a script that calls the library.
- **On two platforms.** The tests run on macOS (arm64) and Linux (x86_64), where the last digits of the math library
  differ.

## Line coverage of the tests, by area

<!-- reliability:coverage -->
| Area | Lines | Covered | Functions never called |
|---|---:|---:|---:|
| causal | 1,148 | 98.7 % | 2 / 84 |
| descriptive | 3,202 | 99.4 % | 2 / 231 |
| distributions | 11,741 | 96.6 % | 16 / 954 |
| emmeans | 2,775 | 98.3 % | 19 / 240 |
| format | 1,849 | 98.9 % | 0 / 86 |
| internal | 1,530 | 98.5 % | 0 / 97 |
| io | 5,842 | 94.6 % | 7 / 340 |
| linalg | 3,493 | 98.3 % | 2 / 193 |
| locales | 3,684 | 100.0 % | 0 / 6 |
| mixed | 4,414 | 95.9 % | 7 / 265 |
| multivariate | 3,646 | 97.8 % | 0 / 161 |
| numerics | 3,470 | 99.2 % | 0 / 169 |
| plot | 1,526 | 99.0 % | 1 / 69 |
| regression | 16,265 | 97.9 % | 10 / 1034 |
| smoothing | 1,890 | 99.9 % | 0 / 108 |
| special | 4,905 | 97.0 % | 5 / 225 |
| tests | 30,126 | 99.1 % | 9 / 1871 |
| timeseries | 4,073 | 99.5 % | 1 / 342 |
| **total** | 105,579 | 98.1 % | 81 / 6475 |
<!-- /reliability:coverage -->

## NIST Statistical Reference Datasets

The [StRD](https://www.itl.nist.gov/div898/strd/) are datasets with certified results to 15 digits, made to test
statistical software. The table gives the smallest log relative error (LRE: about the number of correct digits, at most
the digits NIST certifies) over each dataset's certified values: means, standard deviations and lag-1
autocorrelations (univariate), sums of squares, mean squares, F and R² (ANOVA), coefficients and their standard errors
(linear and nonlinear regression). The nonlinear problems are run from NIST's first and second starting values. "0"
means no correct digit: for a nonlinear problem, the fit did not converge from that start; for Filip, the polynomial
of degree 10 loses a column to the rank check of the least-squares fit, in rStats.js as in R.

R's column is R 4.6.2 **with its default settings** (`nls`'s relative-offset tolerance 1e-5), the way most users run
it; R gets more digits on the nonlinear problems with a tighter tolerance. rStats.js iterates its fits to the
optimum, so it is not limited by such a tolerance.

<!-- reliability:nist -->
| Group | Dataset | rStats.js | R |
|---|---|---:|---:|
| univariate | PiDigits | 14.8 | 13.0 |
| univariate | Lottery | 14.9 | 15.0 |
| univariate | Lew | 14.8 | 15.0 |
| univariate | Mavro | 13.1 | 13.1 |
| univariate | Michelso | 13.4 | 13.4 |
| univariate | NumAcc1 | 15.0 | 15.0 |
| univariate | NumAcc2 | 15.0 | 14.4 |
| univariate | NumAcc3 | 9.5 | 9.5 |
| univariate | NumAcc4 | 8.3 | 8.3 |
| ANOVA | SiRstv | 13.1 | 12.7 |
| ANOVA | SmLs01 | 15.0 | 15.0 |
| ANOVA | SmLs02 | 15.0 | 14.8 |
| ANOVA | SmLs03 | 15.0 | 13.4 |
| ANOVA | AtmWtAg | 10.2 | 9.6 |
| ANOVA | SmLs04 | 10.1 | 9.6 |
| ANOVA | SmLs05 | 9.9 | 9.6 |
| ANOVA | SmLs06 | 9.9 | 9.6 |
| ANOVA | SmLs07 | 4.0 | 3.6 |
| ANOVA | SmLs08 | 3.9 | 3.5 |
| ANOVA | SmLs09 | 3.9 | 1.8 |
| linear regression | Norris | 13.9 | 12.6 |
| linear regression | Pontius | 13.5 | 11.9 |
| linear regression | NoInt1 | 14.7 | 14.4 |
| linear regression | NoInt2 | 14.9 | 15.0 |
| linear regression | Filip | 0.0 | 0.0 |
| linear regression | Longley | 14.5 | 12.8 |
| linear regression | Wampler1 | 15.0 | 9.1 |
| linear regression | Wampler2 | 13.2 | 12.9 |
| linear regression | Wampler3 | 13.5 | 9.5 |
| linear regression | Wampler4 | 13.5 | 7.9 |
| linear regression | Wampler5 | 13.5 | 5.9 |
| nonlinear regression | Misra1a start1 | 10.5 | 6.7 |
| nonlinear regression | Misra1a start2 | 10.5 | 7.4 |
| nonlinear regression | Chwirut2 start1 | 8.9 | 4.9 |
| nonlinear regression | Chwirut2 start2 | 8.6 | 5.9 |
| nonlinear regression | Chwirut1 start1 | 8.6 | 5.9 |
| nonlinear regression | Chwirut1 start2 | 10.0 | 5.9 |
| nonlinear regression | Lanczos3 start1 | 8.6 | 5.1 |
| nonlinear regression | Lanczos3 start2 | 8.7 | 0.0 |
| nonlinear regression | Gauss1 start1 | 10.6 | 6.8 |
| nonlinear regression | Gauss1 start2 | 10.6 | 6.6 |
| nonlinear regression | Gauss2 start1 | 9.9 | 6.2 |
| nonlinear regression | Gauss2 start2 | 9.9 | 6.3 |
| nonlinear regression | DanWood start1 | 11.0 | 7.4 |
| nonlinear regression | DanWood start2 | 10.7 | 6.6 |
| nonlinear regression | Misra1b start1 | 9.9 | 6.2 |
| nonlinear regression | Misra1b start2 | 9.0 | 6.2 |
| nonlinear regression | Kirby2 start1 | 10.1 | 6.3 |
| nonlinear regression | Kirby2 start2 | 9.0 | 5.8 |
| nonlinear regression | Hahn1 start1 | 10.2 | 6.1 |
| nonlinear regression | Hahn1 start2 | 9.8 | 5.2 |
| nonlinear regression | Nelson start1 | 8.8 | 0.0 |
| nonlinear regression | Nelson start2 | 8.9 | 5.3 |
| nonlinear regression | MGH17 start1 | 0.0 | 0.0 |
| nonlinear regression | MGH17 start2 | 9.9 | 5.2 |
| nonlinear regression | Lanczos1 start1 | 2.9 | 0.0 |
| nonlinear regression | Lanczos1 start2 | 2.8 | 0.0 |
| nonlinear regression | Lanczos2 start1 | 9.0 | 0.0 |
| nonlinear regression | Lanczos2 start2 | 8.5 | 0.0 |
| nonlinear regression | Gauss3 start1 | 10.3 | 5.9 |
| nonlinear regression | Gauss3 start2 | 10.5 | 5.9 |
| nonlinear regression | Misra1c start1 | 10.5 | 6.7 |
| nonlinear regression | Misra1c start2 | 10.6 | 6.7 |
| nonlinear regression | Misra1d start1 | 10.8 | 6.6 |
| nonlinear regression | Misra1d start2 | 10.9 | 7.6 |
| nonlinear regression | Roszman1 start1 | 10.2 | 5.5 |
| nonlinear regression | Roszman1 start2 | 8.7 | 5.4 |
| nonlinear regression | ENSO start1 | 8.7 | 4.1 |
| nonlinear regression | ENSO start2 | 8.6 | 4.0 |
| nonlinear regression | MGH09 start1 | 0.0 | 0.0 |
| nonlinear regression | MGH09 start2 | 8.7 | 4.9 |
| nonlinear regression | Thurber start1 | 8.4 | 4.8 |
| nonlinear regression | Thurber start2 | 8.3 | 4.9 |
| nonlinear regression | BoxBOD start1 | 0.0 | 0.0 |
| nonlinear regression | BoxBOD start2 | 9.1 | 5.7 |
| nonlinear regression | Rat42 start1 | 9.2 | 0.0 |
| nonlinear regression | Rat42 start2 | 9.2 | 6.8 |
| nonlinear regression | MGH10 start1 | 0.0 | 0.0 |
| nonlinear regression | MGH10 start2 | 8.6 | 5.5 |
| nonlinear regression | Eckerle4 start1 | 0.0 | 0.0 |
| nonlinear regression | Eckerle4 start2 | 10.4 | 7.0 |
| nonlinear regression | Rat43 start1 | 0.0 | 0.0 |
| nonlinear regression | Rat43 start2 | 9.0 | 5.7 |
| nonlinear regression | Bennett5 start1 | 6.8 | 4.3 |
| nonlinear regression | Bennett5 start2 | 6.4 | 5.1 |
<!-- /reliability:nist -->

## Differences from R

Every known difference from R is an entry of the [differences database](differences-from-r.md), with the reason and,
where R is at fault, the report sent to R's maintainers.

<!-- reliability:differences -->
| Classification | Entries |
|---|---:|
| design choice | 659 |
| R fails | 411 |
| R inaccurate | 239 |
| R bug | 144 |
| matched to R | 67 |
| note | 37 |
| unsupported | 35 |
| **total** | 1592 |
<!-- /reliability:differences -->

## Bugs found in released versions

From 1.44.1 on, every bug found in a released version is listed here, also the ones found by the project itself:
what was wrong, how serious it was (high: a wrong number returned without warning; medium: a wrong error or a missing
warning; low: the rest), the version that fixed it and how it was found. "Since" is the first version with the bug
when known.

<!-- reliability:bugs -->
| Id | What | Severity | Since | Fixed in | Found by |
|---|---|---|---|---|---|
| CO1 | cumulRmaMh with a missing key in order gave a wrong cumulative analysis without an error: null was read as 0, and NaN left the studies in a wrong order. The study is now left out of the steps, as metafor's cumul(), and dataUsage records it | medium | 1.48.0 | 1.49.0 | machine check |
| DU3 | qccGroups counted an observation whose sample id was NaN in a group of its own ("NaN"), while a null id left it out: the two ways of writing a missing id gave different groups (the contract audit's null-vs-nan, 10 cases). R's qcc.groups leaves out an NA id and makes only R's NaN a group; a NaN id is now missing, as null (D1494) | low | 1.44.1 | 1.46.0 | contract audit |
| DU2 | coxph with id and right-censored data (no start) gave the model-based variance when an id had more than one event, and robust: true clustered by row, not by id; survival's coxph makes the variance robust and clusters it by id with or without start (rStats.js did so only with start). Found by the R probes of the formula form's new id (experiments/levels146/09-fixes/02-03); the rule now holds with or without start | medium | ? | 1.46.0 | tests |
| DU1 | metamean left out a study with a missing (NaN) mean without a word (its TE NaN, dropped from the pooling and from k), where 1.43.0 made a missing study value an error in the other meta functions (D1425, as rma, D1335); a missing sd or n was already an error. A missing or infinite mean is now the error "metamean: means must be finite", as metacont's | low | 1.43.0 | 1.46.0 | independent review |
| EM1 | emmeans (and the reference grid) of an lm or glm fit whose numeric column the formula's levels option had made a factor took the column as a covariate, reduced it to its mean and stopped on "factor dose has new level 5.33333333333333"; R's emmeans of the same fit (the column a factor with those levels) gives the levels in their order. The grid now reads the fit's factors and keeps the order of levels | medium | 1.23.0 | 1.46.0 | tests |
| PF1 | format and print showed the missing cells of analysis-of-variance and model-comparison tables as NaN or NA (lmerAnova and glmerAnova of several fits, nlsAnova, polrAnova, drop1, add1, step, glmNbAnova, multinomAnova, clmAnova, anovaLoess, coxmeAnova, loglmAnova), where R's print.anova leaves them empty, as rStats.js already did for anova of lm and glm; they are now empty | low | 1.39.0 | 1.45.1 | machine check |
| OR6 | loglm on a data frame sorted the levels of a column of numbers as text (1, 10, 2), where R's factor orders them as numbers (1, 2, 10): the fitted values, the table and the parameters were in another order than R's (the deviance and the tests were the same) | low | 1.17.0 | 1.45.1 | independent review |
| OR5 | lda sorted the classes of a numeric grouping as text (1, 10, 2), in the matrix and the formula forms, where R's lda orders them as numbers (1, 2, 10): lev, prior, the class means and the columns of the posteriors were in another order than R's (the fit itself was the same) | low | 1.9.0 | 1.45.1 | independent review |
| OR4 | contrast ignored ref with trt.vs.ctrl1 and trt.vs.ctrlk (silently the first or the last level as the control), where emmeans uses the given ref; it now does, also with exclude and include | medium | 1.23.0 | 1.45.1 | machine check |
| OR3 | glmnet and cvGlmnet with the multinomial family sorted the classes of a numeric y as text (1, 10, 2), where glmnet orders them as numbers (1, 2, 10): the classes and the rows of the intercepts and the degrees of freedom were in another order than R's | low | 1.8.0 | 1.45.1 | machine check |
| OR2 | naiveBayes sorted numeric classes as text (1, 10, 2), where e1071 orders them as numbers (1, 2, 10): the levels, the prior counts, the tables and the columns of the raw predictions were in another order than R's (the values of each class right) | low | 1.38.0 | 1.45.1 | machine check |
| OR1 | lda with groupLevels that left out an observed class kept those rows: out of the class means but counted in n, so the within-class covariance and the discriminants were wrong (silently); such a row is now missing, dropped as R's lda with factor(g, levels =) in a formula drops it (an error with naAction "fail"; D1484) | medium | 1.9.0 | 1.45.1 | machine check |
| EV7 | survreg's array form read the event with Number(): a string "dead" was silently missing, and the 1/2 coding was chosen whenever a 2 was present (R: when the largest value is 2); right and left censoring now read Surv()'s codings, other values an error (the interval codes 0-3 are unchanged) | low | 1.4.0 | 1.45.1 | machine check |
| EV6 | Surv() in the formulas (survfit, coxph, survreg, coxme) chose the 1/2 coding only when every value was 1 or 2, where R's Surv() chooses it when the largest value is 2: with a status of 0, 1 and 2 rStats.js kept 0/1 and made the 2s missing, R reads 1/2 and makes the 0s missing (other estimates, with the same warning); found by the R comparisons of 1.45.1 (experiments/levels/02-surv-rule.txt) | medium | 1.22.0 | 1.45.1 | machine check |
| EV5 | rmst2's default tau counted a raw 1 as an event also in a 1/2-coded arm, where 1 is a censoring (as survRM2): when both arms end with a censoring the default tau was the larger largest time, beyond the other arm's follow-up; it now reads the arm's coding (D1482). The arm's 1/2 coding is now chosen as Surv() chooses it (the largest value 2, not any 2) | medium | 1.4.0 | 1.45.1 | machine check |
| EV4 | trimWeights took any treat value other than 1 and true as a control (2 or a missing value too), which changed its warning for weights equal within the groups; treat is now 0/1 or booleans, other values an error as weightit's tr | low | 1.35.1 | 1.45.1 | machine check |
| EV3 | btm read an outcome column of strings with Number(): "1" and "0" were taken as numbers and any other text silently made the contest missing; an outcome must now be numbers or booleans (TypeError naming the values; R's BTm stops too) | medium | 1.18.0 | 1.45.1 | machine check |
| EV2 | survSplit made a status of strings silently missing ("1" read as 1, "dead" as NaN) and copied numbers no coding defines (a 3; with 0, 1 and 2 it kept 0/1 and copied the 2s): a status of strings is now Surv()'s TypeError, and the status is read as R's Surv() (the 1/2 coding when the largest value is 2; other values NaN with R's warning) | medium | 1.26.0 | 1.45.1 | machine check |
| EV1 | coxph's array form with start (counting-process data) took a 1/2-coded status as 0/1: the 2s (events) were dropped with a warning and the 1s (censorings) counted as events (wrong coefficients, silently but for the warning); it now reads Surv()'s codings 0/1, 1/2 and logical, as the right-censored form and R | high | 1.4.0 | 1.45.1 | machine check |
| LB18 | ppr rounded a fractional optlevel (0.5 to 1, 2.5 to 3) where R truncates it (0.5 is 0), so 0.5 and 1.5 fitted another backfitting level than R; it is now truncated | low | 1.33.0 | 1.45.0 | machine check |
| LB17 | monthdays, bizdays and easter took a fractional startYear, startPeriod or n: a year 2000.5 was a leap year for February and a period 1.5 a month of its own (wrong day counts, silently); they must now be integers | medium | 1.20.0 | 1.45.0 | machine check |
| LB16 | ocsbTest took a negative maxlag (-1 gave a statistic of its own, -0.301 where maxlag 0 gives -2.099) and failed on a fractional one with "0 (non-NA) cases"; it is now the error "'maxlag' must be a non-negative integer", as forecast's | medium | 1.20.0 | 1.45.0 | machine check |
| LB15 | powerRocTest took an unknown focus silently for one curve and for binormal parameters (two curves refused it); it is now an error in every form (pROC ignores it there; D1477) | low | 1.28.0 | 1.45.0 | machine check |
| LB14 | funnelPlotData took an unknown reference silently (the common effect, or an rma fit's estimate); it is now an error naming the choices | low | 1.21.0 | 1.45.0 | machine check |
| LB13 | lmDiagnosticsData took a negative idN or one above the number of points; idN is now truncated and must be from 0 to n, as plot.lm's id.n ("'id.n' must be in {1,..,n}") | low | 1.21.0 | 1.45.0 | machine check |
| LB12 | the formula models (lm, glm, multinom, polr, ...) took contrasts that were not an object and read the characters of a string as variable names; it is now a TypeError (R's lm and multinom ignore it with a warning, polr fails; D1477) | low | 0.12.0 | 1.45.0 | machine check |
| LB11 | mleProfile with alpha in (1, 2) and no zmax returned the estimate alone; it is now an error, as R's profile ("missing value where TRUE/FALSE needed"); alpha 1 still gives the estimate alone, as R | low | 1.35.1 | 1.45.0 | machine check |
| LB10 | loglin and loglm took a negative start and fitted it, with a negative deviance (-12.07); it is now the error "'start' must be non-negative" (R: "incorrect specification of 'table' or 'start'"; a zero start is still accepted, as R) | medium | 1.17.0 | 1.45.0 | machine check |
| LB9 | rmaMv took an unknown Rscale silently when R was not given; it is now checked always, as metafor's ("'arg' should be one of ...") | low | 1.35.0 | 1.45.0 | machine check |
| LB8 | confintRma, predictRma, regtest, predictRmaMv, confintRmaMv and rmaGlmm took a level below 0 (an interval with its ends swapped) or above 100 (NaN); it is now the error "level must be between 0 and 100", as metafor's | medium | 1.35.1 | 1.45.0 | machine check |
| LB7 | the epiR sample sizes and powers (epiSsequb, epiSssupb, ...) took alpha 0 or 1, against D1314 (epiSssupb's power was 2 at alpha 1, as epiR's); alpha must now be strictly between 0 and 1 | medium | 1.5.0 | 1.45.0 | machine check |
| LB6 | epiSsninfb, epiSsninfc, epiSssupb and epiSssupc took an unknown type silently (epiR has no type there: "unused argument"); type is now checked in every design, as sidedTest | low | 1.5.0 | 1.45.0 | machine check |
| LB5 | contrast with method trt.vs.ctrl or dunnett and a fractional ref (1.5) returned contrasts against an undefined level ("a - undefined" with wrong estimates); it is now the error "invalid 'ref'", as emmeans' "'ref' levels are out of range" | medium | 1.23.0 | 1.45.0 | machine check |
| LB4 | diffinv with a fractional lag or differences (1.5, 2.5) failed with the engine's "Invalid array length"; they are now truncated, as R, with R's values | low | 1.20.0 | 1.45.0 | machine check |
| LB3 | smoothSpline with a fractional nknots (4.5) failed with the engine's "Invalid array length"; it is now the error "'nknots' must be an integer" (R fits nonsense with the warning "should never happen!"; D1476) | low | 1.30.0 | 1.45.0 | machine check |
| LB2 | tabulate with nbins (or a largest bin) near 2^31 killed the whole process (heap out of memory); a table of more than 2^27 bins is now a RangeError before it is allocated (R: "cannot allocate vector of size 8.0 Gb"; D1475) | high | 0.6.1 | 1.45.0 | machine check |
| LB1 | pretty with an n near 2^31 (inside its documented range) killed the whole process (V8's "invalid table size"); a result of more than 2^27 values is now a RangeError before it is allocated (R stops on its memory: "cannot allocate vector of size 13.9 Gb"; D1475) | high | 0.6.1 | 1.45.0 | machine check |
| SI1 | sampleInt without weights and without replacement allocated its output before the check of n < 2^31, so a size of 2^32 or more failed with the engine's "Invalid array length" instead of rStats.js's message; the error is now the documented one (no draws, no other change) | low | 0.8.0 | 1.45.0 | user |
| OB1 | varRoc's Obuchowski variance and powerRocTest's Obuchowski variances added the A-B covariance term that Obuchowski and McClish's equation 4 leaves out on purpose (for conservative sample sizes), so they differed from the paper and pROC (powers too high, sample sizes too small for a full AUC); now equation 4, as R | medium | 1.28.0 | 1.44.7 | user |
| PA3 | kmeans with centers NaN (R's NA) stopped with the message of an inner function's option (sampleInt's size); now an error naming centers | low | ? | 1.44.6 | machine check |
| PA2 | powerFree1wayTest with n NaN (R's NA) or not a positive whole number failed with an invalid array length; now an error (R stops for NA and takes 10.5, D1474) | low | ? | 1.44.6 | machine check |
| PA1 | kpssStatistic with a NaN (R's NA), negative or fractional lag below 1 gave the statistic of lag 0, and ma with an order NaN, below 1 or not whole failed with an invalid array length (forecast's ma stops); now an error | medium | ? | 1.44.6 | machine check |
| NA1 | Options given as NaN (a missing number, R's NA) became their defaults in 65 pairs of a function and an option (naiveBayesPredict's eps and threshold, the meta-analyses' levels, boxTest's fitdf, ppoints' a, ksmooth's bandwidth, qmvt's maxpts, the control charts' centres and standard deviations, and others; found by the contract audit's property option-nan) and failed inside in 3 (kmeans' nstart, specPgram's pad, ar's orderMax); now an error in checkOptions, as null since 1.44.3, unless a distribution's parameter, a NaN of its own meaning or the function's own check | medium | ? | 1.44.5 | contract audit |
| GD2 | cpgram followed R in dropping the last ordinate when their number is even, which drops a Fourier frequency for n = 3 (mod 4) and keeps the Nyquist for n = 0 (mod 4); now only the Nyquist is left out for an even n (the user's decision, D1472) | medium | 1.32.0 | 1.44.4 | independent review |
| GD1 | supsmu with weights did not scale x as the unweighted fit, so unit weights changed the fit at x near 1e300 (1 2 3 4 against 2.5) | low | 1.30.0 | 1.44.4 | independent review |
| PN1 | A null positional argument became the default (cohenES("r", null), glmResiduals(fit, null): optionalArgs; seq(null, 5) was 1:5) or gave a wrong answer (predictAr and predictArima with a null horizon: no predictions; solve(a, null): a TypeError); now an error | medium | ? | 1.44.4 | contract audit |
| HL5 | tukeySmooth kind "3" on three values left the ends, not Tukey's end-point rule (R's answer does not shift with the data; the user's decision: Tukey's rule, D1219) | low | 1.30.0 | 1.44.4 | independent review |
| HL4 | naiveBayesPredict without a fitted predictor in newdata predicted from the others without R's warning | low | 1.38.0 | 1.44.4 | independent review |
| HL3 | nlminb with an objective NaN during the run gave no warning and reported X-convergence (convergence 0) where the line search had failed; now R's warning "NA/NaN function evaluation" and false convergence (8) | medium | 1.31.0 | 1.44.4 | independent review |
| HL2 | caSummary with nd below the rank divided qlt and cor by the kept axes only, so every active point had 1000 (R's summary of the full fit: 832 and so on; R stops for an explicit nd) | medium | 1.11.0 | 1.44.4 | independent review |
| HL1 | constrOptim's value was not f at par and its barrierValue was measured with the slacks of the end, not of the last inner run (R: value = f(par)); one outer iteration gave 0.85102 for 0.85010 | medium | 1.31.0 | 1.44.4 | independent review |
| GL12 | Options given as null became their defaults in about 580 pairs of a function and an option (found by the contract audit's property option-null); now an error in checkOptions unless the type allows null, the function deals with null itself, or it is a distribution's parameter (NaN) | medium | 0.5.0 | 1.44.3 | independent review |
| GL11 | `naiveBayes` ignored `naAction` on the (x, y) form (honoured for the formula only), and `caCoord` read past the retained dimensions for a dim beyond nd (R: subscript out of bounds); `distSummary("nbinom")` silently used mu when prob was given too (found by GLM-5.3 Flash, checked by Claude) | medium | 1.20.0 | 1.44.3 | independent review |
| GL10 | `dhyper` in its binomial limit gave an x outside the support (x > m) a small positive density (1e-89) where it is 0 (found by GLM-5.3 Flash, checked by Claude) | high | 0.5.0 | 1.44.3 | independent review |
| GL9 | Element-wise operations of a matrix with a zero-length vector returned a matrix of NaN (R: a zero-length result), and `outer` accepted names such as "constructor" as its function (found by GLM-5.3 Flash, checked by Claude) | low | 0.5.0 | 1.44.3 | independent review |
| GL8 | `sample` with a null or NaN `replace` sampled without replacement, and `mvrnorm` with a null tol used the default; now errors as R's NA (found by GLM-5.3 Flash, checked by Claude) | medium | 0.5.0 | 1.44.3 | independent review |
| GL7 | A null `log`, `lowerTail` or `logP` in the Wilcoxon, uniform and Weibull distribution functions was taken as false (the plain density or the lower tail); now an error as R's NA (found by GLM-5.3 Flash, checked by Claude) | high | 0.5.0 | 1.44.3 | independent review |
| GL6 | Null options taken as defaults: `uniroot`'s fLower/fUpper, `approx`'s yleft/yright (now NA outside the data), the method of `grad`, `jacobian`, `hessian` and `ode`, `optim`'s control (fnscale, maxit, abstol); `spline` and `splinefun` did not take an abbreviated method as R's match.arg (found by GLM-5.3 Flash, checked by Claude) | medium | 0.5.0 | 1.44.3 | independent review |
| GL5 | `qqPlotData`'s axis labels were "Theoretical quantiles" and "Sample quantiles"; R's qqnorm uses "Theoretical Quantiles" and "Sample Quantiles" (found by GLM-5.3 Flash, checked by Claude) | low | 1.21.0 | 1.44.3 | independent review |
| GL4 | Unknown choices fitted silently: `arima`'s method ("css"), `croston`'s type, `dmTest`'s alternative, `ndiffs`' test, `ets`' ic; `arima` accepted xreg columns of another length than the series (found by GLM-5.3 Flash, checked by Claude) | medium | 1.5.0 | 1.44.3 | independent review |
| GL3 | `loess` with a formula kept the rows with a missing weight (NaN s), accepted unknown `surface` and `statistics` values, and fitted a span too small for any point where R stops with "span is too small" (found by GLM-5.3 Flash, checked by Claude) | high | 0.10.0 | 1.44.3 | independent review |
| GL2 | `dist` coerced "" to 0 (R: NA) and warned "NAs introduced by coercion" for numeric strings too; `lda` with CV and a class of one observation threw an error where R gives that observation an NA class (found by GLM-5.3 Flash, checked by Claude) | medium | 0.10.0 | 1.44.3 | independent review |
| GL1 | Unknown or null choices taken as defaults: `hist`'s breaks rule, `rank`'s tiesMethod (abbreviations now as R's match.arg) and naLast (null is na.last = NA, which removes the missing values), `table`'s useNA, `tabulate`'s nbins, `mad`'s center and constant; `cut` with a one-element breaks now takes it as the number of intervals (found by GLM-5.3 Flash, checked by Claude) | medium | 0.5.0 | 1.44.3 | independent review |
| TS24 | Options given as null in the agreement, ICC, Bland-Altman, method comparison, equivalence and polychoric functions (`exact`, `r0`, `confLevel`, `errorRatio`, `nsamples`, `alpha`, `mu`, `ML`, `stdErr` and others) became their defaults; now errors as R's NA | medium | 0.10.0 | 1.44.3 | independent review |
| TS23 | `tTOST` (paired or one sample) with constant differences: the root finder's raw error with rmCorrection, and NaN standard errors and intervals of the SMD without a warning; now TOSTER's "the standard deviation is zero" and errors that say why (D1470). `logTOST` with an abbreviated hypothesis ("ME") left out the MET note | medium | 1.3.0 | 1.44.3 | independent review |
| TS22 | `polyserial` with a constant or infinite x returned rho NaN without a word (with stdErr, an unrelated error); now an error, as polycor (D1318 updated). `polychor(table, undefined, options)` ignored its options | medium | 0.10.0 | 1.44.3 | independent review |
| TS21 | `cronbachAlpha` warned that a constant item "was deleted" but kept it: raw alpha 0.689 where psych gives 0.919, and stdAlpha, G6 and averageR were NaN; now the constant items are deleted before every quantity (alpha of the one item left by alphaDrop with two items stays NaN, D1469) | high | 0.10.0 | 1.44.3 | independent review |
| TS20 | Options of the sample size and power functions that are never solved for (`strict`, `tol`, `alpha`, `r`, `sidedTest`, `nfractional`, `sigLevel` of powerPaired2x2, gsdesign's `r` and `sd`, `probability` and others) became their defaults when given as null, and `wpRmanova`'s null alpha gave a power of NaN; now errors. `sidedTest` other than 1 or 2 is an error, and the TSDoc of `nfractional` said the opposite of what it does | medium | 0.10.0 | 1.44.3 | independent review |
| TS19 | `powerTTest` solving sigLevel returned a value above 1 with no warning; now power.prop.test's warning (D1467). `gsdesign` with a power at or below the one-sided level returned a tiny sample size; now an error (D1468) | medium | 0.10.0 | 1.44.3 | independent review |
| TS18 | `epiSsninfb` and `epiSsninfc` with `n` given (the power computed) threw "Target power is not reachable" when the true difference was on the null side; epiR returns the power | medium | 1.5.0 | 1.44.3 | independent review |
| TS17 | `wpRmanova` solving n for a power at or below alpha returned n = 2.008, where the power is 0.05 (the jump of the power to 0 just above ng was taken for a root); now an error, as WebPower | high | 1.44.0 | 1.44.3 | independent review |
| TS16 | `pwrAnovaTest` (solving n or k) and `pwrF2Test` (solving u or v) with an effect of 0 and the power equal to the level returned an end of the search interval (n = 1e9, k = 93.4, u = v = 1); now an error, as the other pwr functions (D1466) | high | 0.10.0 | 1.44.3 | independent review |
| TS15 | Options given as null in the ROC functions (`correct`, `confLevel`, `bootN`, `bootStratified`, `bestWeights`, `n` of `smoothRoc`, `iid`, `cause`, `level` of timeROC and others) became their defaults silently; a null choice (`method`, `alternative`, `focus`) failed with a raw TypeError in the shared helpers; now each is an error naming the option | medium | 1.19.0 | 1.44.3 | independent review |
| TS14 | `timeROCCompare` and `timeROCAucDiff` took two fits as of the same subjects when the rows they dropped for a missing marker had the same time and status, and subtracted the iid terms of different subjects; now different kept rows are an error (D1465) | high | 1.19.0 | 1.44.3 | independent review |
| TS13 | `multiclassRoc` with a score column per class: a null score became 0, and a row with a missing score in any column was dropped from every pair (pROC drops it only from the curves of that column) | high | 1.35.0 | 1.44.3 | independent review |
| TS12 | `rocTest` (paired DeLong and bootstrap), `covRoc` and `powerRocTest` of two curves of one response used the curves as they were when the labels of their kept rows formed the same sequence, even if different rows were missing (one missing value in each predictor within a run of one class): different subjects were paired; now the curves are rebuilt on the common rows, as R's roc.test (D1464 for powerRocTest) | high | 1.28.0 | 1.44.3 | independent review |
| TS11 | Options given as null in the post hoc tests, `pAdjust`, `free1way`, `grubbsTest` and the effect sizes (`n`, `mu`, `B`, `nperm`, `type`, logical options such as `poolSd` and `paired`, `pAdjustMethod`) became their defaults silently; null is now an error as R's NA | medium | 0.5.0 | 1.44.3 | independent review |
| TS10 | `free1way` did not drop the rows with a missing value consistently: a NaN group label or a missing block became a level of its own, a missing `event` was taken as a censoring, a missing weight was an error, and `nbins` took its quantiles also from rows dropped afterwards; now such rows are dropped once, before the classes, as R does | high | 1.33.0 | 1.44.3 | independent review |
| TS9 | `fisherTest` with a vector (not a table) failed with "all entries of the table are zero"; now R's "if 'x' is not a matrix, 'y' must be given" | low | 0.5.0 | 1.44.3 | independent review |
| TS8 | `jonckheereTest` with a repeated entry in `levels` reordered the groups silently (JT 4 for 12); now R's "factor level [k] is duplicated" | medium | 0.10.0 | 1.44.3 | independent review |
| TS7 | A number option given as null (`p` and `confLevel` of `binomTest`, `r` and `T` of `poissonTest`, `or` of `fisherTest`, `confLevel` of the proportion, table and interval functions) became its default silently; null is now an error as NaN (D1463) | medium | 0.5.0 | 1.44.3 | independent review |
| TS6 | `fisherTest`'s exact test of a table larger than 2 x 2 had no limit: a 5 x 5 table of n = 250 ran out of memory after about 90 s and crashed the process (it cannot be caught); it now stops with an error that suggests simulatePValue at 1e8 steps (about 1.5 GB, D1462) | medium | 0.5.0 | 1.44.3 | independent review |
| TS5 | `chisqTest` (and `propTest`, `propTrendTest`) with counts given as strings (cells read from a file) joined them as text and returned a wrong statistic (X-squared 328 for 1.456); now R's "invalid 'type' (character) of argument"; `fisherTest` and `binomTest` gave misleading errors | high | 0.5.0 | 1.44.3 | independent review |
| TS4 | A number option given as null (`mu`, `ratio`, `confLevel`, `tolRoot` of the t, Wilcoxon, F, z, correlation, Ansari, Brunner-Munzel tests and `TukeyHSD`) became its default silently; null is a missing value (R's NA) and is now an error as NaN | medium | 0.5.0 | 1.44.3 | independent review |
| TS3 | `friedmanTest`, `quadeTest` and `pageTest` stopped on a transformed response (`"log(y) ~ w | b"`) with "object 'log(y)' not found"; `tTest` and `wilcoxTest` did not take expressions inside `Pair()` | medium | 0.11.0 | 1.44.3 | independent review |
| TS2 | `aov` with an `Error()` term ignored `naAction: "fail"` and left out the rows with missing values; R stops with "missing values in object" | medium | 1.43.0 | 1.44.3 | independent review |
| TS1 | `aov(x, g)` (one sample with group labels) returned the residuals, fitted values and y sorted by group while `rows` gave the input order, so `residuals[i]` was not the residual of `x[i]`; a missing value left no trace in `rows`, `inputRowCount` and `naAction` | high | 0.6.1 | 1.44.3 | independent review |
| MT9 | `baujat` returned x and y only for the studies with weight, without saying which; after a study without weight they no longer lined up with the studies by position (now `studlab` too) | low | 1.20.0 | 1.44.3 | independent review |
| MT8 | `rmaMv` and `rmaGlmm`: a `btt` out of range gave a raw TypeError instead of metafor's message | low | 1.27.0 | 1.44.3 | independent review |
| MT7 | Lengths not checked: `metabias`' `counts` (Harbord, Peters; short ones tested fewer studies, long ones were cut), `metareg`'s rows of `mods` (extra rows ignored, too few a TypeError) and `rmaMv`'s `slab` (null labels) | medium | 1.20.0 | 1.44.3 | independent review |
| MT6 | `netmeta` stored an unknown `referenceGroup`, and `netsplit` then changed its comparison labels silently; now it is matched to a treatment as netmeta does (exactly, ignoring case, a unique start) or an error | medium | 1.20.0 | 1.44.3 | independent review |
| MT5 | `regtest` on an `rma` fit with moderators left the moderators out of the test, and an unknown `predictor` (e.g. metafor's "ni") was taken as "vi" silently; now the moderators stay and "ni", "sqrtni" and "sqrtninv" are supported, others are an error | high | 1.5.0 | 1.44.3 | independent review |
| MT4 | `metaSubgroup(..., {tauCommon: true})` estimated the common tau² by REML whatever estimator the overall fit used, which changed the subgroup random effects and Q.b | high | 1.20.0 | 1.44.3 | independent review |
| MT3 | `trimfill`, `metainf` and `metacum` ignored the fit's `levelMa` (95 % intervals), and `trimfill` also its Hartung-Knapp interval; meta uses both | high | 1.20.0 | 1.44.3 | independent review |
| MT2 | A missing or infinite moderator (NaN, null, ±Inf, also through a formula's data) dropped the whole moderator as "redundant" and kept every study in `rma`, `rmaMv`, `rmaGlmm` and `metareg` (a formula gave the wrong error "variable lengths differ"); now `rmaMv` and `metareg` leave the study out as R, `rma` and `rmaGlmm` stop (D1335, D1460) | high | 1.5.0 | 1.44.3 | independent review |
| MT1 | `predictRma` with a numeric vector `newmods` for a model of two or more moderators took each element as a prediction with the intercept added twice: wrong predictions, one per element; metafor takes the vector as one row | high | 1.5.0 | 1.44.3 | independent review |
| RG12 | `polrAnova`: runs of spaces stayed in the model labels (a pattern matched a backslash instead of white space) | low | 1.7.0 | 1.44.3 | independent review |
| RG11 | `btm`: a missing player became a player "null" with an ability of its own; R drops the contest | medium | 1.18.0 | 1.44.3 | independent review |
| RG10 | `clmPredict` without newdata, with `naAction: "exclude"` and a row of weight 0, returned values without the padding at the missing rows, later rows shifted | medium | 1.25.0 | 1.44.3 | independent review |
| RG9 | `dummyCoef` ignored the contrasts the fit records unless they were passed again: with `contr.sum` its values were wrong | high | 1.33.0 | 1.44.3 | independent review |
| RG8 | `loglm` on a data frame: NaN or undefined in a factor became a level whose empty cells counted as structural zeros (df 6 where R's is 7); a negative frequency was accepted (now an error, as `loglin`; D1459) | high | 1.17.0 | 1.44.3 | independent review |
| RG7 | `glmnet` and `cvGlmnet`: a missing lower or upper limit made every coefficient 0, a missing label in a string or multinomial y became a class of its own, a missing fold id made every cvm NaN (R stops in each case); a multinomial offset of zeros of the wrong length was accepted; an Infinity penalty factor and a lambda that is not decreasing were errors where R excludes the variable or sorts the lambdas | high | 1.8.0 | 1.44.3 | independent review |
| RG6 | `polr`: a missing value in the formula's `offset()` column was read as 0 and its row kept (R drops it); an `offset` option longer than the data was cut short without an error | high | 1.7.0 | 1.44.3 | independent review |
| RG5 | `nlsPredict` with newdata without a variable of the model returned NaN for every row instead of an error | low | 1.7.0 | 1.44.3 | independent review |
| RG4 | `multinom`: a response level whose rows all have weight 0 gave unbounded coefficients without a warning (nnet too); `multinomSummary`'s pseudo R² counted the rows of weight 0 in n | low | 1.14.0 | 1.44.3 | independent review |
| RG3 | `multinomPredict` with newdata after a factor made in the formula (`y ~ factor(g)`) failed with "object 'factor(g)' not found" | medium | 1.14.0 | 1.44.3 | independent review |
| RG2 | `nls`: a missing (NaN, null) weight was an error; R drops the row as a missing value | medium | ? | 1.44.3 | independent review |
| RG1 | `nls` with a self-starting model looked its starting values up by the parameters' names, not their position in the call (`SSlogis(x, a, m, s)` at another scale, `SSmicmen(conc, K, Vm)`, `SSasymp(t, a, b, c)`), and SSfol took Dose as its time with a fixed start for lCl: the fit failed where R fits | medium | 1.31.0 | 1.44.3 | independent review |
| MX7 | `lmerAnova` and `clmAnova` (Types II and III) used another rule than lmerTest for which terms contain a term, so a model whose larger term held a variable without its own margin (`y ~ x + f:x`, `y ~ h + h:f`, `y ~ h + h:x:f`) silently got other F or Chisq values; lmerTest counts only the variables coded by contrasts | high | 0.14.0 | 1.44.3 | independent review |
| MX6 | `kenwardRoger(fit).ddf(L)` with an L of the wrong width returned NaN (pbkrtest: an error); the result was the cached object itself, so that changing it changed later calls and emmeans | medium | 1.23.0 | 1.44.3 | independent review |
| MX5 | `confintLmer` and `confintGlmer` read a `level` that is not a number ("0.9") silently: NaN for Wald and profile, 0.9 for the bootstrap; the rows of a `parm` given out of order came back sorted | medium | 1.10.0 | 1.44.3 | independent review |
| MX4 | glmerPredict checked `newoffset`'s length against newdata's first column (a column the model does not use); `undefined` in newdata was not missing | medium | 1.0.0 | 1.44.3 | independent review |
| MX3 | glmer dropped the rows with a missing weight or offset before evaluating the formula's calls (`scale(x)`, `poly`, `ns`), so that they were formed on fewer rows than R's (other estimates), and glmerPredict's predictions disagreed with the fit | high | 1.0.0 | 1.44.3 | independent review |
| MX2 | `simulate`'s `reForm` matched a column by a part of its name (`(0 + x2 | g)` took `x` too) and refused `"~ 0"` with a space and a factor's columns | high | 1.6.0 | 1.44.3 | independent review |
| MX1 | `simulate` with `useU: true` or `reForm: null` and `newparams` without `theta` added the random effects twice (centred on Xβ̂ + 2Zb̂ instead of the fitted values) | high | 1.6.0 | 1.44.3 | independent review |
| CS7 | trimming a long run of blanks took time growing with its square (80 000 blanks: 10 s) | low | 1.36.0 | 1.44.3 | independent review |
| CS6 | the warning of a text read as EUC-JP said "neither valid UTF-8 nor valid Shift_JIS" also for bytes valid in Shift_JIS; the strict error counted the header and blank lines (line 3 where R says line 2); a short UTF-8 file with one broken byte was read whole as windows-1252 | medium | 1.36.0 | 1.44.3 | independent review |
| CS5 | `encoding: "UTF-16"` always read little-endian (a big-endian file was garbage without a warning); UTF-16 with a byte-order mark (Excel's Unicode text) was read as windows-1252 without `encoding`; ISO-2022-JP was read as UTF-8 with its escape sequences | high | 1.36.0 | 1.44.3 | independent review |
| CS4 | make.names did not put X in front of a name starting with an invalid character: `#` gave `.` (R `X.`), `(円)` gave `.円.` (R `X.円.`), a full-width space before 氏名 gave `.氏名` | high | 1.36.0 | 1.44.3 | independent review |
| CS3 | a leading blank (` 1`, a tab in TSV) made an integer column numeric; R keeps it integer (only a trailing blank makes it numeric); an integer `-0` was -0 | high | 1.36.0 | 1.44.3 | independent review |
| CS2 | readCsv dropped blanks after a closing quote (`"x" ,1` gave `x`); R 4.6.2 keeps `"x "` unless strip.white | high | 1.36.0 | 1.44.3 | independent review |
| CS1 | readCsv kept a line break inside quotes as written (`"x\r\ny"`, `"x\ry"`); R reads `"x\ny"` | high | 1.36.0 | 1.44.3 | independent review |
| FM15 | `rma` with a moderator given as a vector named its coefficient "" (metafor: "mods") | low | 1.20.0 | 1.44.2 | independent review |
| FM14 | 9999.7 was printed as `1.000e+4`; CJK extension characters, emoji and combining marks misaligned tables; a line break in a cell broke the table (Markdown too); aliased coefficients showed NaN where R prints NA; `prop 3` and the fallback word `parameter` were not translated; a one-column data frame named `warnings` was shown twice | low | 1.39.0 | 1.44.2 | independent review |
| FM13 | a locale of one's own without `labels`, `messages` or `terms` failed with a TypeError; `localeEn()` and the other locales returned the library's own dictionaries, so that editing one changed every later output; `resolveText({ msg: "toString" })` threw | medium | 1.39.0 | 1.44.2 | independent review |
| FM12 | an alternative other than two.sided, less and greater (jonckheereTest's increasing) was printed as the dictionary key `alternative.increasing.plain` | medium | 1.39.0 | 1.44.2 | independent review |
| FM11 | contingency tables (`xtabs`, `propTable`, `addmargins`, `marginTable`) were shown as a flat list of counts without level names (`addmargins` with no count at all); medpolish's row effects, column effects and trace joined in one table when they had one length | medium | 1.39.0 | 1.44.2 | independent review |
| FM10 | `emmSummary` with a model variable named as one of its columns (`df`, `SE`, `p.value`, ...) overwrote the variable with that column (the degrees of freedom shown as the levels); now an error that asks to rename the variable | high | 1.23.0 | 1.44.2 | independent review |
| FM9 | `split()`'s groups (the data's levels) were shown as labels: a level `df`, `estimate`, `se` or `aic` became the degrees of freedom, the estimate, the standard error or AIC | high | 1.39.0 | 1.44.2 | independent review |
| FM8 | a column of the user's data named `names`, `labels`, `levels`, `groups`, `values` or `strata` became the row names (its header and the row numbers lost); a column named like an internal field (`standardErrors`, `usedRows`) was dropped silently | high | 1.39.0 | 1.44.2 | independent review |
| FM7 | tapply's result `{ dim, dimnames, values }` was shown without its names, and without its values when there were more than four ("dimensions 12" alone) | medium | 1.39.0 | 1.44.2 | Jev (judging model) |
| FM6 | a matrix named `P` that is not p-values (kalmanLike's covariance) was labelled "p-value" and could be printed as "< 0.0001" | medium | 1.39.0 | 1.44.2 | Jev (judging model) |
| FM5 | `emmeans(fit, "pairwise ~ g")` (a list of the means and the contrasts) was formatted as an empty string | medium | 1.39.0 | 1.44.2 | Jev (judging model) |
| FM4 | matrices given as `{ rows, columns, values }` (rlmSummary, rlmVcov, the confint of polr and nls) were shown without their row and column names (numbered [1,], [,1]); a result shown as a table alone lost its warnings | medium | 1.39.0 | 1.44.2 | machine check |
| FM3 | a test with two parameters printed them as `num df,denom df = 4, 4` (R: `num df = 4, denom df = 4`; var.test, oneway.test); worded names of statistics (number of successes) were not translated | medium | 1.39.0 | 1.44.2 | machine check |
| FM2 | about 470 names of result properties and of R's table columns (glmAnova's Deviance and Resid. Df, polrAnova's padded `   Df`) had no dictionary entry and were shown in English, split into words, in every language | low | 1.40.0 | 1.44.2 | machine check |
| FM1 | format translated or rewrote the column names of the user's data: a column `df`, `mean` or `p` of `fromRows`, `readCsv` and the other data functions was shown as the degrees of freedom, the mean or a p-value (自由度 in Japanese), and `Sepal.Length` as "sepal length" | medium | 1.39.0 | 1.44.2 | machine check |
| Q1 | `qccGroups` put the value of a row with a missing label into a group "null"; R leaves the row out (and a NaN label is a group of its own) | medium | ? | 1.44.1 | independent review |
| M10 | `lmerPredict` and `glmerPredict` took the number of rows of `newdata` from its first column even when the model does not use it ("variable lengths differ" where `lm` predicts) | medium | ? | 1.44.1 | independent review |
| F8 | A distribution parameter given as `null` in the options was the default (`dnorm(1, { mean: null })` used mean 0); R's `NA` gives NA | medium | ? | 1.44.1 | contract audit |
| F7 | A missing value given as `null` in numeric input was counted as 0 by about 330 functions (`mean([1, null, 3])` was 4/3), though the documentation and the data-file readers give missing values as `null` | high | ? | 1.44.1 | contract audit |
| F6 | Calls that spread a data-length array into arguments (`Math.max(...x)`) failed with "Maximum call stack size exceeded" beyond about 100,000 values (`survfit` and `survreg` of 300,000 rows, `rbind`, `cbind`, `lda`) | medium | ? | 1.44.1 | independent review |
| F5 | `arima` fitted a negative order such as (-1, 0, 0) without error, and failed with the engine's error on an empty, short or fractional order (R: an error, and 1.5 is 1) | high | ? | 1.44.1 | contract audit |
| F4 | Empty input failed with the engine's error ("Cannot read properties of undefined") in `cov`/`cor` of a matrix without columns, `netmeta`, `discomb`, `betareg`, `rq`, `rma.mv`, `rma.glmm`, `manova`, `terasvirtaTest`, and in `predictSpline` and `polySpline` with a malformed spline object | low | ? | 1.44.1 | contract audit |
| S13 | `survfit`'s robust variance of more than 300 subjects (right-censored, no id) was NaN for weights near 1e200 or 1e-200 | high | ? | 1.44.1 | tests |
| S12 | `survSplit` wrote a 1/2 status as it was on the last piece and 0 on the others (mixing 0/1/2), TRUE/FALSE as booleans, and did not split a row with only its status missing; R writes the status as Surv reads it | low | ? | 1.44.1 | independent review |
| E13 | The note "Results may be misleading due to involvement in interactions" was missing for a `nuisance` factor (or a factor averaged by an earlier `emmeans`) that interacts with the means' variables | low | ? | 1.44.1 | independent review |
| S11 | `survreg` ordered numeric strata as text (1, 10, 11, 2) | low | ? | 1.44.1 | independent review |
| S10 | `survfitCoxph` `times` with NaN returned a row instead of an error | low | ? | 1.44.1 | independent review |
| S9 | `survfit`'s restricted-mean variance, counting-process risk sets and robust variance took cubic or quadratic time | medium | ? | 1.44.1 | independent review |
| S8 | `survfit` with an observation censored at Infinity failed in the default restricted mean | medium | ? | 1.44.1 | independent review |
| S7 | `survfit` with a formula did not record rows dropped for a missing weight or id | medium | ? | 1.44.1 | independent review |
| S6 | `survfitCoxph` merged tied times over rows the fit had dropped | high | ? | 1.44.1 | independent review |
| S5 | `survregPredict` without `seFit` did not pad excluded rows with NaN | high | ? | 1.44.1 | independent review |
| S4 | `survreg` formed strata from rows it had dropped (a stratum without data got a scale) | high | ? | 1.44.1 | independent review |
| S3 | `survreg` (vector form) read a null status as censored and made a stratum "null" | high | ? | 1.44.1 | independent review |
| S2 | `coxph` and `survfitCoxph` (vector forms) read null or undefined times and covariates as 0 | high | ? | 1.44.1 | independent review |
| S1 | `survdiff` counted a row with a null or undefined time as time 0 | high | ? | 1.44.1 | independent review |
| E14 | `emtrends` with `regrid: "response"` ignored a transformed `var` such as `log(x)` (it gave dμ/dx) | high | ? | 1.44.1 | independent review |
| E12 | `emtrends` with `counterfactuals` gave a misleading error | low | ? | 1.44.1 | independent review |
| E11 | `emtrends` on a constant covariate gave a misleading error about `deltaVar` (R also stops; the error now says why) | low | ? | 1.44.1 | independent review |
| E10 | `pairs` with many `by` groups re-inferred the whole grid per group | low | ? | 1.44.1 | independent review |
| E9 | `jointTests` took exponential time in the number of factors (6 factors over 4 minutes) | low | ? | 1.44.1 | independent review |
| E8 | Pairwise contrasts took cubic time in the number of levels (400 levels did not finish) | low | ? | 1.44.1 | independent review |
| E7 | `emmeans` on a grid ignored options that belong to `refGrid` | medium | ? | 1.44.1 | independent review |
| E6 | `emmConfint` with an unknown `adjust` (such as "Tukey") gave unadjusted intervals labelled as adjusted | high | ? | 1.44.1 | independent review |
| E5 | `emtrends` with `regrid: "response"` and `maxDegree` above 1 returned NaN without error | medium | ? | 1.44.1 | independent review |
| E4 | `emtrends` ignored `regrid` values other than "response" (the link-scale trend was returned) | high | ? | 1.44.1 | independent review |
| E3 | A `glmer` offset given as a column name made the grid fail | medium | ? | 1.44.1 | independent review |
| E2 | A `glmer` offset given as an array was 0 in the grid (the mean offset is used for glm and for `offset()`) | high | ? | 1.44.1 | independent review |
| E1 | The reference grid of `emmeans` ignored the fit's `levels` order (poly, consec, trt.vs.ctrl contrasts and row order wrong) | high | ? | 1.44.1 | independent review |
| I13 | Compressed streams allocated their declared size before decoding (up to 512 MiB) | low | 1.36.0 | 1.44.1 | independent review |
| I12 | A .dta (format 117 or later) cut in its closing tag was read without error | low | 1.37.0 | 1.44.1 | independent review |
| I11 | An unknown character set in a .sas7bdat gave a TypeError | low | 1.36.0 | 1.44.1 | independent review |
| I10 | The East Asian built-in date formats of Excel (27-36, 50-58) were read as numbers | medium | 1.36.0 | 1.44.1 | independent review |
| I9 | Dates outside the range of JavaScript's Date became "0NaN-NaN-NaN" with `dates: "iso"` | high | 1.36.0 | 1.44.1 | independent review |
| I8 | Value labels of .sav and .por were merged in quadratic time | medium | 1.36.0 | 1.44.1 | independent review |
| I7 | A tiny .xlsx with a huge used range exhausted memory | high | 1.36.0 | 1.44.1 | independent review |
| I6 | Rows and cells of .xlsx without closing tags took quadratic time and were dropped silently | high | 1.36.0 | 1.44.1 | independent review |
| I5 | An empty `<t/>` in .xlsx strings gave raw XML as the value | high | 1.36.0 | 1.44.1 | independent review |
| I4 | Phonetic readings (`<rPh>`) of Japanese text in .xlsx were joined to the strings (山田 read as 山田ヤマダ) | high | 1.36.0 | 1.44.1 | independent review |
| I3 | A .dta whose rows take 0 bytes looped over the declared row count (2^53 - 1 never returned) | high | 1.37.0 | 1.44.1 | independent review |
| I2 | XPORT V8 files cut at a record boundary were read with fewer rows and no error (the declared row count was not used) | high | 1.36.0 | 1.44.1 | independent review |
| I1 | A truncated .sav ended in a TypeError instead of the reader's error | medium | 1.36.0 | 1.44.1 | independent review |
| M9 | `glm` with a missing weight or offset failed with a TypeError when the data had a key whose value is `undefined` | low | ? | 1.44.1 | independent review |
| M8 | `undefined` in the weights was an error while `undefined` in a data column counts as missing | low | ? | 1.44.1 | independent review |
| M7 | An unrelated column of another length gave a "variable lengths differ" error that named the wrong variable | low | ? | 1.44.1 | independent review |
| M6 | `factor(g)` in a formula ordered string levels by UTF-16 code unit, a plain string column by code point (different baselines for characters beyond the BMP) | low | ? | 1.44.1 | independent review |
| M5 | `glm` with a formula ignored `intercept: false` (as `lm` applies it) | medium | ? | 1.44.1 | independent review |
| M4 | The check for new factor levels in `newdata` labelled numbers differently from the model frame (Inf rejected; 1 against the level "1.0" passed and predicted NaN) | medium | ? | 1.44.1 | independent review |
| M3 | `predict` with a matrix `newdata` for a formula fit with `offset()` terms dropped the offset silently | medium | ? | 1.44.1 | independent review |
| M2 | `predict` and `glmPredict` took the number of rows of `newdata` from its first column even when the model does not use it (valid predictions became NaN); the fit's offset column was not checked for length | high | ? | 1.44.1 | independent review |
| M1 | `glm` with a formula dropped the rows with a missing weight or offset before evaluating `scale()`, `poly()`, `ns()` or `bs()`, which then learned from fewer rows than in `lm` | high | ? | 1.44.1 | independent review |
| F3 | `coxme` fitted silently when a time, status, covariate or grouping column was shorter than the others (the other models give "variable lengths differ") | high | 1.26.0 | 1.44.1 | contract audit |
| F2 | `regtest` with `model: "lm"` counted a study with a missing estimate or variance (dfs one more, NaN statistic) instead of the error of `rma` | medium | ? | 1.44.1 | contract audit |
| F1 | `anova` of an `lm` fit and `aovSummary`: sums of squares 0 and F NaN for data near 1e12 with small differences (NIST SmLs07-09): a residual sum of squares below 1e-24 of the uncentred sum of squares was taken as rounding | high | ? | 1.44.1 | NIST StRD |
<!-- /reliability:bugs -->

Earlier releases list their fixes in [CHANGELOG.md](../CHANGELOG.md).
<!-- reliability:earlier -->
Up to 1.44.0, the "Fixed" sections of CHANGELOG.md list 202 items in 33 of 70 releases (an item may hold several fixes).
<!-- /reliability:earlier -->
