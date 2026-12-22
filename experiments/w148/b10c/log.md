# B10c (d, p and q functions: recycling of parameters) log, 1.48.0

## Decisions and results
- Item 1: 77 d/p/q functions in src/distributions (26 families x 3, minus 1) recycle vector parameters. Design: src/internal/recycle.ts `recycleDpq`;
  each function became two overloads (the original, then a hidden one with `RecycledParam` parameters / `Recycled<Options>` and result
  `RecycledOut<T>`) plus a thin implementation that calls the old body (renamed `<name>Scalar`). Without a vector parameter the call goes
  straight to the old body, so numbers-only calls are bit-identical and keep their types (the first overload is the old signature). With a
  vector parameter each element goes through the scalar function. Applied by a script (not kept; the diff is mechanical).
- R rule checked (experiments 01): result length = longest, shorter repeated, any length 0 gives numeric(0), NA elements stay NA, no warning.
  logical options are not recycled.
- Item 2: types exported from entries/distributions.ts; one TSDoc sentence in each function pointing to `RecycledParam` (rule written once there).
  `@hidden` on the second overload keeps one signature in TypeDoc (docs/ja/api keys unchanged).
- Item 3: fixture drecycle (oracle/drecycle.R, test/drecycle.test.ts): 67 R cases over normal, gamma, beta, t/chisq/F with ncp, unif, exp,
  lnorm, weibull, cauchy, logis, tukey, binom, pois, geom, nbinom (prob and mu), hyper, signrank, wilcox; empty, length 1, NA, NaN. Plus a test that
  every one of the 77 functions (incl. the extension distributions, not in R) equals its element-by-element scalar calls.
  R's recycled values equal R's scalar values (experiment 02); three cases need a looser tolerance because rStats.js's scalar functions differ
  from R's by their own algorithms there (pbeta ncp 7e-11, ptukey 3e-12, qtukey 4e-8): not the recycling.
- Coverage ledger: functions/options/values 0. The machine now sees the numeric options as number | vector (a new level "given"), so the 86 numeric
  option factors of distributions.json are marked "edited" (levels as before). exempt.json: none needed (no new function or option).
- Differences DB: D0612 rewritten (only the vector n of the r functions remains). No new D.
- Numbers: api-ja-extract total 12577, untranslated 380, stale 178 (docs/ja/api reverted); r-index: no change.

## 判断待ち
- Overload 2 returns `number[]` for a numeric x with vector parameters; a variable typed `number | number[]` that is a number at run time gets a
  number although typed `number[]` (the other choice: return type `number | number[]`, annoying for the usual case). Left as is.
- A Float64Array result only when x is a Float64Array (parameters as Float64Array with a numeric x give number[]).

## 残り
- rStats-CS contract (result descriptions of d/p/q: now may be vectors from vector parameters), no demo example (no new export), ja: [ja-todo] in D0612 only.
- pgrubbs/qgrubbs (htest) are not included (n is a sample size there).
- Whole test: see the last line.

## Whole test (first run, 2 failures, both fixed)
- test/unknownOptions.test.ts: the generated check (option-keys.mjs --write) moved from the old body to the new wrapper (26 files); written.
- test/thresholds.test.ts: line numbers of src/distributions anchors shifted by the overloads; mapped by the diff (186 numbers), anchors unchanged.
- Whole test after the last commit: 1206 files passed, 14416 tests passed, 0 failed.
