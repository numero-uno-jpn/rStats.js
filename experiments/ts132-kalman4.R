# 1.32.0 experiment 16: second probe of nit > 0 (candidates: the first nit observations are filtered but not counted in the likelihood)
suppressPackageStartupMessages(library(jsonlite))
set.seed(31)
y <- as.vector(arima.sim(list(ar = 0.6, ma = 0.3), n = 40))
m <- makeARIMA(0.6, 0.3, numeric(0))
filt <- function() {
  a <- as.vector(m$a); P <- m$P; Pn <- m$Pn; Tm <- m$T; Z <- as.vector(m$Z); V <- m$V; h <- m$h
  v <- F <- rep(0, length(y))
  for (l in 0:(length(y) - 1)) {
    if (l > 0) { a <- as.vector(Tm %*% a); Pn <- Tm %*% P %*% t(Tm) + V }
    v[l + 1] <- y[l + 1] - sum(Z * a); PZ <- as.vector(Pn %*% Z); F[l + 1] <- sum(Z * PZ) + h
    K <- PZ / F[l + 1]; a <- a + K * v[l + 1]; P <- Pn - outer(K, PZ)
  }
  list(v = v, F = F)
}
f <- filt(); n <- length(y); out <- list()
for (nit in 0:4) {
  act <- unlist(KalmanLike(y, m, nit = nit)); res <- list(actual = act)
  for (cut in c("first_nit_dropped", "last_nit_dropped", "first_nit_plus1_dropped")) {
    idx <- switch(cut, first_nit_dropped = (nit + 1):n, last_nit_dropped = 1:(n - nit), first_nit_plus1_dropped = (nit + 2):n)
    if (nit == 0 && cut != "first_nit_dropped") next
    nu <- length(idx); ssq <- sum(f$v[idx]^2 / f$F[idx]); sl <- sum(log(f$F[idx]))
    res[[cut]] <- c(0.5 * (log(ssq / nu) + sl / nu), ssq / nu)
    res[[paste0(cut, "_denN")]] <- c(0.5 * (log(ssq / n) + sl / n), ssq / n)
  }
  out[[paste0("nit", nit)]] <- res
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
