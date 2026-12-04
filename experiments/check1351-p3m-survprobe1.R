# 1.35.1 P3 (p3m): BUG-reg-15, tobit (survreg) with a weight of 1e8: where R starts and where it stops. Case #714 of
# experiments/fuzz1351-regression-tobit.json (weibull, left 0, right 2, x near 1e299, g, a weight of 1e8 on row 2).
# Run: cat experiments/check1351-p3m-survprobe1.R | Rscript --vanilla -   (x86_64 R, rstats-oracle-amd64:4.6.2)
suppressPackageStartupMessages({ library(survival); library(AER) })
d <- data.frame(y = c(2.4260000000000002, 1.3720000000000001, 1.149, 1.976, 1.964, 1.613, 1.901, 0.90200000000000002, 1.103, 0.78500000000000003, 1.8180000000000001, 2.1219999999999999, 2.141, 1.52, 1.8560000000000001, 1.075, 1.7330000000000001, 1.387, 2.6600000000000001, 0.314, 0.749, 2.802, 2.5, 0.67600000000000005, 1.0289999999999999, 0.78100000000000003, 1.5089999999999999, 1.8340000000000001, 1.569, 1.7729999999999999), x = c(2.0100000000000001e+299, -8.2400000000000001e+299, 2.6600000000000003e+299, -9.7400000000000002e+299, -1.1100000000000001e+299, -2.3999999999999999e+299, 3.7900000000000001e+299, 2.36e+299, -5.6699999999999997e+299, -4.8500000000000001e+299, -1.3800000000000003e+299, -7.2899999999999996e+299, 2.207e+300, -8.0500000000000015e+299, 7.9000000000000013e+299, -3.2700000000000001e+299, -7.370000000000001e+299, -1.7310000000000002e+300, -9.1000000000000011e+299, -1.2190000000000002e+300, -1.4770000000000002e+300, 2.1170000000000002e+300, -4.1900000000000003e+299, 4.16e+299, -1.4900000000000001e+299, 2.9399999999999999e+299, -2.5400000000000001e+299, 1.3770000000000002e+300, -8.3599999999999999e+299, -3.2400000000000002e+299), g = c("b", "a", "a", "c", "c", "b", "c", "c", "c", "c", "b", "c", "c", "a", "b", "a", "c", "a", "c", "b", "b", "a", "b", "a", "c", "c", "c", "a", "c", "c"), w = c(4, 100000000, 4, 3, 1, 2, 2, 2, 3, 1, 1, 2, 5, 4, 2, 4, 4, 3, 3, 4, 3, 4, 2, 5, 1, 5, 2, 4, 1, 4))
show <- function(label, expr) {
  f <- tryCatch(withCallingHandlers(expr, warning = function(w) { cat(label, "warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(e) { cat(label, "error:", conditionMessage(e), "\n"); NULL })
  if (is.null(f)) return(invisible(NULL))
  cat(label, "coef", format(coef(f), digits = 17), "\n")
  cat(label, "scale", format(f$scale, digits = 17), "loglik", format(f$loglik, digits = 17), "iter", f$iter, "\n")
}
for (mi in c(0, 1, 2, 30)) show(paste0("w maxiter ", mi), tobit(y ~ x + g, left = 0, right = 2, dist = "weibull", weights = w, data = d, control = survreg.control(maxiter = mi)))
show("w case control", tobit(y ~ x + g, left = 0, right = 2, dist = "weibull", weights = w, data = d, control = survreg.control(rel.tolerance = 2, toler.chol = 0)))
show("w x/1e299", tobit(y ~ I(x / 1e299) + g, left = 0, right = 2, dist = "weibull", weights = w, data = d))
show("w null", tobit(y ~ 1, left = 0, right = 2, dist = "weibull", weights = w, data = d))
for (mi in c(0, 1)) show(paste0("w null maxiter ", mi), tobit(y ~ 1, left = 0, right = 2, dist = "weibull", weights = w, data = d, control = survreg.control(maxiter = mi)))
show("no w", tobit(y ~ x + g, left = 0, right = 2, dist = "weibull", data = d))
show("no w null maxiter 0", tobit(y ~ 1, left = 0, right = 2, dist = "weibull", data = d, control = survreg.control(maxiter = 0)))
show("w gaussian null maxiter 0", tobit(y ~ 1, left = 0, right = 2, weights = w, data = d, control = survreg.control(maxiter = 0)))
show("no w gaussian null maxiter 0", tobit(y ~ 1, left = 0, right = 2, data = d, control = survreg.control(maxiter = 0)))
