# default settings, no warnings: arima() and arima0() should agree
fit <- arima(co2, c(3, 0, 0))
fit0 <- arima0(co2, c(3, 0, 0))
c(arima = fit$loglik, arima0 = fit0$loglik)
c(arima = fit$aic, arima0 = fit0$aic)

# the log-likelihood of an AR(1) at fixed values of phi
for (phi in c(0.9999, 0.99994, 0.99996, 0.99999)) {
  a <- list(Nile, c(1, 0, 0), fixed = c(phi, NA), transform.pars = FALSE, method = "ML")
  try(print(c(phi = phi, arima = do.call(arima, a)$loglik)))
  try(print(c(phi = phi, arima0 = do.call(arima0, a)$loglik)))
}

# no AR part, but a gap of 30 missing values and d = 2
set.seed(1)
y <- cumsum(cumsum(rnorm(200)))
y[81:110] <- NA
fit <- arima(y, c(0, 2, 0), method = "ML")
c(loglik = fit$loglik, sigma2 = fit$sigma2, nobs = fit$nobs)

# exact: given y[1:2], y is a linear trend plus twice cumulated white noise
t <- which(!is.na(y))[-(1:2)]
L <- outer(t, 3:200, function(t, s) pmax(t - s + 1, 0))
e <- backsolve(chol(tcrossprod(L)), y[t] - y[1] - (t - 1) * (y[2] - y[1]), transpose = TRUE)
n <- length(t)
c(loglik = -(n * log(2 * pi * mean(e^2)) + n) / 2 - sum(log(diag(chol(tcrossprod(L))))),
  sigma2 = mean(e^2), nobs = n)

R.version.string
