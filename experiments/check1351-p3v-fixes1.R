# 1.35.1 P3v: R's values for the regression tests of test/check1351Fixes-p3v.test.ts (experiments/check1351-p3v-log.md).
# Run: Rscript --vanilla - < experiments/check1351-p3v-fixes1.R
suppressPackageStartupMessages({ library(jsonlite); library(effectsize); library(TOSTER) })
rec <- function(expr) {
  w <- character(0)
  m <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") },
    message = function(e) { m <<- c(m, sub("\n$", "", conditionMessage(e))); invokeRestart("muffleMessage") })
  list(value = if (is.data.frame(v)) as.list(v) else v, warnings = I(w), messages = I(m))
}
out <- list()
# constant samples with an interval
out$d_const_two <- rec(cohens_d(c(5, 5, 5), mu = 4))
out$d_const_less <- rec(cohens_d(c(5, 5, 5), mu = 4, alternative = "less"))
out$d_const_greater <- rec(cohens_d(c(5, 5, 5), c(3, 3, 3), alternative = "greater"))
out$g_const <- rec(hedges_g(c(5, 5, 5, 5), c(3, 3, 3, 3)))
# eta squared of a single-term table with generalized
d1 <- data.frame(y = c(2.1, 3.9, 6.2, 7.8, 10.1, 11.8, 4.4), g = c("a", "a", "b", "b", "c", "c", "a"))
out$eta_single_gen <- rec(eta_squared(anova(lm(y ~ g, data = d1)), generalized = TRUE))
out$eta_single_gen_obs <- rec(eta_squared(anova(lm(y ~ g, data = d1)), generalized = "g"))
# the effect sizes of a fit that is essentially perfect (test/warningHandler.test.ts's)
d2 <- data.frame(x = 1:5, y = c(2, 4, 6, 8, 10))
out$eta_fit_perfect <- rec(eta_squared(lm(y ~ x, data = d2)))
# the same for a fit with a large mean (anova's warning, not summary.aov's)
d3 <- data.frame(y = 1e8 + c(0.3, -0.1, 0.2, 1.1, 0.9, 1.3), g = rep(c("a", "b"), each = 3))
out$omega_fit_offset <- rec(omega_squared(lm(y ~ g, data = d3)))
out$anova_offset <- rec(anova(lm(y ~ g, data = d3)))
# tsum_TOST's method names
out$tsum_one <- rec(tsum_TOST(m1 = 1.5, sd1 = 1, n1 = 20, eqb = 0.5)$method)
out$tsum_pooled <- rec(tsum_TOST(m1 = 1.5, sd1 = 1, n1 = 20, m2 = 1, sd2 = 1.2, n2 = 15, var.equal = TRUE, eqb = 0.5)$method)
out$tsum_welch <- rec(tsum_TOST(m1 = 1.5, sd1 = 1, n1 = 20, m2 = 1, sd2 = 1.2, n2 = 15, eqb = 0.5)$method)
out$tsum_paired <- rec(tsum_TOST(m1 = 1.5, sd1 = 1, n1 = 20, m2 = 1, sd2 = 1.2, n2 = 20, r12 = 0.4, paired = TRUE, eqb = 0.5)$method)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
