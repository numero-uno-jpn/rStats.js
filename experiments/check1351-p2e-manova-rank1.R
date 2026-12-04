# 1.35.1 P2e: when summary.manova finds the residuals rank-deficient (fuzz1351-multivariate-models: a response that the
# group nearly determines, on an offset of 1e8: R "residuals have rank 1 < 2", rStats.js returns); public calls only
g <- factor(c("a", "a", "b", "b", "b", "a", "b", "a"))
y2 <- c(3.1, 5.2, 4.4, 6.9, 2.5, 4.8, 5.5, 3.3)
noise <- c(1, -1, 2, -2, 0, 1, -1, 0)
for (off in c(0, 1e2, 1e4, 1e6, 1e8)) for (e in c(0, 1e-12, 1e-10, 1e-8, 1e-6, 1e-4, 1e-3)) {
  y1 <- off + ifelse(g == "a", 10.264, 13.264) + e * noise
  fit <- manova(cbind(y1, y2) ~ g)
  r <- tryCatch(summary(fit)$stats[1, 2], error = function(err) conditionMessage(err))
  rs <- tryCatch(sum(residuals(fit)[, 1]^2), error = function(err) NA)
  cat("offset", off, "noise", e, ": res SS y1", sprintf("%.3g", rs), "->", r, "\n")
}
