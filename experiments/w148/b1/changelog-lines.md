## Added
- The `r` functions recycle their distribution parameters as R does: `rnorm(6, { mean: [0, 10, 100] })`, `rbinom(6, [5, 20, 100], [0.1, 0.5])`, also `runif`, `rexp`, `rlnorm`, `rlogis`, `rcauchy`, `rweibull`, `rgamma`, `rchisq`, `rt`, `rf`, `rbeta` (also with `ncp`), `rpois`, `rgeom`, `rnbinom`, `rhyper`, `rsignrank`, `rwilcox` and `rinvgamma`, `rkumar`, `rpareto`, `rtriang`, `rlaplace`, `rarcsine`. Draw `i` uses element `i` modulo each length, one draw after another, so the stream is R's; an empty array gives `NaN`. Calls with numbers give the same bits as before (D0612).
- `RNGkind({ kind })` accepts `"Wichmann-Hill"`, `"Marsaglia-Multicarry"`, `"Super-Duper"`, `"Knuth-TAOCP"` and `"Knuth-TAOCP-2002"`, and the new `normalKind` option `"Box-Muller"`, `"Kinderman-Ramage"` (and `"Inversion"`, the default): `set.seed(seed, kind, normal.kind)` is `RNGkind({ kind, normalKind })` then `setSeed(seed)`. `getRandomSeed()` and `setRandomSeed()` carry the new kinds (the code of `.Random.seed[1]` includes the normal kind; 102 integers for the Knuth generators). Types `NormalKindName` and the wider `RNGKindName` (D0613).
- `psmirnov` and `qsmirnov`: `simulate` and `B` (Monte Carlo, drawn as `rsmirnov` does; the simulated tail counts the statistics below `q` less 1e-7 on the scale of m n D, as R), and `qsmirnov`: `exact: false` (the limiting distribution on the lattice values) (D0899).
- `rnegbin(n, mu, theta)` (MASS's `rnegbin`): a Poisson variate with a gamma distributed mean, all the gamma variates drawn first (D1588: no defaults for `mu` and `theta`).
- `simulateLm(fit)` and `simulateGlm(fit)` (R's `simulate()` of an `lm`, a `glm` and a `glm.nb` fit; also in `/regression`): `nsim`, `seed` (the state before the call is restored). Gaussian, Poisson, binomial and negative binomial families; weights as R (D1589: no Gamma, inverse Gaussian or quasi families, proportions for a two-column response).

## Changed
- The distribution parameters of the `r` functions have the type `number | readonly number[] | Float64Array` (a number gives the same result and bits as before).
- `RNGkind()` returns the normal kind in effect (it was always `"Inversion"`).

## Fixed
- (none)

## Differences
- D0612, D0613, D0899 rewritten (what is still left out: recycling in the `d`, `p`, `q` functions, a vector `n`, the Ahrens-Dieter and user-supplied kinds); D1588 (`rnegbin` has no defaults); D1589 (`simulateGlm`'s families).

## Warnings (to catalogue in P9)
- "ignoring prior weights" (simulateGlm, a Poisson or negative binomial fit with prior weights other than 1; returned in the result's `warnings`; src/models/simulateFit.ts)
- Not emitted (R warns): "RNGkind: Marsaglia-Multicarry has poor statistical properties" and the Kinderman-Ramage with Marsaglia-Multicarry notice (src/random/rng.ts).
