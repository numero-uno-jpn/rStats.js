# 1.32.0 experiment 11: StructTS defaults. Fits (level / trend / BSM) with their returned pieces: coef, loglik, loglik0, code, fitted,
# residuals, the initial and final Kalman model (model0, model); KalmanLike on model0 to find how loglik is built.
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) { w <- character(0); v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("error:", conditionMessage(e))), warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }); if (length(w)) list(value = v, warnings = w) else v }
mod <- function(m) { if (is.null(m)) return(NULL); list(names = names(m), a = as.vector(m$a), P = as.vector(m$P), Pn = as.vector(m$Pn), V = as.vector(m$V), h = m$h, T = as.vector(m$T), Z = as.vector(m$Z), dimT = dim(m$T), dimP = dim(m$P)) }
fitinfo <- function(f, full = TRUE) {
  list(names = names(f), coef = as.vector(f$coef), coefnames = names(f$coef), loglik = f$loglik, loglik0 = f$loglik0, code = f$code, cls = class(f),
       fitted = if (full) list(dim = dim(f$fitted), v = as.vector(f$fitted), tsp = tsp(f$fitted), colnames = colnames(f$fitted)) else NULL,
       residuals = if (full) list(v = as.vector(f$residuals), tsp = tsp(f$residuals), cls = class(f$residuals)) else NULL,
       model0 = mod(f$model0), model = mod(f$model), xtsp = f$xtsp, series = f$series, datatsp = tsp(f$data))
}
out <- list()
out$nile_level <- cap(fitinfo(StructTS(Nile, "level")))
out$nile_trend <- cap(fitinfo(StructTS(Nile, "trend")))
out$ukgas_trend <- cap(fitinfo(StructTS(log10(UKgas), "trend")))
out$ukgas_bsm <- cap(fitinfo(StructTS(log10(UKgas), "BSM")))
out$ukgas_level <- cap(fitinfo(StructTS(log10(UKgas), "level")))
out$jj_bsm <- cap(fitinfo(StructTS(log10(JohnsonJohnson), "BSM")))
out$airp_bsm <- cap(fitinfo(StructTS(log(AirPassengers), "BSM"), full = TRUE))
out$lh_level <- cap(fitinfo(StructTS(lh, "level")))
out$lh_trend <- cap(fitinfo(StructTS(lh, "trend")))
out$default_type_seasonal <- cap({ f <- StructTS(log10(UKgas)); list(coefnames = names(f$coef), n = length(f$coef)) })
out$default_type_nonseasonal <- cap({ f <- StructTS(Nile); list(coefnames = names(f$coef), n = length(f$coef)) })
out$type_partial <- cap(list(lev = names(StructTS(Nile, "lev")$coef), tr = names(StructTS(Nile, "tr")$coef), b = names(StructTS(log10(UKgas), "B")$coef)))
out$type_bad <- cap(StructTS(Nile, "foo"))
out$bsm_freq1 <- cap(StructTS(Nile, "BSM"))
out$bsm_freq1_lh <- cap(StructTS(lh, "BSM"))
# how loglik is built from KalmanLike on the initial model with the fitted variances
out$loglik_build <- cap({
  f <- StructTS(Nile, "level"); y <- as.vector(Nile); n <- length(y)
  kl <- KalmanLike(y, f$model0, nit = 0L)
  kl2 <- KalmanLike(y, f$model0, nit = 1L)
  list(coef = as.vector(f$coef), kl = kl, kl_nit1 = kl2, loglik = f$loglik, loglik0 = f$loglik0, n = n,
       cand1 = -n * kl$Lik - 0.5 * n * log(2 * pi), cand2 = -n * kl$Lik, cand3 = -n * kl$Lik - 0.5 * n * log(2 * pi) - 0.5 * n,
       diff_loglik_loglik0 = f$loglik - f$loglik0, half_n_log_2pi = 0.5 * n * log(2 * pi))
})
out$loglik_build_trend <- cap({
  f <- StructTS(log10(UKgas), "trend"); y <- as.vector(log10(UKgas)); n <- length(y); kl <- KalmanLike(y, f$model0, nit = 0L)
  list(kl = kl, loglik = f$loglik, loglik0 = f$loglik0, n = n, cand1 = -n * kl$Lik - 0.5 * n * log(2 * pi), cand2 = -n * kl$Lik, diff = f$loglik - f$loglik0, half_n_log_2pi = 0.5 * n * log(2 * pi))
})
# the diffuse prior: P0 versus var(x)
out$diffuse <- cap(lapply(list(Nile = Nile, lh = lh, ukgas = log10(UKgas), jj = log10(JohnsonJohnson)), function(x) { tp <- if (identical(x, Nile) || identical(x, lh)) "level" else "trend"; f <- StructTS(x, tp); list(varx = var(x), varx_over100 = var(x) / 100, P0 = as.vector(f$model0$P), a0 = as.vector(f$model0$a), first = as.vector(x)[1], V = as.vector(f$model0$V), h = f$model0$h) }))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
