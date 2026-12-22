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
  cat("tau", tau, "implied s", format(sqrt(s$cov[1,1] / (tau*(1-tau)*XtXi[1,1])), digits = 12), "\n")
  r <- resid(f)
  for (al in c(0.05, 0.1)) {
    h <- bandwidth.rq(tau, n, hs = TRUE, alpha = al)
    bhi <- coef(rq(y ~ x1 + x2, tau = tau + h, data = d)); blo <- coef(rq(y ~ x1 + x2, tau = tau - h, data = d))
    dy <- as.vector(X %*% (bhi - blo))
    cat(" alpha", al, "1/mean(f)", format(1/mean(2*h/dy), digits = 12), "mean(dy)/2h", format(mean(dy)/(2*h), digits=12),
        "1/mean(pmax(0,f))", format(1/mean(pmax(0, 2*h/dy)), digits = 12), "\n")
    # residual-based using sorted residuals with order statistics
    rs <- sort(r)
    lo <- max(1, floor(n*(tau-h))); hi <- min(n, ceiling(n*(tau+h)))
    cat("   order-stat", format((rs[hi]-rs[lo])/(2*h), digits=12), " scaled by n/(n-p):", format((rs[hi]-rs[lo])/(2*h)*sqrt(n/(n-3)), digits=12), "\n")
    # nonzero-residual quantile (p residuals are zero)
    rn <- sort(r[abs(r) > 1e-8]); m <- length(rn)
    cat("   nonzero resid quantile 7:", format(diff(quantile(rn, c(tau-h, tau+h)))/(2*h), digits=12), " type1:", format(diff(quantile(rn, c(tau-h, tau+h), type=1))/(2*h), digits=12), "\n")
  }
}
