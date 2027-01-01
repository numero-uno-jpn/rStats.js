# exact log-likelihood of an AR(1) with mean 0, with sigma^2 at its maximum
ar1 <- function(y, phi) {
  n <- length(y)
  s2 <- (y[1]^2 * (1 - phi^2) + sum((y[-1] - phi * y[-n])^2)) / n
  -(n * log(2 * pi * s2) + n - log(1 - phi^2)) / 2
}
y <- as.numeric(Nile)
for (phi in c(0.9999, 0.99994, 0.99996, 0.99999)) {
  fit <- arima(y, c(1, 0, 0), include.mean = FALSE, fixed = phi,
               transform.pars = FALSE, method = "ML")
  print(c(phi = phi, arima = fit$loglik, exact = ar1(y, phi)))
}

# a fit with the default settings
fit <- arima(uspop, c(2, 0, 1))
fit

# exact log-likelihood at these estimates, from the autocovariances g
b <- unname(coef(fit))
n <- length(uspop)
g <- solve(rbind(c(1, -b[1], -b[2]), c(-b[1], 1 - b[2], 0), c(-b[2], -b[1], 1)),
           c(1 + b[3] * (b[1] + b[3]), b[3], 0))
for (k in 4:n) g[k] <- b[1] * g[k - 1] + b[2] * g[k - 2]
U <- chol(toeplitz(g))
e <- backsolve(U, as.numeric(uspop) - b[4], transpose = TRUE)
-(n * log(2 * pi * mean(e^2)) + n) / 2 - sum(log(diag(U)))
g[1]   # variance of the series / sigma^2

# with differencing: compare with the AR(1) of the differenced series
fit <- arima(BJsales, c(1, 1, 0), fixed = 0.99999, transform.pars = FALSE, method = "ML")
c(arima = fit$loglik, exact = ar1(as.numeric(diff(BJsales)), 0.99999))

fit <- arima(co2, c(3, 0, 0))
print(c(fit$loglik, coef(fit)), digits = 10)
R.version.string
R.version$platform
