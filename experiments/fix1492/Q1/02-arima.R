# nobs, sigma2 and log-likelihood of models without parameters: which observations the likelihood counts
options(digits = 9, width = 200)
set.seed(1); w <- rnorm(80)
undiff <- function(w, d, D, s, n) { y <- w[1:n]
  if (D > 0) for (i in seq_len(D)) y <- diffinv(y, lag = s)[1:n]
  if (d > 0) for (i in seq_len(d)) y <- diffinv(y)[1:n]
  y }
for (m in list(c(2, 1, 4), c(2, 1, 12), c(2, 2, 4), c(2, 2, 12), c(1, 2, 7), c(1, 2, 12), c(1, 1, 12), c(2, 0, 1))) {
  d <- m[1]; D <- m[2]; s <- m[3]; n <- 70; y <- undiff(w, d, D, s, n)
  z <- y; if (D > 0) z <- diff(z, lag = s, differences = D); if (d > 0) z <- diff(z, differences = d)
  for (k in c(1e6, 1e8)) {
    f <- arima(y, order = c(0, d, 0), seasonal = list(order = c(0, D, 0), period = s), kappa = k)
    cat(m, "kappa", k, ": nobs", nobs(f), "sigma2", f$sigma2, "loglik", f$loglik, " differences:", length(z), mean(z^2),
      -length(z) / 2 * (log(2 * pi * mean(z^2)) + 1), "\n") }
}
# a gap of 20 with d = 2: nobs against the AR coefficient
set.seed(4); y <- cumsum(cumsum(arima.sim(list(ar = 0.45), 90))); y[41:60] <- NA
for (a in seq(0.40, 0.52, 0.01)) { f <- arima(y, order = c(1, 2, 0), fixed = a, transform.pars = FALSE)
  cat("ar1", a, "nobs", nobs(f), "sigma2", f$sigma2, "loglik", f$loglik, "\n") }
f <- suppressWarnings(arima(y, order = c(1, 2, 0))); cat("free:", coef(f), "var", f$var.coef, "nobs", nobs(f), "loglik", f$loglik, "\n")
