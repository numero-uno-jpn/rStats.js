# 1.32.0 experiment 24: makeARIMA (fields, SSinit, kappa), KalmanForecast (against the textbook extrapolation and predict.Arima),
# KalmanSmooth and tsSmooth (against a Durbin-Koopman backward recursion written here), missing values and edge cases
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) { w <- character(0); v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("error:", conditionMessage(e))), warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }); if (length(w)) list(value = v, warnings = w) else v }
mi <- function(m) list(names = names(m), phi = as.vector(m$phi), theta = as.vector(m$theta), Delta = as.vector(m$Delta), Z = as.vector(m$Z), a = as.vector(m$a), P = as.vector(m$P), T = as.vector(m$T), V = as.vector(m$V), h = m$h, Pn = as.vector(m$Pn), dimT = dim(m$T), SSinit = m$SSinit)
out <- list()
out$mk_ar1 <- cap(mi(makeARIMA(0.6, numeric(0), numeric(0))))
out$mk_ma1 <- cap(mi(makeARIMA(numeric(0), 0.4, numeric(0))))
out$mk_arma11 <- cap(mi(makeARIMA(0.6, 0.3, numeric(0))))
out$mk_arma21 <- cap(mi(makeARIMA(c(0.5, -0.2), 0.4, numeric(0))))
out$mk_ar1_d1 <- cap(mi(makeARIMA(0.6, numeric(0), 1)))
out$mk_ar1_d2 <- cap(mi(makeARIMA(0.6, numeric(0), c(2, -1))))
out$mk_white <- cap(mi(makeARIMA(numeric(0), numeric(0), numeric(0))))
out$mk_white_d1 <- cap(mi(makeARIMA(numeric(0), numeric(0), 1)))
out$mk_kappa <- cap(mi(makeARIMA(0.6, 0.3, 1, kappa = 100)))
out$mk_ross <- cap(mi(makeARIMA(c(0.5, -0.2), 0.4, numeric(0), SSinit = "Rossignol2011")))
out$mk_gard <- cap(mi(makeARIMA(c(0.5, -0.2), 0.4, numeric(0), SSinit = "Gardner1980")))
out$mk_ross_unit <- cap(mi(makeARIMA(0.999, numeric(0), numeric(0), SSinit = "Rossignol2011")))
out$mk_gard_unit <- cap(mi(makeARIMA(0.999, numeric(0), numeric(0), SSinit = "Gardner1980")))
out$mk_gard_nonstat <- cap(mi(makeARIMA(1.1, numeric(0), numeric(0))))
out$mk_ross_nonstat <- cap(mi(makeARIMA(1.1, numeric(0), numeric(0), SSinit = "Rossignol2011")))
out$mk_gard_unit1 <- cap(mi(makeARIMA(1, numeric(0), numeric(0))))
out$mk_gard_ma_noninv <- cap(mi(makeARIMA(numeric(0), 2, numeric(0))))
out$mk_ss_bad <- cap(mi(makeARIMA(0.5, numeric(0), numeric(0), SSinit = "foo")))
out$mk_seasonal_like <- cap({ m <- makeARIMA(c(0.5, rep(0, 10), 0.3, -0.15), c(0.4, rep(0, 10), 0.2, 0.08), numeric(0)); list(dimT = dim(m$T), Pn_diag = diag(m$Pn)[1:4], h = m$h) })
out$mk_arma_ross_vs_gardner <- cap({ a <- makeARIMA(c(0.5, -0.2), c(0.4, 0.1), numeric(0), SSinit = "Gardner1980"); b <- makeARIMA(c(0.5, -0.2), c(0.4, 0.1), numeric(0), SSinit = "Rossignol2011"); max(abs(a$Pn - b$Pn)) })
# Pn against a direct solution: Pn = T Pn T' + V
out$mk_pn_fixed_point <- cap({ m <- makeARIMA(c(0.5, -0.2), c(0.4, 0.1), numeric(0)); max(abs(m$Pn - (m$T %*% m$Pn %*% t(m$T) + m$V))) })
out$mk_V <- cap({ m <- makeARIMA(0.6, 0.3, numeric(0)); list(V = as.vector(m$V), R = c(1, 0.3), RRt = as.vector(outer(c(1, 0.3), c(1, 0.3)))) })
# KalmanForecast
fit <- arima(lh, c(1, 0, 1)); mod <- fit$model
fc <- function(m, n) { a <- as.vector(m$a); P <- m$P; Z <- as.vector(m$Z); pr <- vv <- numeric(n); for (i in 1:n) { a <- as.vector(m$T %*% a); P <- m$T %*% P %*% t(m$T) + m$V; pr[i] <- sum(Z * a); vv[i] <- sum(Z * as.vector(P %*% Z)) + m$h }; list(pred = pr, var = vv) }
out$fcst <- cap({ k <- KalmanForecast(6, mod); c0 <- fc(mod, 6); list(pred = k$pred, var = k$var, names = names(k), d_pred = max(abs(k$pred - c0$pred)), d_var = max(abs(k$var - c0$var))) })
out$fcst_vs_predict <- cap({ k <- KalmanForecast(6, mod); p <- predict(fit, n.ahead = 6); list(d_pred = max(abs(k$pred + fit$coef["intercept"] - p$pred)), d_se = max(abs(sqrt(k$var * fit$sigma2) - p$se))) })
out$fcst_update <- cap({ k <- KalmanForecast(3, mod, update = TRUE); m2 <- attr(k, "mod"); list(attrnames = names(attributes(k)), a = as.vector(m2$a), P = as.vector(m2$P), Pn = as.vector(m2$Pn), mod_names = names(m2), orig_a = as.vector(mod$a), orig_Pn = as.vector(mod$Pn) , orig_P = as.vector(mod$P)) })
out$fcst_update_chain <- cap({ k1 <- KalmanForecast(3, mod, update = TRUE); k2 <- KalmanForecast(3, attr(k1, "mod")); k6 <- KalmanForecast(6, mod); list(pred = c(k1$pred, k2$pred), pred6 = k6$pred, var = c(k1$var, k2$var), var6 = k6$var) })
out$fcst_n0 <- cap(KalmanForecast(0, mod)); out$fcst_n1 <- cap(KalmanForecast(1, mod)); out$fcst_nneg <- cap(KalmanForecast(-1, mod)); out$fcst_nNA <- cap(KalmanForecast(NA, mod)); out$fcst_nfrac <- cap(KalmanForecast(2.7, mod))
out$fcst_default_n <- cap(length(KalmanForecast(mod = mod)$pred))
out$fcst_diff <- cap({ f2 <- arima(log(AirPassengers), c(0, 1, 1), seasonal = c(0, 1, 1)); k <- KalmanForecast(5, f2$model); p <- predict(f2, n.ahead = 5); list(d_pred = max(abs(k$pred - p$pred)), d_se = max(abs(sqrt(k$var * f2$sigma2) - p$se)), dimT = dim(f2$model$T)) })
out$fcst_structts <- cap({ f <- StructTS(log10(UKgas), "BSM"); k <- KalmanForecast(8, f$model); c0 <- fc(f$model, 8); list(pred = k$pred, var = k$var, d_pred = max(abs(k$pred - c0$pred)), d_var = max(abs(k$var - c0$var))) })
out$fcst_structts_level <- cap({ f <- StructTS(Nile, "level"); k <- KalmanForecast(4, f$model); c0 <- fc(f$model, 4); list(pred = k$pred, var = k$var, d_pred = max(abs(k$pred - c0$pred)), d_var = max(abs(k$var - c0$var))) })
# KalmanSmooth: a Durbin-Koopman backward recursion
smooth_dk <- function(y, m) {
  n <- length(y); p <- length(m$a); Tm <- m$T; Z <- as.vector(m$Z); V <- m$V; h <- m$h
  a <- as.vector(m$a); P <- m$P
  A <- matrix(0, n, p); PP <- array(0, c(n, p, p)); v <- F <- rep(NA_real_, n); K <- matrix(0, n, p)
  for (t in 1:n) {
    a <- as.vector(Tm %*% a); P <- Tm %*% P %*% t(Tm) + V
    A[t, ] <- a; PP[t, , ] <- P
    if (!is.na(y[t])) { PZ <- as.vector(P %*% Z); F[t] <- sum(Z * PZ) + h; v[t] <- y[t] - sum(Z * a); Kt <- PZ / F[t]; K[t, ] <- Kt; a <- a + Kt * v[t]; P <- P - outer(Kt, PZ) }
  }
  r <- numeric(p); N <- matrix(0, p, p); sm <- matrix(0, n, p); sv <- array(0, c(n, p, p))
  for (t in n:1) {
    if (!is.na(y[t])) { L <- diag(p) - outer(K[t, ], Z); r <- Z * v[t] / F[t] + t(L) %*% r; N <- outer(Z, Z) / F[t] + t(L) %*% N %*% L } else { r <- r; N <- N }
    r <- as.vector(r)
    sm[t, ] <- A[t, ] + as.vector(PP[t, , ] %*% r); sv[t, , ] <- PP[t, , ] - PP[t, , ] %*% N %*% PP[t, , ]
    r <- as.vector(t(Tm) %*% r); N <- t(Tm) %*% N %*% Tm
  }
  list(smooth = sm, var = sv)
}
ks <- function(y, m, nit = 0L) { k <- KalmanSmooth(y, m, nit = nit); c0 <- smooth_dk(y, m)
  list(names = names(k), dim_smooth = dim(k$smooth), dim_var = dim(k$var), d_smooth = max(abs(k$smooth - c0$smooth)), d_var = max(abs(k$var - c0$var)), smooth_head = as.vector(k$smooth)[1:3], var_head = as.vector(k$var)[1:3]) }
out$ks_level <- cap({ f <- StructTS(Nile, "level"); ks(as.vector(Nile), f$model0) })
out$ks_trend <- cap({ f <- StructTS(log10(UKgas), "trend"); ks(as.vector(log10(UKgas)), f$model0) })
out$ks_bsm <- cap({ f <- StructTS(log10(UKgas), "BSM"); ks(as.vector(log10(UKgas)), f$model0) })
out$ks_level_na <- cap({ x <- Nile; x[c(20, 21, 50)] <- NA; f <- StructTS(x, "level"); ks(as.vector(x), f$model0) })
out$ks_arma <- cap({ y <- as.vector(lh) - fit$coef["intercept"]; ks(y, fit$model) })
out$ks_arma_nit1 <- cap({ y <- as.vector(lh) - fit$coef["intercept"]; ks(y, fit$model, 1L) })
out$ks_arima_diff <- cap({ f2 <- arima(log(AirPassengers), c(0, 1, 1)); ks(as.vector(log(AirPassengers)), f2$model) })
out$ks_na_end <- cap({ x <- Nile; x[98:100] <- NA; f <- StructTS(x, "level"); ks(as.vector(x), f$model0) })
out$ks_len1 <- cap(KalmanSmooth(5, StructTS(Nile, "level")$model0))
out$ks_len2 <- cap({ f <- StructTS(Nile, "level"); ks(c(1100, 1130), f$model0) })
# tsSmooth
out$tss_level <- cap({ f <- StructTS(Nile, "level"); s <- tsSmooth(f); k <- KalmanSmooth(as.vector(Nile), f$model0); list(cls = class(s), tsp = tsp(s), dim = dim(s), d = max(abs(as.vector(s) - as.vector(k$smooth))), head = as.vector(s)[1:3]) })
out$tss_trend <- cap({ f <- StructTS(log10(UKgas), "trend"); s <- tsSmooth(f); k <- KalmanSmooth(as.vector(log10(UKgas)), f$model0); list(cls = class(s), tsp = tsp(s), dim = dim(s), colnames = colnames(s), d = max(abs(as.matrix(s) - k$smooth))) })
out$tss_bsm <- cap({ f <- StructTS(log10(UKgas), "BSM"); s <- tsSmooth(f); k <- KalmanSmooth(as.vector(log10(UKgas)), f$model0); list(cls = class(s), tsp = tsp(s), dim = dim(s), colnames = colnames(s), d = max(abs(as.matrix(s) - k$smooth[, 1:3])), head = as.vector(s)[1:3]) })
out$tss_bsm_sum_vs_data <- cap({ f <- StructTS(log10(UKgas), "BSM"); s <- tsSmooth(f); list(max_resid = max(abs(as.vector(log10(UKgas)) - as.vector(s[, 1] + s[, 3])))) })
out$tss_na <- cap({ x <- Nile; x[c(20, 21, 50)] <- NA; f <- StructTS(x, "level"); s <- tsSmooth(f); list(s20 = as.vector(s)[20:21], n = length(s)) })
out$tss_arima <- cap(tsSmooth(arima(lh, c(1, 0, 0))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
