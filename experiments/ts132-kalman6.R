# 1.32.0 experiment 25: nit = -1 (prediction at every step) and nit = 0 (the model's Pn at the first step) for KalmanSmooth / KalmanLike /
# KalmanRun with StructTS's initial models, and what tsSmooth uses
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)))
smooth_dk <- function(y, m, pf) {
  n <- length(y); p <- length(m$a); Tm <- m$T; Z <- as.vector(m$Z); V <- m$V; h <- m$h
  a <- as.vector(m$a); P <- m$P; Pn <- m$Pn
  A <- matrix(0, n, p); PP <- array(0, c(n, p, p)); v <- F <- rep(NA_real_, n); K <- matrix(0, n, p)
  for (t in 1:n) {
    if (t > 1 || pf) { a <- as.vector(Tm %*% a); Pn <- Tm %*% P %*% t(Tm) + V }
    A[t, ] <- a; PP[t, , ] <- Pn
    if (!is.na(y[t])) { PZ <- as.vector(Pn %*% Z); F[t] <- sum(Z * PZ) + h; v[t] <- y[t] - sum(Z * a); Kt <- PZ / F[t]; K[t, ] <- Kt; a <- a + Kt * v[t]; P <- Pn - outer(Kt, PZ) } else P <- Pn
  }
  r <- numeric(p); N <- matrix(0, p, p); sm <- matrix(0, n, p); sv <- array(0, c(n, p, p))
  for (t in n:1) {
    if (!is.na(y[t])) { L <- Tm - outer(as.vector(Tm %*% K[t, ]), Z); r <- as.vector(Z * v[t] / F[t] + t(L) %*% r); N <- outer(Z, Z) / F[t] + t(L) %*% N %*% L }
    # (the state-space form here predicts a_{t+1} = T a_t|t; the recursion is written for filtered-then-predicted form)
    sm[t, ] <- A[t, ] + as.vector(PP[t, , ] %*% r); sv[t, , ] <- PP[t, , ] - PP[t, , ] %*% N %*% PP[t, , ]
    if (t > 1 || TRUE) { }
  }
  list(smooth = sm, var = sv)
}
out <- list()
cases <- list(level = list(y = as.vector(Nile), f = StructTS(Nile, "level")), trend = list(y = as.vector(log10(UKgas)), f = StructTS(log10(UKgas), "trend")),
              bsm = list(y = as.vector(log10(UKgas)), f = StructTS(log10(UKgas), "BSM")))
for (nm in names(cases)) {
  y <- cases[[nm]]$y; f <- cases[[nm]]$f; m <- f$model0
  res <- list()
  for (nit in c(-1L, 0L)) res[[paste0("smooth_nit", nit)]] <- cap({ k <- KalmanSmooth(y, m, nit = nit); list(head = as.vector(k$smooth)[1:3], vhead = as.vector(k$var)[1:3], vlast = as.vector(k$var)[length(y)]) })
  res$tsSmooth_head <- cap(as.vector(tsSmooth(f))[1:3])
  res$tsSmooth_eq_nit_m1 <- cap({ s <- as.matrix(tsSmooth(f)); k <- KalmanSmooth(y, m, nit = -1L); max(abs(s - k$smooth[, seq_len(ncol(s))])) })
  res$tsSmooth_eq_nit_0 <- cap({ s <- as.matrix(tsSmooth(f)); k <- KalmanSmooth(y, m, nit = 0L); max(abs(s - k$smooth[, seq_len(ncol(s))])) })
  res$run_nit_m1 <- cap({ k <- KalmanRun(y, m, nit = -1L); list(values = k$values, states_head = as.vector(k$states)[1:3]) })
  res$like_nit_m1 <- cap(unlist(KalmanLike(y, m, nit = -1L)))
  res$like_nit_0 <- cap(unlist(KalmanLike(y, m, nit = 0L)))
  res$fitted_head <- as.vector(as.matrix(f$fitted))[1:3]
  res$fitted_vs_run_m1 <- cap({ k <- KalmanRun(y, m, nit = -1L); ff <- as.matrix(f$fitted); max(abs(k$states[, seq_len(ncol(ff))] - ff)) })
  res$resid_vs_run_m1 <- cap({ k <- KalmanRun(y, m, nit = -1L); max(abs(k$resid - as.vector(f$residuals)), na.rm = TRUE) })
  res$resid_scaled <- cap({ k <- KalmanRun(y, m, nit = -1L); list(head_run = k$resid[1:4], head_fit = as.vector(f$residuals)[1:4]) })
  for (pf in c(FALSE, TRUE)) res[[paste0("dk_pf", pf)]] <- cap({ k <- KalmanSmooth(y, m, nit = if (pf) -1L else 0L); c0 <- smooth_dk(y, m, pf); list(d_smooth = max(abs(k$smooth - c0$smooth)), d_var = max(abs(k$var - c0$var))) })
  out[[nm]] <- res
}
# StructTS$residuals: standardised innovations v / sqrt(F)? and StructTS$fitted
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
