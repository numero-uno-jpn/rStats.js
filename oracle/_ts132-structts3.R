# 1.32.0 experiment 17: StructTS's likelihood with missing values: loglik and loglik0 against pieces rebuilt from a Kalman filter
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)))
kf <- function(y, m) {
  a <- as.vector(m$a); P <- m$P; Tm <- m$T; Z <- as.vector(m$Z); V <- m$V; h <- m$h
  n <- length(y); S1 <- 0; S2 <- 0; S1na <- 0; N <- 0; Nna <- 0
  for (t in 1:n) {
    a <- as.vector(Tm %*% a); P <- Tm %*% P %*% t(Tm) + V
    PZ <- as.vector(P %*% Z); Ft <- sum(Z * PZ) + h
    if (!is.na(y[t])) { vt <- y[t] - sum(Z * a); S1 <- S1 + log(Ft); S2 <- S2 + vt^2 / Ft; N <- N + 1; K <- PZ / Ft; a <- a + K * vt; P <- P - outer(K, PZ) }
    else { S1na <- S1na + log(Ft); Nna <- Nna + 1 }
  }
  c(n = n, N = N, Nna = Nna, S1 = S1, S2 = S2, S1na = S1na)
}
out <- list()
pat <- list(none = integer(0), one_mid = 30, two_mid = c(30, 31), three_spread = c(20, 21, 50), five = c(10, 20, 30, 40, 50), start = 1, end = 100, first_two = c(1, 2), last_two = c(99, 100), many = seq(5, 95, by = 5))
for (nm in names(pat)) {
  x <- Nile; x[pat[[nm]]] <- NA
  out[[nm]] <- cap({ f <- StructTS(x, "level"); k <- kf(as.vector(x), f$model0)
    list(k = k, loglik = f$loglik, loglik0 = f$loglik0, coef = as.vector(f$coef), code = f$code, d0 = f$loglik0 - f$loglik,
         cand_std = -0.5 * (k[["N"]] * log(2 * pi) + k[["S1"]] + k[["S2"]]),
         cand_n_na = -0.5 * (k[["n"]] * log(2 * pi) + k[["S1"]] + k[["S1na"]] + k[["S2"]]),
         cand_N_na = -0.5 * (k[["N"]] * log(2 * pi) + k[["S1"]] + k[["S1na"]] + k[["S2"]]),
         d0_over_log2pi = (f$loglik0 - f$loglik) / log(2 * pi)) })
}
# a trend and BSM with NA
x <- log10(UKgas); x[c(10, 11, 40)] <- NA
out$trend_na <- cap({ f <- StructTS(x, "trend"); k <- kf(as.vector(x), f$model0); list(k = k, loglik = f$loglik, loglik0 = f$loglik0, d0_over_log2pi = (f$loglik0 - f$loglik) / log(2 * pi), cand_std = -0.5 * (k[["N"]] * log(2 * pi) + k[["S1"]] + k[["S2"]]), cand_n_na = -0.5 * (k[["n"]] * log(2 * pi) + k[["S1"]] + k[["S1na"]] + k[["S2"]]), cand_N_na = -0.5 * (k[["N"]] * log(2 * pi) + k[["S1"]] + k[["S1na"]] + k[["S2"]])) })
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
