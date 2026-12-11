# issue: none
# oracle-platform: amd64
# The R results of the analysis guide's fifteenth chapter, "Sample size and power" (docs/guide/15-sample-size.md and
# docs/ja/guide/15-sample-size.md, 1.44.0), for test/fixtures/guide15.json: every number the chapter shows, which
# test/guide15.test.ts compares with rStats.js. TrialSize and WebPower are only in the amd64 image. The selection
# design has no R function: its reference is a brute force over every outcome (dbinom), as in oracle/ssize144.R.
suppressPackageStartupMessages({ library(jsonlite); library(TrialSize); library(WebPower); library(pwr); library(clinfun); library(powerSurvEpi) })
out <- list(R = R.version.string, arch = R.version$arch)

# 1. two means: the noncentral t (power.t.test) and the normal approximation (TrialSize, Chow et al.)
out$powerT <- power.t.test(delta = 0.5, sd = 1, power = 0.8)$n
out$powerTPower <- power.t.test(n = 50, delta = 0.5, sd = 1)$power
out$meanEq <- TwoSampleMean.Equality(0.05, 0.2, 1, 1, 0.5)
out$meanEqK2 <- TwoSampleMean.Equality(0.05, 0.2, 1, 2, 0.5)
out$meanNis <- TwoSampleMean.NIS(0.05, 0.2, 1, 1, -0.3, 0)
out$meanEqv <- TwoSampleMean.Equivalence(0.05, 0.2, 1, 1, 0.3, 0)

# 2. two proportions
out$propTest <- power.prop.test(p1 = 0.65, p2 = 0.85, power = 0.8)$n
out$pwr2p <- pwr.2p.test(h = ES.h(0.65, 0.85), power = 0.8)$n
out$propEq <- TwoSampleProportion.Equality(0.05, 0.2, 0.65, 0.85, 1)
out$propNis <- TwoSampleProportion.NIS(0.05, 0.2, 0.85, 0.85, 1, 0, -0.1)

# 3. paired proportions (McNemar): p10 = 0.5, p01 = 0.2
out$mcnemar <- McNemar.Test(0.05, 0.2, 0.2 / 0.5, 0.7)

# 4. survival: exponential hazards 1 and 2, accrual 1, total 3; uniform entry (gamma = 0, which TrialSize itself
# cannot take: NaN) from the closed form (Chow et al. sec. 7.2), and TrialSize at gamma = 1e-6 next to it
s2 <- function(l, T, T0) l^2 / (1 - (exp(-l * (T - T0)) - exp(-l * T)) / (l * T0))
out$survUniform <- (qnorm(0.975) + qnorm(0.8))^2 * (s2(1, 3, 1) + s2(2, 3, 1)) / (2 - 1)^2
out$survTrialSize <- suppressWarnings(TwoSampleSurvival.Equality(0.05, 0.2, 1, 2, 1, 3, 1, 1e-6))
out$survGammaZero <- suppressWarnings(TwoSampleSurvival.Equality(0.05, 0.2, 1, 2, 1, 3, 1, 0))
out$coxEq <- Cox.Equality(0.05, 0.2, log(2), 0.5, 0.8)
out$coxNis <- Cox.NIS(0.05, 0.2, 0, 0.5, 0.8, -0.2)
out$powerCT <- powerCT.default(nE = 150, nC = 150, pE = 0.5, pC = 0.6, RR = 0.7, alpha = 0.05)

# 5. correlation and repeated measures
out$wpCor <- wp.correlation(r = 0.3, power = 0.8)$n
out$pwrR <- pwr.r.test(r = 0.3, power = 0.8)$n
out$wpCorPower <- wp.correlation(n = 50, r = 0.3)$power
out$rmanova <- wp.rmanova(ng = 1, nm = 4, f = 0.25, nscor = 0.8, power = 0.8, type = 1)$n

# 6. phase II: Simon's two-stage designs, and the selection design (brute force, k = 3 arms)
ph <- ph2simon(0.2, 0.4, 0.05, 0.2)
out$simon <- list(minimax = unname(ph$out[1, ]), optimal = unname(ph$out[which.min(ph$out[, 5]), ]))
correct <- function(n, p, D, k) {
  x <- 0:n; fb <- dbinom(x, n, p + D); fo <- dbinom(x, n, p); Fo <- c(0, cumsum(fo))[seq_along(x)]
  tot <- 0
  for (i in seq_along(x)) for (j in 0:(k - 1)) tot <- tot + fb[i] * choose(k - 1, j) * fo[i]^j * Fo[i]^(k - 1 - j) / (j + 1)
  tot
}
n <- 1
while (correct(n, 0.2, 0.15, 3) < 0.9) n <- n + 1
out$selection <- list(n = n, probability = correct(n, 0.2, 0.15, 3), below = correct(n - 1, 0.2, 0.15, 3))

writeLines(toJSON(out, digits = NA, auto_unbox = TRUE, pretty = TRUE), "/out/guide15.json")
