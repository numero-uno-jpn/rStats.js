# 1.35.0 mixed models: the record of the experiments (time order, the misses included)

Session of 2026-12-03 (the user away; decisions as recommended, in oracle/mixedconfint-behaviour.md and
oracle/mixedsimulate-behaviour.md, "1.35.0"). R 4.6.2, lme4 2.0-6, Matrix 1.7-6; the random-number experiments on
x86_64 R (`rstats-oracle-amd64:4.6.2`). Only public functions, help pages and papers; no R, lme4 or boot source.

## 1. The help pages

`feat135-mixed-help.R`: bootMer, confint.merMod, simulate.merMod, profile-methods; `feat135-mixed-help2.R`: boot.ci,
norm.ci (boot is not an allowed package for `library()`, but its help prints). What they settled: confint's `boot.type`
is `c("perc", "basic", "norm")` ("stud" and "bca" unavailable), `nsim = 500`, `boot.scale`; bootMer's `type =
"semiparametric"` is "only partially implemented"; boot.ci uses "interpolation on the normal quantile scale when a
non-integer order statistic is required" and warns when the smallest or largest is used; simulate's `newparams` is a
list of `beta`, `theta` (or `par`) and `sigma`; `allow.new.levels` sets new levels to the population mode.

## 2. Profiles of nAGQ > 1 fits

- `oracle/mixedprofileagq.R` (R's default profile, no `maxpts`). First comparison with rStats.js (the profile centred
  at R's estimates): differences up to 1.7e-4 relative, the nAGQ = 1 case too. Not rounding.
- probe1, first version: the deviance function by `glmer(devFunOnly = TRUE)` to minimise the nuisance parameters at
  each endpoint. Refused by `scripts/r-experiment-check.mjs` ('devFunOnly' is not allowed). Rewritten with offset
  refits (the fixed effect held by an offset, bobyqa with rhoend 1e-12): at the Bernoulli nAGQ = 3 fit's x endpoints
  ζ(R) = −1.960003 / 1.959937, ζ(rStats.js) = −1.9599626 / 1.9599631 (target 1.959964). R's are off.
- probe2 (cbpp, period2's upper endpoint): nAGQ 25 and 5 ζ(rStats.js) = 1.9599640 / 1.9599640, R's 1.9599636 /
  1.9599638; nAGQ 1 ζ(R) = 1.960189, ζ(rStats.js) = 1.959949: R's largest error, and rStats.js's 1.5e-5 off too.
- Test: tolerance 2e-4 against R (NEW-mixed-1, R interpolates its profile table), and rStats.js's ζ by its own offset
  refits (glmer, an exact optimum) to 1e-6.

## 3. The bootstrap

- `feat135-mixed-boot1.R`: bootMer(nsim, seed) = simulate(nsim, seed) + refit of each column (values identical, RNG
  state identical), for lmer and glmer; confint's `seed` goes through `...`; Davison & Hinkley's eq. (5.8) written in R
  reproduces confint's perc, basic and norm intervals to the last digit (Dyestuff, nsim 50).
- `oracle/mixedboot.R`, first version (default control): rStats.js's replicates differ from R's by 1e-5 to 3e-4
  relative, and the third cbpp replicate by 8% (period4 −1.0896 / −1.1759). cbpp-probe1: R's response there has 13
  successes in period 4, rStats.js's 12 — one binomial count flipped because the fits' means differ (lme4's Laplace
  optimum is 3e-4 off, D0555). Not a stream error.
- Second version: the fits with bobyqa and rhoend 1e-12 (refit keeps the control), R's estimates recorded, the test
  simulates from them (as oracle/mixedsimulate.R's test). lmer and nAGQ > 1: within 4e-7; Laplace glmer: 3e-4.
- R = 39 at the 95% level: R warns "extreme order statistics used as endpoints" although (R + 1)α = 1 is an integer:
  the warning is for an order statistic 1 or R used alone (the first rule, k outside 1..R−1 for non-integers only,
  missed it).
- level 1.1: R gives the smallest replicate, NA beyond the largest, "NaNs produced". Followed.
- Gamma (inverse link): 3 of 5 rStats.js refits failed "PIRLS loop resulted in NaN value". gamma-probe1: lme4's glmer
  fails identically on that response (rStats.js's simulation). gamma-probe2: R's own simulations, glmer from scratch:
  3 of 5 fail — but bootMer's refits succeed: refit starts from the fit's estimates without glmer's initial PIRLS at
  θ = 1. rStats.js's refit made the same (`glmerFrom`, internal): 1 failure left.
- With the tight control and R's estimates: R's 4th Gamma replicate fails ("some bootstrap runs failed (1/5)"),
  rStats.js fits it (NEW-mixed-3); rStats.js's 5th fails "the minimisation of the deviance did not converge", also when
  started from lme4's estimate of that replicate (BUG-mixed-1, below); lme4 fits θ 0.1243.
- R's `.sig01` interval of the Gamma case is not that of R's bootMer column of θ: it is that of θσ (checked from R's
  own replicates to 1e-13). VarCorr reports θ for glmer, and simulate draws b = Λ_θ u: NEW-mixed-2, rStats.js keeps θ.
- R's warning "some bootstrap runs failed (k/nsim)" (bootMer and confint): first left out as not observed, then seen
  in the fixture and added.

### BUG-mixed-1 (rStats.js): a Gamma refit that does not converge

`glmer("y ~ x + (1 | g)", data, { family: "Gamma" })` started from θ 0.046173, β (0.38051, −0.10566) (and from lme4's
optimum θ 0.12431, β (0.44025, −0.13642)) throws "glmer: the minimisation of the deviance did not converge"; lme4's
refit gives θ 0.12431. Data: g = k1..k6 (5 each), x = −0.984 −0.071 1.059 1.111 −1.191 0.811 −1.261 0.052 −0.631 0.471
−0.434 1.745 −0.265 −0.415 0.116 −0.64 −0.749 2.012 0.515 −0.693 −1.227 0.529 1.996 0.22 0.242 −0.153 0.184 0.788
−0.555 −0.632, y = 0.9547746915545168 2.8967723813861657 3.957849514977427 5.651964108537642 0.8016149274334939
0.6641808709695947 2.210730581705278 1.0125687143712183 0.9312662031950768 2.4836207520741915 4.062144312044275
5.786371307775129 3.0090830101480046 2.9492284514971847 4.131158916604531 1.6075535723996521 0.9189996164075016
7.8069826416039945 4.5963068675438095 2.0703912604257426 1.7302764574291063 1.9905001499822224 6.591812641263449
3.0404969451425368 1.7801226836892752 1.5902355310372247 1.5554484305156184 3.4702536651287814 2.132194021156586
2.222896126793798. A glmer from scratch fails earlier (lme4's initial PIRLS, as lme4's glmer). Not investigated further
(the minimisation of glmer, outside this work).

## 4. Inverse Gaussian responses

statmod is neither installed in the oracle image nor allowed; SuppDists is installed but not allowed. The generator is
Michael, Schucany & Haas (1976), the n normals of a call then the n uniforms; checked by construction (the textbook
roots from the same normals and uniforms, the RNG state) and by the distribution (Kolmogorov-Smirnov distance and the
mean against the closed-form CDF, 20000 draws for five (μ, λ)). The fixture's inverse Gaussian case (R's error after
drawing the random effects): the state after the random effects equals R's.

## 5. simulate's newdata, newparams, allow.new.levels

- `feat135-mixed-sim1.R`: newparams with re.form NA reconstructed exactly; with re.form NULL neither the fitted b̂
  (19.5 off) matched; newdata draws effects only for newdata's levels (the fit's 18 levels: 104 off; newdata's 3:
  5.7e-14); a new level needs allow.new.levels also with re.form NA; cbpp with newdata of other sizes: R's warnings
  and a mismatch (sizes from newdata: FALSE).
- `feat135-mixed-sim2.R`: (a) three hypotheses for the conditioned effects with newparams: the modes recomputed at the
  new parameters (13.9 off), Λ_new ũ with σ (26.4 off), Λ(θ_new) Λ(θ̂)⁻¹ b̂ (3.6e-14): the spherical modes are kept;
  glmer θ_new/θ̂ b̂ (1.9e-16). (b) Penicillin, newdata's levels out of order: sorted, plate first (3.6e-15); the order of
  appearance and sample first do not match. (c) cbpp, newdata of the fit's 56 rows with sizes + 5: R's pairs add up to
  the fit's sizes (NEW-mixed-4).
- `oracle/mixedsimulatenew.R`: 29 calls (lmer, two-term lmer, cbpp, Poisson with a new level and a missing group,
  Bernoulli, Gamma newparams); all matched on the first run, values and RNG state.

## 6. Edge cases and speed

- `feat135-mixed-edge1.R`: nsim 1 → NA intervals, no warning; nsim 0 → "(nsim <- as.integer(nsim[1])) > 0 is not
  TRUE"; nsim 2.7 → 2; newdata of 0 rows → "Invalid grouping factor specification, Batch"; newparams sigma 0 → the
  fixed part; a failing FUN → NA rows, bootFail, "some bootstrap runs failed (2/6)". Followed (rStats.js had given
  values for one replicate and its own message for nsim 0).
- Scale invariance test of the nAGQ = 7 profile with x times 1e150: `.sig01`'s interval NaN. The profile's finite
  differences (steps of 1e-4) were far from β's scale: β is now minimised in units of its standard error; then the
  analytic gradient of the deviance replaced the finite differences (cbpp: 29 s → 2.7 s at nAGQ 1, 42 s → 4.4 s at
  nAGQ 5). probe3: R's offset refits of the Laplace fit give ζ 1.95995 at both the old and the new endpoint (lme4's
  Laplace deviance is inexact, D0555); rStats.js's own refits give ζ = ±z to 1e-8 at the new endpoints.
- Speed (this Mac, other tests running): confintLmer boot nsim 500 on sleepstudy 3.9 s; confintGlmer boot nsim 500 on
  cbpp 24 s; simulateLmer with 500 newdata rows × 100 replicates 0.06 s; confintLmer boot nsim 50 with 2000 rows and
  400 groups 1.7 s. (R: Dyestuff nsim 50 2.9 s under x86_64 emulation.)
