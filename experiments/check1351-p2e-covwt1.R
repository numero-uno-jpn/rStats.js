# 1.35.1 P2e: cov.wt's cor where a variance is 0 or not finite (R NaN where rStats.js had 1), and its diagonal in the
# ordinary case; public calls only
x <- matrix(c(1.1, 2.3, 3.7, 4.2, 0.3, 0.9, 2.2, 1.7, 5, 5, 5, 5), 4)
r <- cov.wt(x, cor = TRUE)
cat("ordinary cor", sprintf("%.17g", r$cor), "\n")
cat("ordinary cov", sprintf("%.17g", r$cov), "\n")
r <- cov.wt(x[1, , drop = FALSE], cor = TRUE, method = "ML")
cat("one row ML cor", sprintf("%.17g", r$cor), "\n")
y <- x[, 1:2] * 1e300
r <- cov.wt(y, cor = TRUE)
cat("huge cov", sprintf("%.17g", r$cov), "cor", sprintf("%.17g", r$cor), "\n")
r <- cov.wt(x[, 1:2] * 1e-170, cor = TRUE)
cat("tiny cov", sprintf("%.17g", r$cov), "cor", sprintf("%.17g", r$cor), "\n")
cat("cov2cor of the same", sprintf("%.17g", cov2cor(cov.wt(x)$cov)), "\n")
