# 1.35.0 survival (experiments/feat135-diag-log.md): two findings of the edge checks, in R: coxph's iterations with
# the weights times 1e200 and 1e-200, and crr with a covariate times 1e150 and 1e-150.
suppressPackageStartupMessages({ library(survival); library(cmprsk) })
d <- data.frame(time = c(5, 3, 8, 1, 9, 4, 6, 2, 7, 10, 3, 6), status = c(1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1),
  x = c(1.2, 0.3, -0.5, 2, 0.7, 0.1, -1.1, 0.4, 0.9, -0.2, 1.5, -0.8), z = c(0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0),
  w = c(1, 2.5, 0.7, 1.3, 2, 0.4, 1, 1.8, 0.9, 1.1, 2.2, 0.6))
for (k in c(1, 1e200, 1e-200)) tryCatch({ f <- coxph(Surv(time, status) ~ x + z, data = d, weights = w * k); cat(k, "iter", f$iter, "coef", format(coef(f), digits = 17), "\n") }, error = function(e) cat(k, "error", conditionMessage(e), "\n"))
t <- 1:10; s <- c(1, 2, 0, 1, 1, 2, 0, 1, 2, 1); x <- c(0.1, 0.5, -0.3, 0.8, 1.2, -1, 0.3, 0.2, -0.4, 0.9)
for (k in c(1, 1e150, 1e-150)) print(tryCatch(crr(t, s, cbind(x * k))$coef, error = function(e) conditionMessage(e)))
