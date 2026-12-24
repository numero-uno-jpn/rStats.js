AIR <- c(102, 109, 113, 112, 110, 105, 102, 96, 90, 88, 89, 93, 103, 108, 112, 120, 118, 115, 110, 105, 99, 97, 100, 100, 108, 110, 121, 126, 125, 120, 112, 106, 101, 98, 100, 106, 116, 117, 128, 136, 133, 123, 120, 113, 108, 101, 103, 108, 119, 126, 128, 128, 131, 130, 119, 114, 107, 106, 111, 116, 122, 130, 133, 134, 136, 136, 129, 120, 117, 115, 114, 123)
for (k in c(0, 1000, 1500, 2000, 3000, 5000, 45000)) {
  f <- try(arima(AIR + k, order = c(0, 1, 1), seasonal = list(order = c(0, 1, 1), period = 12)), silent = TRUE)
  if (inherits(f, "try-error")) cat(k, "ERR", f) else cat(k, sprintf("%.9f", c(coef(f), f$loglik, f$sigma2)), f$code, "\n")
  for (s in c(-0.999999, -0.999, -0.99, -0.9)) {
    g <- arima(AIR + k, order = c(0, 1, 1), seasonal = list(order = c(0, 1, 1), period = 12), fixed = c(NA, s), transform.pars = FALSE, method = "ML")
    cat("   fixed", s, sprintf("%.9f", c(coef(g)[1], g$loglik)), "\n")
  }
}
