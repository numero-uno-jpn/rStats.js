# 1.35.1 P1 (experiments/check1351-p1-log.md): three kinds of fuzz1351-tests-toster with wilcox_TOST's low_eqbound and
# high_eqbound and the new axes. (1) Which bounds TOSTER takes when eqb and low_eqbound/high_eqbound are both given, and
# what it does with low_eqbound > high_eqbound. (2) Case 141: two constant samples (x -4, y 2, times 1e-300) with mu:
# R's error "lower < upper is not fulfilled" from wilcox.test's interval, by scale and mu. (3) Case 161 (times 1e300,
# ties, an NA, an outlier, mu 0.5): wilcox.test's interval at that scale and at 1 (the data / 1e300). Public calls only.
suppressPackageStartupMessages(library(TOSTER))
say <- function(label, expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") },
    message = function(e) { w <<- c(w, sub("\n$", "", conditionMessage(e))); invokeRestart("muffleMessage") })
  cat(label, ":", if (is.character(v)) v else format(v, digits = 10), if (length(w)) paste0(" [", paste(unique(w), collapse = " | "), "]"), "\n")
}
set.seed(1)
x <- round(rnorm(12, 0, 1), 3); y <- round(rnorm(12, 0.2, 1), 3)
bounds <- function(r) unlist(r$eqb)
say("eqb 0.5 only", bounds(wilcox_TOST(x, y, eqb = 0.5)))
say("low -1 high 2 only", bounds(wilcox_TOST(x, y, low_eqbound = -1, high_eqbound = 2)))
say("eqb 0.5, low -1 high 2", bounds(wilcox_TOST(x, y, eqb = 0.5, low_eqbound = -1, high_eqbound = 2)))
say("eqb 0.5, high 2", bounds(wilcox_TOST(x, y, eqb = 0.5, high_eqbound = 2)))
say("low 2 high 0.5", bounds(wilcox_TOST(x, y, low_eqbound = 2, high_eqbound = 0.5)))
say("low 2 high 0.5 TOST p", wilcox_TOST(x, y, low_eqbound = 2, high_eqbound = 0.5)$TOST$p.value)
say("low 0 high 0", bounds(wilcox_TOST(x, y, low_eqbound = 0, high_eqbound = 0)))
for (s in c(1, 1e-300)) for (mu in c(0, 0.5, -0.5)) {
  cx <- rep(-4, 8) * s; cy <- rep(2, 8) * s
  say(sprintf("constant scale %g mu %g wilcox.test", s, mu), unlist(wilcox.test(cx, cy, mu = mu, conf.int = TRUE)[c("statistic", "p.value", "conf.int", "estimate")]))
  say(sprintf("constant scale %g mu %g wilcox_TOST", s, mu), wilcox_TOST(cx, cy, eqb = c(-1, 0.5), mu = mu)$effsize[1, ])
}
x161 <- c(-4, 2, 4, -10, 0, -18, -2, 0, 2, -18, -2, 0, 396.52, 0, 0, 2, -2, 0, 8, 4, -2, NA, 2, -2, -8, -6, 0, 0, -2, 0)
say("x161 scale 1 mu 0.5", unlist(wilcox.test(x161, mu = 0.5, conf.int = TRUE)[c("statistic", "p.value", "conf.int", "estimate")]))
say("x161 scale 1e300 mu 0.5", unlist(wilcox.test(x161 * 1e300, mu = 0.5, conf.int = TRUE)[c("statistic", "p.value", "conf.int", "estimate")]))
say("x161 scale 1e300 mu 0", unlist(wilcox.test(x161 * 1e300, mu = 0, conf.int = TRUE)[c("statistic", "p.value", "conf.int", "estimate")]))
# second run: the intervals TOSTER asks of wilcox.test (normal approximation with continuity correction, conf.level
# 1 - 2 alpha), for the constant samples and for case 161 (alpha 0.1)
for (s in c(1, 1e-300)) say(sprintf("constant scale %g approx", s), unlist(wilcox.test(rep(-4, 8) * s, rep(2, 8) * s, conf.int = TRUE, exact = FALSE, correct = TRUE, conf.level = 0.8)[c("statistic", "p.value", "conf.int", "estimate")]))
for (s in c(1, 1e300)) say(sprintf("x161 scale %g approx 0.8", s), unlist(wilcox.test(x161 * s, mu = 0.5, conf.int = TRUE, exact = FALSE, correct = TRUE, conf.level = 0.8)[c("statistic", "p.value", "conf.int", "estimate")]))
say("x161 1e300 wilcox_TOST", wilcox_TOST(x161 * 1e300, eqb = 1, mu = 0.5, alpha = 0.1)$effsize[1, ])
say("x161 1 wilcox_TOST", wilcox_TOST(x161, eqb = 1, mu = 0.5, alpha = 0.1)$effsize[1, ])
