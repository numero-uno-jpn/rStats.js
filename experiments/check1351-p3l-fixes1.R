# 1.35.1 P3 (p3l): R's values for the regression tests of the fixes of p3l (test/check1351Fixes-p3b.test.ts).
# (1) BUG-reg-14: glm, Gamma with the identity link on a response near 1e8 (the starting glm of geeglm #131 of
#     fuzz1351-regression-gee): R's coefficients and no warning (rStats.js warned that the linear predictor was still
#     changing). (2) BUG-reg-19: betareg on the data of predict.betareg #1338 of fuzz1351-regression-tobit at 35c18e42 (an outlier
#     at 0.999, ties; rStats.js's Fisher scoring oscillated to maxit). (3) BUG-reg-18: betareg's maxit is its
#     optimiser's: maxit 2, 0, -1 and 0.5 give the default's fit. (4) tobit with right = 0 (rStats.js failed with
#     "initial iteration failed"). Public calls only; the output is JSON.
suppressPackageStartupMessages({ library(betareg); library(AER); library(jsonlite) })
num <- function(v) formatC(v, digits = 17, format = "g")
rec <- function(expr) {
  w <- character(0)
  tryCatch({
    v <- withCallingHandlers(expr, warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
    list(value = v, warnings = I(w))
  }, error = function(e) list(error = conditionMessage(e), warnings = I(w)))
}
out <- list()
gd <- data.frame(y = c(100000002.34999999, 100000001.552, 100000001.634, 100000002.20100001, 100000000.529, 100000001.48800001), x1 = c(-1.522, 1.913, 0.89000000000000001, 0.66200000000000003, -0.83699999999999997, -0.085000000000000006), x2 = c(0.59999999999999998, 0.28399999999999997, 0.20799999999999999, 0.91700000000000004, 0.88200000000000001, 0.85799999999999998), w = c(1, 0, 1, 1, 1, 1), off = c(0.30199999999999999, 0.247, 0.039, 0.47299999999999998, 0.0050000000000000001, 0.36299999999999999))
out$glm <- rec({ f <- glm(y ~ x1 + x2, family = Gamma("identity"), data = gd, weights = w, offset = off); list(coefficients = num(coef(f)), deviance = num(deviance(f))) })
bd <- data.frame(y = c(0.59999999999999998, 0.40000000000000002, 0.40000000000000002, 0.40000000000000002, 0.69999999999999996, 0.90000000000000002, 0.5, 0.5, 0.40000000000000002, 0.5, 0.5, 0.20000000000000001, 0.59999999999999998, 0.69999999999999996, 0.5, 0.40000000000000002, 0.40000000000000002, 0.59999999999999998, 0.5, 0.59999999999999998, 0.10000000000000001, 0.999, 0.59999999999999998, 0.5, 0.59999999999999998, 0.10000000000000001, 0.69999999999999996, 0.20000000000000001, NA, 0.5), x = c(0.48799999999999999, -0.54000000000000004, -1.0109999999999999, 0.27100000000000002, 0.45300000000000001, 1.4119999999999999, 0.63800000000000001, -0.18099999999999999, -1.0389999999999999, -0.28299999999999997, 0.28699999999999998, -1.887, 0.072999999999999995, 0.029999999999999999, -0.10100000000000001, -1.048, 0.30299999999999999, 0.875, 0.70599999999999996, -0.20399999999999999, -1.6739999999999999, 0.55700000000000005, -0.0030000000000000001, -0.51400000000000001, 0.59699999999999998, -2.831, 1.0269999999999999, -1.377, -0.086999999999999994, 0.52500000000000002), z = c(0.92700000000000005, 0.65400000000000003, 0.86399999999999999, 0.66700000000000004, 0.86899999999999999, 0.68300000000000005, 0.11799999999999999, 0.55000000000000004, 0.64600000000000002, 0.68899999999999995, 0.19, 0.247, 0.0040000000000000001, 0.73999999999999999, 0.76800000000000002, 0.81100000000000005, 0.68799999999999994, 0.25, 0.152, 0.56299999999999994, 0.55900000000000005, 0.88500000000000001, 0.58499999999999996, 0.30199999999999999, 0.29899999999999999, 0.93500000000000005, 0.26400000000000001, 0.81799999999999995, 0.38800000000000001, 0.441), g = factor(c("a", "b", "a", "c", "b", "b", "c", "c", "a", "b", "c", "c", "c", "b", "a", "a", "c", "c", "a", "a", "c", "a", "a", "a", "c", "b", "c", "c", "b", "c"), levels = c("a", "b", "c")))
out$betareg <- rec({ f <- betareg(y ~ x + g | z, data = bd); list(coefficients = num(coef(f)), loglik = num(logLik(f))) })
for (m in c(2, 0, -1, 0.5)) out[[paste0("betareg.maxit", m)]] <- rec({ f <- betareg(y ~ x + g | z, data = bd, control = betareg.control(maxit = m)); list(coefficients = num(coef(f)), loglik = num(logLik(f))) })
set.seed(13510693)
td <- data.frame(x = round(rnorm(30), 3))
td$y <- round(-0.5 + 0.4 * td$x + rnorm(30, 0, 0.6), 3)
out$tobitData <- list(x = num(td$x), y = num(td$y))
out$tobit <- rec({ f <- tobit(y ~ x, left = -1, right = 0, data = td); list(coefficients = num(coef(f)), scale = num(f$scale), loglik = num(f$loglik)) })
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null"))
