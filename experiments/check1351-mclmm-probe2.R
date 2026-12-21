# 1.35.1 P3 clmm probe 2: case 320 of fuzz1351-mixed-clmm (r ~ x + (1 | S), link loglog, 28 rows in 5 groups).
# R's clmm reports logLik -34.92 at a standard deviation of 0.205, 1.5 above clm's -36.41875 (the limit at sd 0),
# with warnings of its inner updates. The cumulative model's log-likelihood at R's clmm coefficients with the random
# effects at 0, computed here from the loglog link's distribution function F(z) = exp(-exp(-z)) (P(Y <= j) =
# F(theta_j - x beta)): a random effect of sd 0.205 cannot raise it by 1.5 above clm's maximum. Public calls only.
suppressPackageStartupMessages(library(ordinal))
GD <- data.frame(r = factor(c("c1", "c1", "c2", "c4", "c3", "c2", "c1", "c2", "c3", "c4", "c4", "c2", "c3", "c3", "c4", "c2", "c1", "c4", "c3", "c1", "c1", "c1", "c3", "c2", "c2", "c4", "c3", "c4")), x = as.numeric(c("7.5979999999999999", "4.8959999999999999", "4.6070000000000002", "5.7469999999999999", "4.0309999999999997", "6.5529999999999999", "3.9529999999999998", "3.2789999999999999", "5.9059999999999997", "6.3479999999999999", "6.1740000000000004", "4.5599999999999996", "5.601", "5.1260000000000003", "5.9029999999999996", "3.6659999999999999", "6.4139999999999997", "5.9370000000000003", "6.0069999999999997", "3.694", "3.2599999999999998", "3.867", "5.4870000000000001", "7.0149999999999997", "6.0919999999999996", "7.6159999999999997", "9.8339999999999996", "9.4879999999999995")), S = c("s01", "s01", "s01", "s02", "s02", "s02", "s03", "s03", "s03", "s03", "s03", "s03", "s04", "s04", "s04", "s04", "s04", "s04", "s04", "s04", "s05", "s05", "s05", "s05", "s05", "s05", "s05", "s05"))
TIGHT <- clmm.control(gradTol = 1e-10, rel.tol = 1e-15, eval.max = 5000, iter.max = 5000)
f <- clmm(r ~ x + (1 | S), data = GD, link = "loglog", control = TIGHT)
co <- coef(f)
cat("clmm: logLik", sprintf("%.10g", logLik(f)), " coef", sprintf("%.8g", co), " sd", sprintf("%.8g", attr(VarCorr(f)[[1]], "stddev")), "\n")
g <- clm(r ~ x, data = GD, link = "loglog")
cat("clm: logLik", sprintf("%.10g", logLik(g)), "\n")
ll0 <- function(th, b) {
  eta <- b * GD$x
  cum <- function(j) if (j == 0) 0 else if (j > length(th)) 1 else exp(-exp(-(th[j] - eta)))
  y <- as.integer(GD$r)
  sum(log(vapply(seq_along(y), function(i) { e <- eta[i]; Fu <- if (y[i] > length(th)) 1 else exp(-exp(-(th[y[i]] - e))); Fl <- if (y[i] == 1) 0 else exp(-exp(-(th[y[i] - 1] - e))); Fu - Fl }, 0)))
}
cat("check: the formula at clm's coefficients", sprintf("%.10g", ll0(coef(g)[1:3], coef(g)[4])), "(clm's logLik above)\n")
cat("the cumulative model at R's clmm coefficients, random effects 0:", sprintf("%.10g", ll0(co[1:3], co[4])), "\n")
