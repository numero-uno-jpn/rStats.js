# check134-C: R's warnings in every test, model and fit result (1.34.0, group C)

The log of the R experiments of group C of the 1.34.0 work (briefs/check-2026-12.ja.md, items S1, S2 and S4 of
briefs/check-2026-12/1-src.ja.md): which warnings R and the packages give in the functions whose results had no
`warnings`, found from the help pages and from R's output on inputs designed to trigger them. In time order, failed
attempts included. All runs on `rstats-oracle-amd64:4.6.2` (x86_64 R 4.6.2) with `--network none`.

## 1. meta (check134-C-meta.R)

The first version of the script failed the clean-room check: variables named `se` and `mt` (functions of other
packages) and a `get()`, and list keys built from strings naming functions (`"metagen"`, `"metabin"`, `"IRR"`). Renamed
(`sev`, `tm`, keys `gen_`, `bin_`, ...; `sm = "IRR"` is metainc's default so the loop gives it by default).

meta 8.5.0, metafor 5.2.1. Every tau2 estimator (REML, DL, PM, ML, SJ, HE, EB, HS) with the classic, HK, BJ and J
intervals on ordinary, very heterogeneous and identical estimates; one and two studies; tiny and huge standard
errors; metabin (RR, OR, RD x MH, Inverse, Peto, with DL and allstudies; all double zeros; all events; MH.exact;
method.incr), metacont (MD, SMD, ROM; sd 0; n 1; a negative mean with ROM), metainc, metacor (n 3, r 1), metamean
(MLN with a negative mean; sd 0), metarate, metaprop (each sm with Inverse; GLMM on ordinary, identical, all-zero
proportions and k = 2), metabias (k 6 and 12, each method), trimfill (k 2, 6, 12), metainf, metacum, subgroups.

Warnings found (everything else: none):

- `metabin(..., sm = "OR", method = "Peto", allstudies = TRUE)`: `Note, no continuity correction considered for method
  = "Peto".`
- `metacont` with an sd of 0: `Note, studies with non-positive values for sd.e or sd.c get no weight in
  meta-analysis.`
- `metacont(sm = "ROM")` with a negative mean: `NaNs produced`.
- `metamean` with an sd of 0: `Studies with non-positive standard deviation get no weight in meta-analysis.`
- `metamean(sm = "MLN")` with a negative mean: `NaNs produced`.
- `metaprop` (GLMM) with identical proportions: rma.glmm's error turned into a warning (`Cannot fit ML model ...
  Using result of common effect model as fallback.`).
- `trimfill` with 2 studies: `Minimal number of three studies for trim-and-fill method`.

metabias with k = 6 < k.min gives no warning (no test, no warning).

## 2. meta, follow-up (check134-C-meta2.R)

When each of these warnings comes, and what R returns:

- Peto's note comes with `allstudies = TRUE` when a study has a zero cell (with or without a double zero); not with
  `incr`, `method.incr = "all"` or `"if0all"`, and not without zero cells. The numbers are the same as without
  allstudies (the double-zero study NA, k = 4); rStats.js gives the same numbers.
- metacont with sd.e = 0 (MD, SMD, ROM; and with both sds 0): R gives the study **no weight** (seTE NA, k = 3).
  rStats.js keeps the study with seTE from the other group's sd (k = 4, a different pooled estimate). A difference
  in the numbers, not only in the warning: not changed here (reported to the main session).
- metacont ROM: a negative mean in one group gives `NaNs produced` (TE NaN, k = 3, as rStats.js); both negative, no
  warning; a mean of 0 gives TE -Inf with weight 0 and k = 4 without a warning (rStats.js: TE NaN, k = 3).
- metamean sd 0 (MRAW and MLN): the study gets no weight (k = 2), as rStats.js. MLN with a negative mean: `NaNs
  produced` (TE NaN, k = 2), as rStats.js; MLN with a mean of 0: no warning, k = 3 in R (TE -Inf), k = 2 in rStats.js.
- trimfill with 1 or 2 studies: the warning and `NULL`. rStats.js throws with 1 study and gives a result with 2.

## 3. time series (check134-C-ts.R)

forecast 9.0.2, tseries 0.10.63. Deterministic series (no random numbers, so that rStats.js can use the same ones,
saved in the JSON as `series`): a white-noise-like series `wn` (fractional parts of a quadratic, 120 values), its
cumulative sum `rw`, a line 1..60, a constant 3 (40 values), USAccDeaths, a short series (8 values); stats (adf.test's
neighbours: arima, arima0, ar with each method, acf, pacf, ccf, Box.test, stl, decompose, HoltWinters, StructTS,
spec.pgram, spec.ar, cpgram), tseries (adf, kpss Level and Trend, pp both types, po, jarque.bera, runs, white,
terasvirta) and forecast (ets, auto.arima, ses, holt, hw, thetaf, croston, stlf, mstl, tslm, ocsb.test, dm.test,
checkresiduals). The run took about 25 minutes under emulation (auto.arima on the seasonal series). cpgram draws:
the run left an `Rplots.pdf` in the working directory (not removed: an untracked file, for the main session).

Warnings found:

- adf.test, pp.test (both types), po.test: `p-value smaller than printed p-value` (wn; po on (rw, 2 rw + wn) and on
  (wn, rw)); adf.test with "explosive" on wn gives the same text (the warning is that of the table lookup, before p
  becomes 1 - p).
- kpss.test: `p-value greater than printed p-value` (wn, the short series, USAccDeaths), `p-value smaller than printed
  p-value` (rw with Trend, the line with Level).
- adf.test on the line: `essentially perfect fit: summary may be unreliable` (summary.lm's text) and nothing else.
- kpss.test on the constant (Level and Trend) and on the line with Trend: `essentially perfect fit: test may be
  unreliable`.
- arima0 on rw (1,0,1), ar(method = "mle") on the short series: `possible convergence problem: optim gave code = 1`.
- ar(method = "ols") on the line, the constant and the short series: `model order:  k singularities in the
  computation of the projection matrix results are only valid up to model order k - 1`.
- arima with fixed = c(0.5, NA, NA) (an AR coefficient) and the default transform.pars: `some AR parameters were
  fixed: setting transform.pars = FALSE`.
- ets on a series of frequency 52: `I can't handle data with frequency greater than 24. Seasonality will be ignored.
  Try stlf() if you need seasonal forecasts.`
- ets on LakeHuron with two missing values: `1 missing value deleted`.

No warning from acf, pacf, ccf, Box.test, stl, decompose, HoltWinters (additive, multiplicative, no seasonal, no
trend), StructTS, mstl, tslm, ocsb.test, checkresiduals, auto.arima, ses, holt, hw, thetaf, stlf, spec.pgram, spec.ar,
jarque.bera.test, runs.test, white.test, terasvirta.test, Box.test of residuals, predict and forecast of an arima fit,
dm.test, and arima(4, 0, 4) on LakeHuron (ML and CSS-ML). Errors (not warnings) on the degenerate series: pp.test on
the line and the constant (singularities), arima on the constant, ar on the constant, croston on series with
negative values, dm.test of identical errors.

rStats.js on the same series (a probe script outside the repository): every p-value is clamped exactly where R warns;
adfTest(line) gives a statistic of 1.73 (p 0.99) where R's is NaN, kpssTest(line, Trend) 0.115 (p 0.1) where R's is
0.123 (p 0.092), kpssTest(constant) NaN with p 0.01 where R's p is NaN: rounding noise of an exact fit.

## 4. time series, follow-up (check134-C-ts2.R)

- kpss.test: the constant 3 gives NaN, NaN and the perfect-fit warning; the constant 0 NaN, NaN and no warning (as
  summary.lm's test, the residual variance below 1e-30 times mean(f)^2 + var(f) of the fitted values: 0 < 0 is
  false); the line with Trend 0.123, 0.092 and the perfect-fit warning only (no p-value warning although it is within
  the table); the line with 1e-9 sin(t) or 1e-6 sin(t) added: no perfect fit, the p-value warning. adf.test on the
  line: NaN, NaN and the perfect-fit warning; on the constant: NaN, NaN, no warning.
- arima's fixed-AR warning also with method = "CSS" and "ML", also for a fixed seasonal AR coefficient; not for a fixed
  MA coefficient or a fixed mean.
- ets with frequency 52 or 25: the warning with model "ZZZ" only (not "ANN", "AAN", "ZZN"; "ANA" and hw: the error
  `Frequency too high`); frequency 24: none.
- ets's `1 missing value deleted`: one missing value among the first 10 observations (position 1 or 10, with or without
  others later) gives it once; missing values only at the end (97, 98) give none. It looks like the count of missing
  values in the observations used for the initial states (the text of lsfit's warning); the model selected was AAN in
  those cases, ANN with the missing values at the end. Not implemented (rStats.js interpolates the missing values for
  the starting states: not the same condition, and the plural form is not known).

Done in rStats.js: tseries' table warnings (adfTest, ppTest, poTest from the table interpolation; kpssTest from its
clamped p-value), the perfect-fit warnings (adfTest from its regression's lm; kpssTest from an lm of the series as
given on 1 or 1 and t, as summary.lm's test, and then no table warning), arima's fixed-AR warning and its convergence
code warning (rStats.js iterates BFGS to the optimum: code 0 in practice), arima0's convergence warning (the last
Nelder-Mead round that improved), ar("mle") with the warnings of its arima0 fits, ets's frequency warning.

## 5. multivariate and summaries (check134-C-mv.R)

cancor (also collinear, a constant column, 3 rows), princomp (cor, a constant column, collinear columns, summary),
sammon and isoMDS (also k = 1, 2 iterations), ca (sparse, rank 1), mjca (each lambda), summary.manova (each test,
3 rows per group), the summaries of multinom (also on a separated design), betareg and tobit (also almost all
censored), anova of two multinom fits: no warning anywhere. Errors: princomp with cor = TRUE and a constant column,
princomp with fewer rows than columns, sammon and isoMDS with a duplicated point (zero distance), summary(ca(...))
(an error of the call as written in the script, not of the data).

## 6. netmeta (check134-C-net.R)

The first run was killed (exit 137, memory: another image was being built at the time); run again. netmeta 3.7.0
prints the comparisons it leaves out on stdout: the JSON was taken from the first line beginning with `{`, the printed
part kept in check134-C-net.txt.

A network with loops, a star (df.Q = 0), a star of single studies, a consistent triangle, a three-arm study; netmeta,
netrank, netsplit, decomp.design, netmeasures, netleague and a preset tau2 on each: no warning. netmeta with a missing
TE or a zero seTE: `Comparison with missing TE / seTE or zero seTE not considered in network meta-analysis.`
(rStats.js: an error for such input, so not given). pairwise (OR, RR, RD with zero and double-zero arms; all events;
MD with an sd of 0), netconnection, netcomb, discomb: none, but discomb on comparisons that do not identify the
components C and D: `The following components are not uniquely identifiable: 'C', 'D'` (rStats.js gives estimates by
the pseudo-inverse; the warning added). The order of metamean's two warnings when both come: `NaNs produced` first,
then the one of the sd (as implemented).
