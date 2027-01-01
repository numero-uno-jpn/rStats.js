# mauchly.test on small integers whose covariance matrix is exactly singular (the third column the sum of two others)
y <- matrix(c(2, 3, 2, 2, 1, 1, 3, 2, 1, 3, 2, 3, 3, 3, 3, 2, 2, 2, 3, 2), 5, byrow = TRUE)
v <- mauchly.test(lm(y ~ 1)); cat("5 x 4, determinant 0:", format(v$statistic[[1]], digits = 17), format(v$p.value, digits = 17), "\n")
set.seed(3)
res <- t(replicate(1000, {
  m <- sample(5:9, 1); u <- sample(1:5, m, TRUE); w <- sample(1:5, m, TRUE)
  r <- tryCatch({ t <- suppressWarnings(mauchly.test(lm(cbind(u, w, u + w) ~ 1))); c(t$statistic[[1]], t$p.value) }, error = function(e) c(NA, -1))
  r
}))
cat("error", sum(res[, 2] %in% -1), " W < 0", sum(res[, 1] < 0, na.rm = TRUE), " W > 0", sum(res[, 1] > 0, na.rm = TRUE),
    " W = 0", sum(res[, 1] == 0, na.rm = TRUE), " p NaN", sum(is.nan(res[, 2])), "\n")
cat("largest p", max(res[, 2], na.rm = TRUE), "\n")
