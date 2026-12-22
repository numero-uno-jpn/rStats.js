# B1 (distributions and random numbers) log, 1.48.0

## Decisions and results
- Item 1 (D0612): the 24 `r` functions recycle vector parameters (src/random/common.ts recycleDraws; draws one after another through the scalar
  function, so numbers give the same bits; rt/rf/rbeta with `ncp` and vectors draw all the normal / chi-squared variates first as R's R code does).
  Compared with R: fixture rrecycle (oracle/rrecycle.R, test/rrecycle.test.ts, 30 cases incl. empty and NaN parameters); the extension
  distributions (rinvgamma ...) only against themselves. d/p/q recycling NOT done (see 残り).
- Item 2 (D0613): Wichmann-Hill, Marsaglia-Multicarry, Super-Duper, Knuth-TAOCP (1997), Knuth-TAOCP-2002 and normal Box-Muller,
  Kinderman-Ramage in src/random/kinds.ts and rng.ts; all matched R's runif/rnorm and .Random.seed at the first try, except Super-Duper (roles of
  the two seeds swapped: the first is the shift register, the second the odd congruential). Fixture rngKinds (oracle/rngKinds.R,
  test/rngKinds.test.ts, 102 cases). Box-Muller's last digit differs from R's in 2 of 7 values (libm sin/cos), tolerance 1e-13. Ahrens-Dieter not
  done (its tables of the 1973 paper are needed). Experiments 01.
- Item 3 (D0899): psmirnov/qsmirnov simulate and B, qsmirnov exact = FALSE (experiments 02, 03): the simulated lower tail is the share of
  B rsmirnov statistics below q - 1e-7 (integer scale), the upper is 1 - lower, one simulation per call; qsmirnov inverts it on the lattice
  values. simulate wins over exact. Fixture smirnovSim (oracle/smirnovSim.R, test/smirnovSim.test.ts, 20 cases).
- Item 4 (W8): rnegbin, simulateLm, simulateGlm (lm, glm gaussian/poisson/binomial, glm.nb). Experiments 04, 05; fixture simulateFit (oracle/simulateFit.R,
  test/simulateFit.test.ts, 18 cases). R's gaussian simulate uses the prior weights (not the working weights) for a log link.
- The coverage ledger: functions/options/values 0 (exempt.json items for rnegbin, psmirnov/qsmirnov options, RNGkind values; factors of the
  changed functions rewritten with scripts/fuzz-factors-keep.py). Demo examples rnegbin, simulate-lm, simulate-glm with R results.
- Differences DB: D0612, D0613, D0899 rewritten, D1588, D1589 added.
- Numbers: api-ja-extract total 12569 entries, 372 untranslated, 95 stale (docs/ja/api reverted); r-index run, docs/ja/r-functions.json 3 stubs.

## 判断待ち
- simulateGlm returns proportions for a two-column binomial response (R: the two columns); the other choice is a pair of arrays. Left as the
  simple one (D1589).
- rnegbin has no default mu and theta (R's are `mu = n`, `theta = runif(n)`, almost never meant).
- simulate takes precedence over exact in psmirnov (a case of the fixture: exact = FALSE with simulate = TRUE equals simulate alone).

## 残り
- d/p/q recycling (86 functions in src/distributions, mostly `vectorize(x, f)`; needs a typed `RecycledResult<T, P>` for every signature and the options
  types NormalOptions etc., which other code uses): about a day. A vector n of the r functions is not done either.
- Ahrens-Dieter normal kind (the paper's tables), user-supplied (excluded); R's warning of Marsaglia-Multicarry not emitted.
- simulate for the Gamma / inverse Gaussian families (gamma.shape), a two-column binomial response as a matrix, nls/other fits' simulate, simulate with newdata.
- ja: [ja-todo] in D0612, D0613, D0899, D1588, D1589, the three demo titles, 3 docs/ja/r-functions.json entries. docs/ja/api not regenerated.
- rStats-CS contract (result field descriptions for simulateLm/simulateGlm/RNGkind normalKind), 8 format dictionaries (no new table labels), warning catalogue.
- test/wilcoxDigitsRank.test.ts(28,11) has a type error under tsc (not from B1; from B2).
