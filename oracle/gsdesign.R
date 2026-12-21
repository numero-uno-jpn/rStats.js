# oracle-memory: 1g
source("/oracle/_htest.R")

# clinfun's group sequential designs (fixture gsdesign, 1.35.0): gsdesign.normal, gsdesign.binomial, gsdesign.survival.
# See oracle/samplesize-behaviour.md (1.35.0) and experiments/feat135-diag2-log.md. Written from clinfun's help page and
# its output only (no R or package code was read).
#
# Arguments: fn ("normal", "binomial", "survival"), ifrac, and where given delta, sd, pC, pE, hazRatio, r, sigLevel,
# power, deltaEb, deltaFb, alternative, pooledVariance, CPS.
# Expected: effbdry, futbdry (when requested), sample.size or num.events, as clinfun returns them. clinfun's crossing
# probabilities come from mvtnorm's randomised pmvnorm (tolerance 1e-5) and its roots from a loose uniroot: for three
# or more looks the boundaries vary between runs in the fourth digit (seed fixed here), for two looks they are about
# 1e-6 from the roots.
# Reference (refKind "miwa"): the same call with mvtnorm's deterministic Miwa algorithm (steps 4097) passed through
# "...": still limited by clinfun's root tolerance.

suppressPackageStartupMessages({ library(clinfun); library(mvtnorm) })

set.seed(20261203)
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)

add(fn = "normal", ifrac = 1, delta = 0.5)
add(fn = "normal", ifrac = c(0.5, 1), delta = 0.5)
add(fn = "normal", ifrac = c(0.5, 1), delta = 0.5, alternative = "one.sided")
add(fn = "normal", ifrac = c(0.5, 1), delta = 0.5, deltaEb = 0)
add(fn = "normal", ifrac = c(0.5, 1), delta = 0.5, deltaFb = 0.5)
add(fn = "normal", ifrac = c(0.5, 1), delta = 0.5, deltaFb = 0.5, alternative = "one.sided")
add(fn = "normal", ifrac = c(0.4, 1), delta = -1, sd = 3, r = 2, power = 0.9, sigLevel = 0.01)
add(fn = "normal", ifrac = c(1/3, 2/3, 1), delta = 0.5, deltaEb = 0)
add(fn = "normal", ifrac = c(0.3, 0.6, 1), delta = 0.5, deltaEb = 0.25)
add(fn = "normal", ifrac = c(0.5, 0.75, 1), delta = 0.5, deltaFb = 0.5)
add(fn = "normal", ifrac = c(0.5, 0.75, 1), delta = 0.5, deltaFb = 0.5, alternative = "one.sided")
add(fn = "normal", ifrac = c(0.5, 0.75, 1), delta = 0.5, deltaFb = 0, alternative = "one.sided")
add(fn = "normal", ifrac = 1:4 / 4, delta = 0.25, deltaFb = 0.5)
add(fn = "normal", ifrac = 1:4 / 4, delta = 0.25, sigLevel = 0.025, alternative = "one.sided", deltaFb = 0.5)
add(fn = "normal", ifrac = 1:5 / 5, delta = 0.5)
add(fn = "binomial", ifrac = c(0.5, 1), pC = 0.3, pE = 0.5)
add(fn = "binomial", ifrac = c(0.5, 1), pC = 0.3, pE = 0.5, CPS = FALSE)
add(fn = "binomial", ifrac = c(0.5, 1), pC = 0.3, pE = 0.5, pooledVariance = TRUE)
add(fn = "binomial", ifrac = c(0.5, 1), pC = 0.3, pE = 0.5, r = 2)
add(fn = "binomial", ifrac = c(0.5, 1), pC = 0.3, pE = 0.5, r = 2, pooledVariance = TRUE, CPS = FALSE)
add(fn = "binomial", ifrac = 1, pC = 0.6, pE = 0.4, r = 0.5)
add(fn = "binomial", ifrac = c(1/3, 2/3, 1), pC = 0.3, pE = 0.5, r = 2, sigLevel = 0.025, alternative = "one.sided")
add(fn = "survival", ifrac = c(0.5, 1), hazRatio = 1.5)
add(fn = "survival", ifrac = 1, hazRatio = 1.5, r = 3)
add(fn = "survival", ifrac = c(0.4, 0.7, 1), hazRatio = 0.7, r = 2)
add(fn = "survival", ifrac = c(0.4, 0.7, 1), hazRatio = 0.7, r = 2, alternative = "one.sided", sigLevel = 0.025)

call_gsd <- function(a, miwa = FALSE) {
  args <- list(ifrac = a$ifrac, r = a$r, sig.level = a$sigLevel, power = a$power, delta.eb = a$deltaEb,
               delta.fb = a$deltaFb, alternative = a$alternative)
  if (miwa) args$algorithm <- Miwa(steps = 4097)
  if (a$fn == "normal") call_with(function(...) gsdesign.normal(...), c(args, list(delta = a$delta, sd = a$sd)))
  else if (a$fn == "binomial") call_with(function(...) gsdesign.binomial(...),
                                         c(args, list(pC = a$pC, pE = a$pE, pooled.variance = a$pooledVariance, CPS = a$CPS)))
  else call_with(function(...) gsdesign.survival(...), c(args, list(haz.ratio = a$hazRatio)))
}
fields <- function(r) {
  out <- list(effbdry = I(num2str(r$effbdry)))
  if (!is.null(r$futbdry)) out$futbdry <- I(num2str(r$futbdry))
  if (!is.null(r$sample.size)) out$sample.size <- num2str(r$sample.size)
  if (!is.null(r$num.events)) out$num.events <- num2str(r$num.events)
  out
}
write_htest_fixture("gsdesign", cases, function(a) fields(call_gsd(a)),
  function(a) c(list(refKind = "miwa"), fields(call_gsd(a, TRUE))), warnings = TRUE)
