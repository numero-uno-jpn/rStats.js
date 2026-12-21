# 1.35.1 P3b (continued): case summary.rq#230 of fuzz1351-regression-rq (integer data with ties, se "nid", level 0.9):
# R's refits at tau -+ h, from which the sparsities of the nid covariance come. Public calls only.
suppressPackageStartupMessages(library(quantreg))
d <- data.frame(y = c(4,7,4,2,5,6,8,5,7,9,5,3,7,3,6,6,8,5,5,3,6,9,8,7,5), x1 = c(8,10,6,8,6,10,14,8,10,16,10,8,14,8,14,10,10,6,6,10,12,14,18,10,14), g = c("c","b","c","c","b","c","a","a","b","c","c","b","a","a","c","c","b","b","c","c","c","b","c","a","c"))
h <- bandwidth.rq(0.5, nrow(d), hs = TRUE, alpha = 0.1)
cat("h:", format(h, digits = 17), "\n")
for (t in c(0.5 - h, 0.5 + h)) {
  f <- withCallingHandlers(rq(y ~ x1 + g, data = d, tau = t), warning = function(w) { cat("warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") })
  cat("tau", format(t, digits = 17), "coef", format(coef(f), digits = 17), "rho", format(f$rho, digits = 17), "\n")
}
s <- summary(rq(y ~ x1 + g, data = d), se = "nid", covariance = TRUE, alpha = 0.1)
print(s$coefficients, digits = 17)
# the sandwich from the refits, for bandwidths of alpha 0.1 and 0.05 and eps 0 or eps^(2/3)
X <- model.matrix(~ x1 + g, d)
for (a in c(0.1, 0.05)) for (e in c(0, .Machine$double.eps^(2/3))) {
  hh <- bandwidth.rq(0.5, nrow(d), hs = TRUE, alpha = a)
  bh <- rq.fit(X, d$y, tau = 0.5 + hh)$coef; bl <- rq.fit(X, d$y, tau = 0.5 - hh)$coef
  dy <- X %*% (bh - bl)
  fi <- pmax(0, (2 * hh) / (dy - e))
  H <- crossprod(sqrt(fi) * X); J <- crossprod(X)
  V <- tryCatch(0.25 * solve(H) %*% J %*% solve(H), error = function(err) matrix(NA, 4, 4))
  cat("alpha", a, "eps", e, "dy of row 22", format(dy[22], digits = 17), "se", format(sqrt(diag(V)), digits = 10), "\n")
}
s05 <- summary(rq(y ~ x1 + g, data = d), se = "nid")
cat("default alpha se:", format(s05$coefficients[, 2], digits = 10), "\n")
