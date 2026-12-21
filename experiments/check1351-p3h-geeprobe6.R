# 1.35.1 P3h: R's poisson ar1 fit with waves of the covering-array case predict.geeglm #415 (ties, an outlier), its
# coefficients and alpha, to compare with rStats.js's (alpha -0.066). Public calls only.
suppressPackageStartupMessages(library(geepack))
d <- data.frame(y = c(1, 80, 7, 1, 2, 4, 1, 0, 3, 1, 2, 2, 1, 6, 0, 2, 4, 0, 2, 3, 0, 4, 2, 0, 3, 0, 2, 3, 0, 1, 0, 0), x1 = c(-0, -0, 2, -2, 2, 0, 0, 2, 4, 4, -2, 0, 0, 4, -2, 2, 0, -2, 2, 0, 2, 4, 2, 0, -4, -2, 2, -2, 0, -2, -4, -2), x2 = c(0.48299999999999998, 0.23400000000000001, 0.42299999999999999, 0.49099999999999999, 0.59599999999999997, 0.45000000000000001, 0.35699999999999998, 0.64800000000000002, 0.86399999999999999, 0.61399999999999999, 0.749, 0.052999999999999999, 0.82699999999999996, 0.88900000000000001, 0.39700000000000002, 0.34699999999999998, 0.48699999999999999, 0.33200000000000002, 0.93100000000000005, 0.58599999999999997, 0.749, 0.20000000000000001, 0.152, 0.371, 0.68600000000000005, 0.36199999999999999, 0.93100000000000005, 0.39000000000000001, 0.80800000000000005, 0.19700000000000001, 0.377, 0.57699999999999996), id = c(1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8), wave = c(1, 2, 4, 5, 1, 2, 4, 5, 1, 2, 4, 5, 1, 2, 4, 5, 1, 2, 4, 5, 1, 2, 4, 5, 1, 2, 4, 5, 1, 2, 4, 5))
for (eps in c(1e-10, 1e-14)) {
  f <- geeglm(y ~ x1 + x2, id = id, waves = wave, data = d, family = poisson, corstr = "ar1", control = geese.control(epsilon = eps, maxit = 1000))
  cat("eps", eps, "coef", format(coef(f), digits = 15), "alpha", format(summary(f)$corr$Estimate, digits = 15), "scale", format(summary(f)$dispersion$Estimate, digits = 15), "\n")
}
f <- geeglm(y ~ x1 + x2, id = id, data = d, family = poisson, corstr = "ar1", control = geese.control(epsilon = 1e-10, maxit = 1000))
cat("no waves coef", format(coef(f), digits = 15), "alpha", format(summary(f)$corr$Estimate, digits = 15), "\n")
# (added) the same data with the waves 1, 2, 3, 4 and 10, 20, 40, 50, and with cluster 1's waves 1, 2, 4, 6 (a value of
# its own): is the distance of two waves that of their ranks among the distinct wave values?
for (w in list(c(1, 2, 3, 4), c(10, 20, 40, 50))) {
  d$w2 <- rep(w, 8)
  f <- geeglm(y ~ x1 + x2, id = id, waves = w2, data = d, family = poisson, corstr = "ar1", control = geese.control(epsilon = 1e-10, maxit = 1000))
  cat("waves", w, "alpha", format(summary(f)$corr$Estimate, digits = 15), "\n")
}
d$w3 <- d$wave; d$w3[4] <- 6
f <- geeglm(y ~ x1 + x2, id = id, waves = w3, data = d, family = poisson, corstr = "ar1", control = geese.control(epsilon = 1e-10, maxit = 1000))
cat("cluster 1 waves 1 2 4 6, alpha", format(summary(f)$corr$Estimate, digits = 15), "\n")
d$w4 <- d$wave; d$w4[4] <- 3
f <- geeglm(y ~ x1 + x2, id = id, waves = w4, data = d, family = poisson, corstr = "ar1", control = geese.control(epsilon = 1e-10, maxit = 1000))
cat("cluster 1 waves 1 2 4 3, alpha", format(summary(f)$corr$Estimate, digits = 15), "\n")
