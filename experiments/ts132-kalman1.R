# 1.32.0 experiment 13: KalmanLike / KalmanRun on models whose outputs can be rebuilt with a plain Kalman filter: the meaning of nit,
# the likelihood formula (Lik, s2), the threshold on F, missing values, KalmanRun's resid and states.
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)))
out <- list()
kf <- function(y, m, predict_first) {
  a <- as.vector(m$a); P <- m$P; Tm <- m$T; Z <- as.vector(m$Z); V <- m$V; h <- m$h
  n <- length(y); v <- F <- rep(NA_real_, n); Fna <- rep(NA_real_, n); st <- matrix(NA_real_, n, length(a))
  for (t in 1:n) {
    if (t > 1 || predict_first) { a <- as.vector(Tm %*% a); P <- Tm %*% P %*% t(Tm) + V }
    PZ <- as.vector(P %*% Z); Ft <- sum(Z * PZ) + h
    if (!is.na(y[t])) { v[t] <- y[t] - sum(Z * a); F[t] <- Ft; K <- PZ / Ft; a <- a + K * v[t]; P <- P - outer(K, PZ) } else Fna[t] <- Ft
    st[t, ] <- a
  }
  list(v = v, F = F, Fna = Fna, states = st, a = a, P = P)
}
forms <- function(y, m, predict_first) {
  r <- kf(y, m, predict_first); ok <- !is.na(y)
  S1 <- sum(log(r$F[ok])); S2 <- sum(r$v[ok]^2 / r$F[ok]); N <- sum(ok)
  keep <- ok & r$F < 1e4
  nu <- sum(keep); s1 <- sum(log(r$F[keep])); s2sum <- sum(r$v[keep]^2 / r$F[keep])
  list(N = N, nu = nu, S1 = S1, S2 = S2, s1_thr = s1, s2_thr = s2sum,
       s2_all = S2 / N, s2_thr_div_nu = s2sum / nu, Lik_all = 0.5 * (log(S2 / N) + S1 / N), Lik_thr = 0.5 * (log(s2sum / nu) + s1 / nu), Lik_thr_Nden = 0.5 * (log(s2sum / N) + s1 / N),
       Lik_scaled_all = 0.5 * (log(S2 / N) + S1 / N), Lik_nolog_s2 = 0.5 * (S1 + S2) / N)
}
set.seed(31)
y_arma <- as.vector(arima.sim(list(ar = 0.6, ma = 0.3), n = 60))
cases <- list(
  arma11 = list(y = y_arma, mod = makeARIMA(0.6, 0.3, numeric(0))),
  ar2_diff = list(y = cumsum(y_arma), mod = makeARIMA(c(0.5, -0.2), numeric(0), 1)),
  ma1 = list(y = y_arma, mod = makeARIMA(numeric(0), 0.4, numeric(0))),
  arma11_NA = list(y = replace(y_arma, c(5, 6, 30), NA), mod = makeARIMA(0.6, 0.3, numeric(0))),
  level = list(y = as.vector(Nile), mod = StructTS(Nile, "level")$model0),
  trend_ukgas = list(y = as.vector(log10(UKgas)), mod = StructTS(log10(UKgas), "trend")$model0)
)
for (nm in names(cases)) {
  y <- cases[[nm]]$y; m <- cases[[nm]][["mod"]]
  res <- list()
  for (nit in c(0L, 1L, 2L)) res[[paste0("nit", nit)]] <- cap({ k <- KalmanLike(y, m, nit = nit); list(Lik = k$Lik, s2 = k$s2) })
  res$update_names <- cap(names(attributes(KalmanLike(y, m, nit = 0L, update = TRUE))))
  res$forms_pf_false <- cap(forms(y, m, FALSE)); res$forms_pf_true <- cap(forms(y, m, TRUE))
  res$run <- cap({ k <- KalmanRun(y, m, nit = 0L); list(values = k$values, names = names(k), resid_head = head(k$resid, 4), states_dim = dim(k$states), states_head = head(as.vector(k$states[, 1]), 4)) })
  res$run_candidate_resid <- cap({ k <- KalmanRun(y, m, nit = 0L); r0 <- kf(y, m, FALSE); r1 <- kf(y, m, TRUE); list(pf_false_v = max(abs(k$resid - r0$v), na.rm = TRUE), pf_true_v = max(abs(k$resid - r1$v), na.rm = TRUE), pf_false_std = max(abs(k$resid - r0$v / sqrt(r0$F)), na.rm = TRUE), pf_false_states = max(abs(k$states - r0$states), na.rm = TRUE), pf_true_states = max(abs(k$states - r1$states), na.rm = TRUE), resid_na = which(is.na(k$resid))) })
  out[[nm]] <- res
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
