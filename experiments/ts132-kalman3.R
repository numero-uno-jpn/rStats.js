# 1.32.0 experiment 15: what nit > 0 does in KalmanLike (designed probe: brute force over which of the first steps skip the prediction,
# and which covariance they use: the model's Pn as given, or the updated P)
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)))
set.seed(31)
y <- as.vector(arima.sim(list(ar = 0.6, ma = 0.3), n = 40))
m <- makeARIMA(0.6, 0.3, numeric(0))
run <- function(skip, usePn, nit = 0) {
  a <- as.vector(m$a); P <- m$P; Pn <- m$Pn; Tm <- m$T; Z <- as.vector(m$Z); V <- m$V; h <- m$h
  ssq <- 0; sumlog <- 0
  for (l in 0:(length(y) - 1)) {
    if (!(l %in% skip)) { a <- as.vector(Tm %*% a); Pn <- Tm %*% P %*% t(Tm) + V }
    else if (!usePn) Pn <- Tm %*% P %*% t(Tm) + V   # use P-derived covariance but no change of a
    vt <- y[l + 1] - sum(Z * a); PZ <- as.vector(Pn %*% Z); Ft <- sum(Z * PZ) + h
    ssq <- ssq + vt^2 / Ft; sumlog <- sumlog + log(Ft); K <- PZ / Ft; a <- a + K * vt; P <- Pn - outer(K, PZ)
  }
  c(0.5 * (log(ssq / length(y)) + sumlog / length(y)), ssq / length(y))
}
out <- list(pn = m$Pn, P = m$P, a = m$a)
for (nit in 0:4) {
  act <- unlist(KalmanLike(y, m, nit = nit)); res <- list(actual = act)
  hits <- list()
  for (mask in 0:15) { skip <- which(bitwAnd(mask, 2^(0:3)) > 0) - 1; for (usePn in c(TRUE, FALSE)) { v <- cap(run(skip, usePn)); if (is.numeric(v) && max(abs(v - act)) < 1e-9) hits[[length(hits) + 1]] <- list(skip = skip, usePn = usePn) } }
  res$hits <- hits
  out[[paste0("nit", nit)]] <- res
}
# nit larger than n, negative
out$nit_big <- cap(unlist(KalmanLike(y, m, nit = 100L)))
out$nit_neg <- cap(unlist(KalmanLike(y, m, nit = -1L)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
