# Kinds found by the run of 2027-01-01: where the difference comes from
v <- c(0.52, 2.4, 4.45, 0.03, 1.11, 4.26, -0.48, 1.63, 2.74, -1.86, 0.92, 4.63, 2.35, 1.24, 4.25, 0.99, 2.96, 1.93, -0.68, 1.18, 2.72, -0.13, 1.57, 1.99)
for (m in c(0.5, 1, 1.5)) { q <- quantile(v); cat("box", m, format(classInt::classIntervals(v, style = "box", iqr_mult = m)$brks, digits = 17), "fence", format(q[4] + m * (q[4] - q[2]), digits = 17), "max - fence", max(v) - (q[4] + m * (q[4] - q[2])), "\n") }
w <- matrix(c(8, 1, 9, 7, 6, 1, 1, 3, 8, 4, 4, 6, 8, 1, 3, 7, 9, 4, 9, 8, 8, 4, 1, 6), nrow = 6, byrow = TRUE)
a <- suppressWarnings(psych::alpha(w)); cat("alpha", format(unlist(a$total[1:4]), digits = 10), "\n"); k <- cor(w)
cat("cor eigen", format(eigen(k)$values), "\n"); print(round(k, 3))
b <- suppressWarnings(psych::alpha(w, check.keys = TRUE)); cat("alpha keys", format(unlist(b$total[1:4]), digits = 10), "\n")
z <- ts(c(106.35, 106.71, 103.27, 108.07, 106.78, 101.45, 103.27, 103.17, 106.71, 100.77, 103.06, 105.8, 104.39, 106.78, 108.97, 105.8, 105.06, 103.98, 104.39, 107.47, 106.64, 106.35, 106.42, 106.04, 104.39, 107.17, 106.78, 104.36, 98.75, 105.55, 105.84, 108.17, 108.09, 106.71, 102.95, 107.14, 107.47, 106.35, 102.76, 104.7, 105.81, 108.17, 107.47, 107.17, 108.97, 104.29, 104.57, 104.36, 104.96, 101.29, 104.04, 100.57, 103.17, 105.7, 98.75, 99.34, 108.62, 103.06, 105.14, 102.95))
s <- forecast::ses(z, h = 2); cat("ses", format(s$model$par, digits = 8), "logLik", format(s$model$loglik, digits = 10), "\n")
for (al in c(1e-4, 1e-3, 0.01, 0.05, 0.1, 0.15, 0.2)) { g <- forecast::ets(z, "ANN", alpha = al, opt.crit = "lik"); cat("  alpha", al, "l", format(g$par["l"]), "logLik", format(g$loglik, digits = 10), "\n") }
