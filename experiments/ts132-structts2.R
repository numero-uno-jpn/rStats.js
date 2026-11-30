# 1.32.0 experiment 12: how StructTS's loglik and loglik0 are built (own Kalman filter in R against KalmanLike / KalmanRun and the fitted loglik)
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)))
out <- list()
# a plain Kalman filter (the textbook recursions; Durbin & Koopman 2001 ch. 4), prediction first at t > 1, state a/P used as given at t = 1
kf <- function(y, m, predict_first = TRUE) {
  a <- as.vector(m$a); P <- m$P; Tm <- m$T; Z <- as.vector(m$Z); V <- m$V; h <- m$h
  n <- length(y); v <- F <- rep(NA_real_, n); st <- matrix(NA_real_, n, length(a)); pst <- matrix(NA_real_, n, length(a))
  for (t in 1:n) {
    if (t > 1 || predict_first) { a <- as.vector(Tm %*% a); P <- Tm %*% P %*% t(Tm) + V }
    if (!is.na(y[t])) {
      v[t] <- y[t] - sum(Z * a); PZ <- as.vector(P %*% Z); F[t] <- sum(Z * PZ) + h
      K <- PZ / F[t]; a <- a + K * v[t]; P <- P - outer(K, PZ)
    }
    st[t, ] <- a
  }
  list(v = v, F = F, states = st, a = a, P = P)
}
cmpfit <- function(x, type) {
  f <- StructTS(x, type); y <- as.vector(x); n <- length(y); m0 <- f$model0
  r <- kf(y, m0); ok <- !is.na(y)
  S1 <- sum(log(r$F[ok])); S2 <- sum(r$v[ok]^2 / r$F[ok]); N <- sum(ok)
  kl <- KalmanLike(y, m0, nit = 0L)
  kr <- KalmanRun(y, m0, nit = 0L)
  list(n = n, S1 = S1, S2 = S2, loglik = f$loglik, loglik0 = f$loglik0, kl = kl, kr_values = kr$values,
       cand_std = -0.5 * (N * log(2 * pi) + S1 + S2), cand_drop1 = -0.5 * ((N - 1) * log(2 * pi) + S1 - log(r$F[1]) + S2 - r$v[1]^2 / r$F[1]),
       cand_nonconst = -0.5 * (S1 + S2), cand_nonconst_div_n = -0.5 * (S1 + S2) / N, kl_Lik_times_n = kl$Lik * N,
       F1 = r$F[1], v1 = r$v[1],
       resid_match = max(abs(f$residuals - r$v / sqrt(r$F)), na.rm = TRUE), resid_match_kr = max(abs(kr$resid - r$v), na.rm = TRUE),
       fitted_match = { ff <- as.matrix(f$fitted); max(abs(ff - r$states[, seq_len(ncol(ff))]), na.rm = TRUE) }, end_a_match = max(abs(as.vector(f$model$a) - r$a)), end_P_match = max(abs(as.vector(f$model$P) - as.vector(r$P))))
}
out$nile_level <- cap(cmpfit(Nile, "level"))
out$nile_trend <- cap(cmpfit(Nile, "trend"))
out$lh_level <- cap(cmpfit(lh, "level"))
out$ukgas_trend <- cap(cmpfit(log10(UKgas), "trend"))
out$ukgas_bsm <- cap(cmpfit(log10(UKgas), "BSM"))
out$na_level <- cap({ x <- Nile; x[c(20, 21, 50)] <- NA; cmpfit(x, "level") })
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
