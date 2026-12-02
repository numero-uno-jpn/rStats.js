# check134-meta: metacont's sd of 0, trimfill with fewer than three studies, ROM / MLN with a mean of 0 (1.34.0)

The log of the R experiments of the fix after group C of the 1.34.0 work (briefs/check-2026-12.ja.md, "追加: 組 C で
見つかった R との違い 2 つ"; group C's findings in experiments/check134-C-log.md, 2). In time order, failed attempts
included. All runs on `rstats-oracle-amd64:4.6.2` (x86_64 R 4.6.2, meta 8.5.0) with `--network none`. Only the output
of exported functions was looked at.

## 1. metacont with an sd of 0 in every output (check134-meta1.R)

Five studies (n 20, 30, 25, 3, 40), study 1 with sd.e = 0; MD, SMD and ROM x tau2 REML and DL x classic and HK, with
the prediction interval; each compared with the same call without study 1.

- R's note is not the one of metamean: `Note, studies with non-positive values for sd.e or sd.c get no weight in
  meta-analysis.` (a warning). The brief's text (`Studies with non-positive standard deviation ...`) is metamean's.
- The study: seTE NA; TE kept for MD and ROM (0.5, log(5 / 4.5)), **NA for SMD**; w.common and w.random 0; k = 4,
  k.all = 5. The same with sd.c = 0 and with both sds 0.
- Every pooled value (common and random estimate and interval, HK's df and standard error, Q, df.Q, pval.Q, tau2 and
  its interval, I2, H, the prediction interval and its df) equals that of the call without the study, for all
  12 settings: the study simply does not take part.
- Warning order: with a negative mean in another study (ROM) `NaNs produced` comes first, then the note; the same when
  the negative mean is in the study with the sd of 0 (that study: TE NaN, seTE NA, k = 4).
- Two studies with sd 0: k = 3. All five: k = 0, everything NA, no error (rStats.js throws, as it does for metamean;
  kept). Four of five: k = 1, tau2 NA, as metaCore with one study.
- Subgroups: a group with the study and others gives k.w 1 for it (the rest as without the study); a group whose only
  study has sd 0 is **kept** in subgroup.levels with k.w 0 and NA estimates and Q; Q.b, df.Q.b (1 = the non-empty
  groups - 1), df.Q.w and Q.w.common are those of the call without the study. The note comes twice (the overall fit and
  the subgroup fit), once after `unique`.
- metacum / metainf on the fit with the study first: **one row per study**. metacum: "Adding 1" all NA (k = 0), then the
  rows of the call without the study. metainf: "Omitting 1" is the full fit (k = 4), the others as without study 1.
  Neither warns.
- trimfill on the fit: the result of the call without the study (k0 2, k 6) and a warning **`1 observation(s) dropped
  due to missing values`**. With three studies of which one has sd 0: the note, the dropped-observations note, and
  `Minimal number of three studies for trim-and-fill method` with NULL (in this order). The same for metabin with a
  double-zero study (k = 2 of 3). metagen with 1 or 2 studies: the warning and NULL (also with `common = FALSE`).
- metagen with seTE = 0: `Zero values in seTE replaced by NAs.`, seTE NA, weight 0, k = 3 (seTE = NA: the same
  without the warning). rStats.js's metagen throws for seTE <= 0 (an explicit input check; not changed).
- metamean with sd 0: seTE NA, weight 0, k = 3 (rStats.js: seTE 0, the study left out because seTE is not > 0).

## 2. ROM and MLN with a mean of 0 (check134-meta1.R, same run)

ROM with m1[1] = 0 and MLN with mean[1] = 0, REML / DL x classic / HK, against the call without the study.

- The study: TE -Inf, seTE Inf, weights 0, no warning; k = 5, k.all = 5.
- TE.common, TE.random, Q, **df.Q = 3** (k - 2: the study is not counted), pval.Q, tau2 and its interval, I2, H:
  equal to the call without the study.
- **df.predict = 4** (k - 1 with the study counted): the prediction interval is narrower than without the study
  (ROM REML lower.predict -0.0956 vs -0.1293).
- With HK: **df.random = 4** and seTE.random 0.03787 vs 0.04373 without the study: Hartung-Knapp's scale
  sum w (y - mu)^2 / (k - 1) divides by 4 instead of 3 and its t quantile has 4 df.
- Subgroups: k.w counts the study (2 for a group of the study and one other), Q.w 0, tau2.w NA, **df.Q.w = 3**
  (should be 2).
- trimfill fails (`NA/NaN/Inf in foreign function call (arg 1)`). metacum: row 1 TE NaN, seTE Inf, k = 1.

So in R the study counts in k but not in Q or tau2: Q's df is right, while the prediction interval's df, HK's df and
scale and the subgroups' df.Q.w use the larger k. rStats.js leaves the study out (k = 4): its values are those of the
call without the study, i.e. R's for Q and tau2, and the consistent ones for the prediction interval and HK.

## 3. metacum / metainf rows, trimfill's and metabias's notes (check134-meta2.R)

- The study without weight in the middle (3) or last (5): metacum's row for it repeats the previous row (k unchanged);
  metainf's row for it is the full fit. Two such studies (2 and 4) with `pooled = "random"`: the same. metabin's
  double-zero study and metamean's sd of 0 give the same rows: one row per study whatever the reason.
- trimfill: `2 observation(s) dropped due to missing values` with two such studies; the note also for metamean's sd 0,
  metabin's double zero and ROM's NaN estimate (negative mean); not without such studies. When the meta-analysis is
  fitted in the same call, its own note comes first.
- trimfill with ROM's -Inf (mean 0): the error above (R).
- metabias (k.min = 3): the same `n observation(s) dropped due to missing values`.
- metareg: `1 study with NAs omitted from model fitting.` (metafor's).
- metabin with a subgroup whose only study is double-zero: kept with k.w 0 and TE.common.w NaN, df.Q.b 1.

## 4. metareg's plural, metabias's methods (check134-meta3.R)

- metareg with two such studies: `2 studies with NAs omitted from model fitting.`; none without them.
- metabias: every method (Egger, Begg, Thompson on metacont; also Harbord and Peters on metabin) gives
  `1 observation(s) dropped due to missing values`.

## 5. What rStats.js does now

- metacont: a study with an sd of 0 gets seTE NaN (TE NaN for SMD), no weight, R's note, after `NaNs produced`.
- metacum and metainf: one row per study as R (a study without weight: metacum repeats the previous row, NaN when it is
  first; metainf gives the full fit) for every meta function.
- metaSubgroup: a subgroup whose studies all have no weight is kept with k.w 0 and NaN, as R.
- trimfill and metabias: `n observation(s) dropped due to missing values` after the meta-analysis's warnings when it
  has studies without weight; metareg: `n study / studies with NAs omitted from model fitting.`.
- trimfill: an error with fewer than three studies with weight (R: the warning and NULL).
- ROM / MLN with a mean of 0: unchanged (left out, k without it); recorded as a difference.

## 6. The oracle (oracle/meta134.R, test/fixtures/meta134.json)

The cases of 1-4 again with REML to the maximum (meta's `control`, as oracle/meta.R), for test/meta134.test.ts. The
first version had one closing parenthesis too many (a syntax error, nothing written). In the first test run:

- the bounds of tau2's interval differed by up to 2.6e-5 absolute (R's uniroot stopping at eps^0.25, D0668): compared
  within 2.5e-4 absolute;
- R gives ROM's study with a negative ratio seTE NA (rStats.js a number) and a fit with one study seTE.predict and
  df.predict NA (rStats.js a number and 0): both as before, not compared, reported;
- metacum / metainf on metabin's default (MH) differed by 0.04-0.06 in TE: rStats.js pools the study values by inverse
  variance, R re-runs MH on each subset. Not related to the rows; the oracle uses `method = "Inverse"` for these and
  the difference is reported.
