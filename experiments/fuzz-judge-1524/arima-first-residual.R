# The first residual of an AR(1) fit near phi = 0, R's default stopping rule and a stricter one. Numbers of R only.
y <- c(7.89, -1.91, 8.96, 2.76, -0.52, 11.2, 19.69, 6.53, 16.73, 14.1, 11.67, 12.89, 14.87, -2.15, 0.83, -3.81, 8.46, 18.24, 18.88, 1.41, 9.33, 17.71, 7.89, 1.12, 19.76, 8.74, 1.16, -0.01, 1.91, 18.81, 7.94, 0.6, 12.14, 10.7, 18.56, -0.66, 2.06, 0.28)
for (tol in c(1e-8, 1e-14)) {
  f <- arima(y, order = c(1, 0, 0), optim.control = list(reltol = tol))
  cat("reltol", tol, "| coef", format(coef(f), digits = 9), "| logLik", format(f$loglik, digits = 14), "| r1", format(residuals(f)[1] / sqrt(f$sigma2), digits = 8), "\n")
}
