suppressMessages(library(quantreg))
set.seed(11)
n <- 40
x1 <- round(rnorm(n), 3); x2 <- round(runif(n), 3)
y <- round(1 + x1 + 2*x2 + (1 + abs(x1)) * rnorm(n), 3)
d <- data.frame(y, x1, x2)
X <- cbind(1, x1, x2); XtXi <- solve(crossprod(X))
for (tau in c(0.5, 0.25)) {
  f <- rq(y ~ x1 + x2, tau = tau, data = d)
  s <- summary(f, se = "iid", covariance = TRUE)
  simp <- sqrt(s$cov[1,1] / (tau*(1-tau)*XtXi[1,1]))
  cat("tau", tau, "implied s", format(simp, digits = 12), "ratio cov to XtXi consistent:", format(s$cov[2,3]/(tau*(1-tau)*XtXi[2,3]), digits=12), "s^2", format(simp^2, digits = 12), "\n")
  r <- resid(f)
  for (al in c(0.05, 0.1)) {
    h <- bandwidth.rq(tau, n, hs = TRUE, alpha = al)
    bhi <- coef(rq(y ~ x1 + x2, tau = tau + h, data = d)); blo <- coef(rq(y ~ x1 + x2, tau = tau - h, data = d))
    cat(" alpha", al, "h", format(h, digits = 10), "xbar-s", format(sum(colMeans(X) * (bhi - blo)) / (2 * h), digits = 12), "\n")
    for (ty in c(1, 7)) {
      q <- diff(quantile(r, c(tau - h, tau + h), type = ty)) / (2 * h)
      cat("   resid-quantile type", ty, format(q, digits = 12), "\n")
    }
    # fitted-value quantiles of y
    cat("   y-quantile type 7", format(diff(quantile(y, c(tau - h, tau + h))) / (2 * h), digits = 12), "\n")
  }
  # sparsity() of quantreg (public function)
  cat(" sparsity(r, tau):", format(sparsity(r, tau), digits = 12), "\n")
  hb <- bandwidth.rq(tau, n, hs = FALSE)
  cat(" bofinger h", format(hb, digits = 10), "\n")
}
