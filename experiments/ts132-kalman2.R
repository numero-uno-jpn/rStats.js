# 1.32.0 experiment 14: KalmanLike / KalmanRun semantics. Candidate: for each observation index l = 0, 1, ... the prediction
# a <- T a, Pn <- T P T' + V is made only when l > nit; otherwise the model's a and Pn are used as they are.
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)))
out <- list()
kf2 <- function(y, m, nit, thr = Inf, countNA = FALSE) {
  a <- as.vector(m$a); P <- m$P; Pn <- m$Pn; Tm <- m$T; Z <- as.vector(m$Z); V <- m$V; h <- m$h
  n <- length(y); v <- rep(NA_real_, n); F <- rep(NA_real_, n); st <- matrix(NA_real_, n, length(a)); ssq <- 0; sumlog <- 0; nu <- 0
  for (l in 0:(n - 1)) {
    if (l > nit) { a <- as.vector(Tm %*% a); Pn <- Tm %*% P %*% t(Tm) + V }
    if (!is.na(y[l + 1])) {
      vt <- y[l + 1] - sum(Z * a); PZ <- as.vector(Pn %*% Z); Ft <- sum(Z * PZ) + h
      v[l + 1] <- vt; F[l + 1] <- Ft
      if (Ft < thr) { ssq <- ssq + vt^2 / Ft; sumlog <- sumlog + log(Ft); nu <- nu + 1 }
      K <- PZ / Ft; a <- a + K * vt; P <- Pn - outer(K, PZ)
    } else { P <- Pn }
    st[l + 1, ] <- a
  }
  list(Lik = 0.5 * (log(ssq / nu) + sumlog / nu), s2 = ssq / nu, v = v, F = F, states = st, nu = nu, ssq = ssq, sumlog = sumlog, a = a, P = P, Pn = Pn)
}
set.seed(31)
y_arma <- as.vector(arima.sim(list(ar = 0.6, ma = 0.3), n = 60))
cases <- list(
  arma11 = list(y = y_arma, mod = makeARIMA(0.6, 0.3, numeric(0))),
  ar2_diff = list(y = cumsum(y_arma), mod = makeARIMA(c(0.5, -0.2), numeric(0), 1)),
  ma1 = list(y = y_arma, mod = makeARIMA(numeric(0), 0.4, numeric(0))),
  arma11_NA = list(y = replace(y_arma, c(5, 6, 30), NA), mod = makeARIMA(0.6, 0.3, numeric(0))),
  level = list(y = as.vector(Nile), mod = StructTS(Nile, "level")$model0),
  trend_ukgas = list(y = as.vector(log10(UKgas)), mod = StructTS(log10(UKgas), "trend")$model0),
  bsm_ukgas = list(y = as.vector(log10(UKgas)), mod = StructTS(log10(UKgas), "BSM")$model0),
  level_NA = list(y = replace(as.vector(Nile), c(20, 21, 50), NA), mod = StructTS(replace(Nile, c(20, 21, 50), NA), "level")$model0)
)
for (nm in names(cases)) {
  y <- cases[[nm]]$y; m <- cases[[nm]][["mod"]]
  res <- list()
  for (nit in c(0L, 1L, 2L, 5L)) for (thr in c(Inf, 1e4)) {
    r <- cap({ k <- KalmanLike(y, m, nit = nit); c0 <- kf2(y, m, nit, thr); list(actual = c(k$Lik, k$s2), cand = c(c0$Lik, c0$s2), diff = max(abs(c(k$Lik, k$s2) - c(c0$Lik, c0$s2))), nu = c0$nu) })
    res[[paste0("nit", nit, "_thr", thr)]] <- r
  }
  res$run <- cap({ k <- KalmanRun(y, m, nit = 0L); c0 <- kf2(y, m, 0L, Inf); list(values_diff = max(abs(k$values - c(c0$Lik, c0$s2))), resid_vs_v = max(abs(k$resid - c0$v), na.rm = TRUE), resid_vs_std = max(abs(k$resid - c0$v / sqrt(c0$F)), na.rm = TRUE), states = max(abs(k$states - c0$states), na.rm = TRUE), names_k = names(k)) })
  out[[nm]] <- res
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
