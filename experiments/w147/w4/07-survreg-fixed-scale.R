# 1.47.0 W4 probe 7: survreg's warnings for a scale given with a distribution whose scale is fixed (rayleigh,
# exponential), the scale equal to the fixed one or not, with strata; and the fitted scale. Public calls only.
suppressPackageStartupMessages(library(survival))
set.seed(7)
d <- data.frame(t = round(rexp(40, 0.3), 2) + 0.05, s = rbinom(40, 1, 0.7), x = round(rnorm(40), 2), g = rep(c("a", "b"), 20))
w <- function(expr) { out <- character(0); v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))), warning = function(c) { out <<- c(out, conditionMessage(c)); invokeRestart("muffleWarning") }); list(v = v, w = if (length(out)) paste(out, collapse = " | ") else "-") }
for (dist in c("rayleigh", "exponential", "weibull")) for (sc in list(NULL, 0.5, 1, 1.3)) {
  r <- w(if (is.null(sc)) survreg(Surv(t, s) ~ x, data = d, dist = dist) else survreg(Surv(t, s) ~ x, data = d, dist = dist, scale = sc))
  cat(sprintf("%-11s scale %-7s : %s ; fitted scale %s\n", dist, if (is.null(sc)) "none" else format(sc), r$w, if (is.character(r$v)) r$v else paste(format(r$v$scale), collapse = " ")))
}
r <- w(survreg(Surv(t, s) ~ x + strata(g), data = d, dist = "rayleigh", scale = 1.3))
cat("rayleigh with strata, scale 1.3:", r$w, ";", if (is.character(r$v)) r$v else paste(format(r$v$scale), collapse = " "), "\n")
r <- w(survreg(Surv(t, s) ~ x + strata(g), data = d, dist = "weibull", scale = 1.3))
cat("weibull with strata, scale 1.3:", r$w, ";", if (is.character(r$v)) r$v else paste(format(r$v$scale), collapse = " "), "\n")
