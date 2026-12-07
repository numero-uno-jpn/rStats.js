# check1351-emmixed-mixedprobe3 (1.35.1 P1): confint(method = "boot") without seed against bootMer from the same state
# (fuzz1351-mixed-new case 248: the replicates of bootMer after set.seed(295237) are rStats.js's, yet R's confint
# interval differs; with seed given (case 174) they agree). The stream's position after each call (.Random.seed[2]),
# and the interval from bootMer's replicates (percentile, as boot.ci type perc). Public calls only.
suppressPackageStartupMessages(library(lme4))
TIGHT <- lmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
options(digits = 15)
D <- data.frame(y = c(6.886, 4.7, 5.959, 3.322, 4.533, 5.244, 5.388, 3.975, 6.298, 5.526, 5.296, 4.856, 6.299, 5.461, 5.698, 5.307, 5.867, 2.426, 4.865, 4.091, 6.612, 6.543, 4.577, 6.551, 5.86, 6.34, 4.039, 4.036, 6.587, 4.854, 5.185, 5.274, 4.442, 6.241, 6.083, 6.545, 5.721, 2.716, 3.774, 4.549, 8.109, 5.878, 5.421, 5.942, 3.291, 5.056, 5.983, 3.939, 4.804, 5.612, 4.633, 5.035, 6.023, 5.471, 5.604, 5.905, 5.482, 5.199, 4.718), x = c(100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000, 100000000), S = c("s01", "s01", "s01", "s01", "s01", "s02", "s02", "s02", "s02", "s02", "s02", "s02", "s03", "s03", "s03", "s03", "s03", "s04", "s04", "s04", "s04", "s04", "s05", "s05", "s05", "s06", "s06", "s06", "s06", "s07", "s07", "s07", "s07", "s07", "s07", "s07", "s07", "s08", "s08", "s08", "s08", "s09", "s09", "s09", "s10", "s10", "s10", "s10", "s10", "s10", "s11", "s11", "s12", "s12", "s12", "s12", "s12", "s12", "s12"))
fit <- lmer(y ~ x + (1 | S), data = D, REML = FALSE, control = TIGHT)
st <- function(f) c(getME(f, "theta"), sigma(f), fixef(f))
set.seed(295237); ci <- suppressWarnings(confint(fit, method = "boot", nsim = 10, level = 0.5, parm = c(1, 3), oldNames = FALSE))
cat("confint, no seed:\n"); print(ci); cat("position after", .Random.seed[2], "\n")
set.seed(295237); b <- suppressWarnings(bootMer(fit, st, nsim = 10)); cat("bootMer position after", .Random.seed[2], "\n")
print(b$t)
set.seed(295237); s1 <- simulate(fit, nsim = 10); cat("simulate position after", .Random.seed[2], "\n")
ci2 <- suppressWarnings(confint(fit, method = "boot", nsim = 10, level = 0.5, parm = c(1, 3), seed = 295237))
cat("confint, seed 295237:\n"); print(ci2)
for (skip in 1:3) {
  set.seed(295237); invisible(runif(skip))
  b2 <- suppressWarnings(bootMer(fit, st, nsim = 10))
  q <- apply(b2$t, 2, quantile, probs = c(0.25, 0.75), type = 6)
  cat("bootMer after runif(", skip, ") quantiles of theta and (Intercept):", q[, 1], q[, 3], "\n")
}
q <- apply(b$t, 2, quantile, probs = c(0.25, 0.75), type = 6)
cat("bootMer no skip quantiles of theta and (Intercept):", q[, 1], q[, 3], "\n")
