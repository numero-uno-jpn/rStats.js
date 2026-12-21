# check134-meta2: meta a-e, mediate's and rmaGlmm's warnings (1.34.0)

The log of the R experiments of the owner's decisions in briefs/check-2026-12.ja.md ("追加: 組 B・meta・C2で見つかったもの"):
the items a-e of briefs/check-2026-12/meta-done.ja.md (5, "気づいたこと"), mediate keeping its models' warnings and
rmaGlmm keeping those of its inner glm fits. In time order, failed attempts included. All runs on
`rstats-oracle-amd64:4.6.2` (x86_64 R 4.6.2, meta 8.5.0, metafor and lme4 of the image) with `--network none`, one
container of mine at a time. Only the output of exported functions was looked at.

## 1. a-e (check134-meta2-a.R, .json; .txt has only Docker's platform note)

Exit code 0.

### a. metacum / metainf on metabin by MH and Peto, metainc by MH

Two data sets (A: six tables without zeros; B: oracle/meta134.R's, study 2 double-zero), MH with OR, RR, RD and Peto,
tau2 REML and DL; metainc MH (IRR, DL). Each row of metacum and metainf (common and random) was compared with the
fit of the same call to the first j studies (metacum) or without study i (metainf):

- **Every row equals that subset fit** (TE, seTE, tau2; 1e-9 relative), for all 16 metabin settings and metainc. So R
  pools each step with the fit's method (MH's estimate and variance, metabin's DL about the MH estimate, Peto), not
  by the inverse variance of the study values. No warnings.
- `metacum(m, pooled = "random", method.tau = "DL")` on a REML fit also ran (kept in the oracle; the option is used).

rStats.js before: the steps pooled the study values by inverse variance (0.04-0.06 off for B with MH, as found in
the earlier work). Now metabin (MH, Peto) and metainc (MH) register a refit on their data and options (a WeakMap,
`src/internal/metaRefit.ts`), and metacum / metainf use it on the rows of each step (all the rows, also those without
weight, as R's subset calls).

First comparison of the new code with this experiment (a scratch vitest, deleted): all equal except

1. the REML rows: tau2 7.5e-6 in R against 0 here. The experiment called metabin without `control`, so metafor
   stopped at its absolute threshold; rStats.js iterates to the maximum (known; the oracle passes R's `control`
   with threshold 1e-14, as oracle/meta.R).
2. **metabin by MH with DL and a single study: TE.random NaN here, the study's estimate in R** (metacum's first
   rows). The DL tau2 about the MH estimate divided 0 by 0 with one study (df 0). This was a bug of metabin itself
   with one study, which the refits exposed. Fixed: with one study the Q.Cochrane branch is skipped (no tau2,
   random = the study, as metaCore with one study).

After the fix all rows agree (but for 1).

### b. metagen with a seTE of 0

- `Zero values in seTE replaced by NAs.` (a warning), seTE NA for the study, w.common and w.random 0, TE kept, k one less;
  every pooled value equals the fit without the study and equals the fit with seTE NA (which gives no warning).
- Two zeros: k = 3, one warning. HK and DL: the same.
- Every seTE 0: k = 0, NA everywhere, the warning, no error (rStats.js throws "meta: no study with a finite estimate
  and standard error", as metacont and metamean with every sd 0: the existing design choice).

### c. metamean with an sd of 0

- MRAW and MLN: seTE NA, weight 0, k = 4, R's note (as before). Now seTE NaN here (was 0).
- Seen in passing (not asked): **MLN with a negative mean: TE NA and seTE NA** in R; rStats.js gives TE NaN and a
  negative seTE (sd / (sqrt(n) mean)); the study has no weight either way (the pooling is the same). Not changed;
  reported.

### d. metacont ROM with a negative ratio of means

- A negative mean in either group: TE NA and **seTE NA**, weight 0, `NaNs produced`. Now seTE NaN here.
- Both means negative (a positive ratio): TE and seTE finite, the study pooled, no warning (as rStats.js, whose
  hypot takes the absolute values).

### e. one study with weight

- metagen with one study (classic and HK), metagen with two studies one with seTE 0, metacont with four of five sds 0,
  metabin with two double-zero tables of three: **seTE.predict, lower.predict, upper.predict and df.predict all NA**.
- Two studies: df.predict 1 and the interval (finite).

Now metaCore gives seTE.predict and df.predict NaN with one study (and so the interval).

## 2. rmaGlmm's inner glm fits (check134-meta2-b.R, .json)

Which inputs make rStats.js's inner glm fits warn (a scratch vitest, deleted): a table with a zero cell or with all
events (OR, UM.FS and CM.AL), a single group with 0 or n events (PLO), a zero count (IRLN, IRR): glm's
`glm.fit: the linear predictor was still changing at convergence: the data may be separated (no finite maximum
likelihood estimates)` and `glm.fit: fitted probabilities numerically 0 or 1 occurred`. UM.RS stops in glmer for
these data (rStats.js's error, unchanged). The same cases in R, with every warning in order (not made unique):

- check134-meta2-b (exit 0): the seven data sets x UM.FS, UM.RS, CM.AL, CM.EL x ML, EE, and plain tables. **No glm
  warning anywhere.** The only warnings are glmer's (UM.RS: `Not possible to fit RE/ME model='UM.RS' with nAGQ > 1 ...`,
  lme4's gradient and Hessian warnings) and an error of CM.EL ML (nlminb) for orZero and the plain tables. The
  estimates of UM.FS, CM.AL, CM.EL (where both run) agree with rStats.js within 2.1e-5 (R's optimisers stop short).
- So is R's glm silent on these models, or does rma.glmm hide its warnings? check134-meta2-c (exit 0): R's `glm` with
  its defaults on the equal-effects and saturated models of orZero, ploZero and irlnZero: **no warning** either
  (the separated coefficient stops at -24.4, -25.8, -26.9, where the fitted probability is above glm's 10 eps). And
  rma.glmm on single groups with almost no events, very large counts, and tables with no events in one group: no
  warning.
- check134-meta2-d (exit 0): the same glm fits with rStats.js's settings for these inner fits (epsilon 1e-12,
  maxit 200): R's glm then gives `glm.fit: fitted probabilities numerically 0 or 1 occurred` (binomial; none for
  Poisson). rStats.js's glm gives that one and its own `glm.fit: the linear predictor was still changing at
  convergence: the data may be separated ...` (not an R warning; with glm's default settings it is rStats.js's only
  warning, where R gives none).

Conclusion: R's rma.glmm gives no warning of glm on any of these inputs; the warnings of rStats.js's inner glm fits
come from the tighter settings it uses for precise values and from its own separation warning. Adding them to
rmaGlmm's result would add warnings R does not give, so **g was not carried out**: rmaGlmm keeps leaving them out (a
comment says why, and test/resultWarnings134c.test.ts checks R's empty warnings on 29 settings). Reported for the
owner's decision.

## 3. mediate (no R run)

mediate's result now starts with the warnings of the two models (each once), then its own; the models' are not
passed to the handler again (`reported("mediate", result, modelM, modelY)`), as the other causal functions since
group C2. R's mediate is given fitted models, whose warnings R printed when they were fitted; this is the library's
convention for functions given fits, so no R run was needed.

## 4. The oracle

oracle/meta134.R gained sections 6 (metacum / metainf on MH, Peto and metainc MH, with R's `control` so that REML
goes to the maximum) and 7 (b-e), test/fixtures/meta134.json regenerated (`npm run oracle -- meta134`).

`npm run oracle -- meta134` exit 0 (amd64). The sections 1-5 of the fixture are unchanged (compared with the copy
before the run); sections 6 and 7 are new. test/meta134.test.ts passes at 1e-8 (also the REML rows of section 6, with
R's `control`).
