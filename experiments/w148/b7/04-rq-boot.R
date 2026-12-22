suppressMessages(library(quantreg))
set.seed(11)
n <- 30
x1 <- round(rnorm(n), 3); x2 <- round(runif(n), 3)
y <- round(1 + x1 + 2*x2 + (1 + abs(x1)) * rnorm(n), 3)
d <- data.frame(y, x1, x2)
X <- cbind(1, x1, x2)
tau <- 0.5; B <- 50
f <- rq(y ~ x1 + x2, tau = tau, data = d)
set.seed(5)
s <- summary(f, se = "boot", bsmethod = "xy", R = B, covariance = TRUE)
cat("boot xy se:", format(s$coefficients[,2], digits = 12), "\n")
print(s$cov, digits = 12)
# candidate: pairs bootstrap, B draws of n
set.seed(5)
co <- t(sapply(1:B, function(b) { i <- sample(n, n, replace = TRUE); coef(rq(y ~ x1 + x2, tau = tau, data = d[i, ])) }))
cat("cand xy sd:", format(apply(co, 2, sd), digits = 12), "\n")
cat("cand xy cov mean-centered /B:", format(sqrt(diag(crossprod(sweep(co, 2, colMeans(co))) / B)), digits = 12), "\n")
# candidate: centered at the estimate
cat("cand xy around estimate /B:", format(sqrt(diag(crossprod(sweep(co, 2, coef(f))) / B)), digits = 12), "\n")
# default R and the default method
set.seed(5)
s2 <- summary(f, se = "boot")
cat("boot default se:", format(s2$coefficients[,2], digits = 12), " (R default draws unknown)\n")
set.seed(5)
b <- boot.rq(X, y, tau = tau, R = B, bsmethod = "xy")
cat("boot.rq xy B:", dim(b$B), " first row:", format(b$B[1,], digits=12), "\n")
cat("cand first row:", format(co[1,], digits=12), "\n")
set.seed(5)
for (m in c("pwy","mcmb","wxy","wild")) {
  s3 <- try(summary(f, se = "boot", bsmethod = m, R = B), silent = TRUE)
  cat(m, ":", if (inherits(s3, "try-error")) "error" else format(s3$coefficients[,2], digits = 12), "\n")
}
