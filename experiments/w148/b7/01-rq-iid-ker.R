suppressMessages(library(quantreg))
set.seed(11)
n <- 40
x1 <- round(rnorm(n), 3); x2 <- round(runif(n), 3)
y <- round(1 + x1 + 2*x2 + (1 + abs(x1)) * rnorm(n), 3)
d <- data.frame(y, x1, x2)
X <- cbind(1, x1, x2)
for (tau in c(0.5, 0.25)) {
  f <- rq(y ~ x1 + x2, tau = tau, data = d)
  cat("tau", tau, "\n")
  for (se in c("iid", "ker", "nid")) {
    s <- summary(f, se = se, covariance = TRUE)
    cat(se, "se:", format(s$coefficients[, 2], digits = 12), "\n")
    if (se != "nid") { cat(se, "cov:\n"); print(s$cov, digits = 12) }
  }
  h <- bandwidth.rq(tau, n, hs = TRUE)
  cat("h", format(h, digits = 12), "\n")
  bhi <- coef(rq(y ~ x1 + x2, tau = tau + h, data = d)); blo <- coef(rq(y ~ x1 + x2, tau = tau - h, data = d))
  xbar <- colMeans(X)
  s1 <- sum(xbar * (bhi - blo)) / (2 * h)
  V1 <- tau * (1 - tau) * s1^2 * solve(crossprod(X))
  cat("cand iid xbar:", format(sqrt(diag(V1)), digits = 12), "\n")
  fit <- fitted(f); r <- resid(f)
  # candidate: mean of sparsity per obs
  dy <- as.vector(X %*% (bhi - blo)); s2 <- mean(dy / (2 * h))
  V2 <- tau * (1 - tau) * s2^2 * solve(crossprod(X))
  cat("cand iid mean(dyhat):", format(sqrt(diag(V2)), digits = 12), "\n")
  # ker candidate (Powell)
  hk <- min(sd(r), (quantile(r, .75) - quantile(r, .25)) / 1.34) * (qnorm(tau + h) - qnorm(tau - h))
  fk <- dnorm(r / hk) / hk
  A <- solve(crossprod(sqrt(fk) * X))
  Vk <- tau * (1 - tau) * A %*% crossprod(X) %*% A
  cat("cand ker:", format(sqrt(diag(Vk)), digits = 12), "\n")
}
