# 1.32.0 experiment 5: candidate formulas for spec.pgram (scaling, taper correction, the zero frequency, coherency/phase signs,
# df and bandwidth, the padded length) rebuilt from spec.taper, fft and kernapply and compared with spec.pgram's output
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)))
rd <- function(a, b) max(abs(a - b) / pmax(abs(b), 1e-300))
out <- list()
# --- univariate rebuild
cand <- function(x, taper = 0.1, pad = 0, fast = TRUE, demean = FALSE, detrend = TRUE, spans = NULL, zero = "orig", scaleN = "N0", u2mode = "u2") {
  xfreq <- frequency(x); xv <- as.vector(x); N0 <- length(xv)
  if (detrend) { t <- 1:N0 - (N0 + 1) / 2; st2 <- sum(t^2); xv <- xv - mean(xv) - sum(xv * t) * t / st2 } else if (demean) xv <- xv - mean(xv)
  xv <- as.vector(spec.taper(xv, taper))
  Nn <- if (pad > 0) N0 + floor(N0 * pad) else N0
  if (fast) Nn <- nextn(Nn)
  xp <- c(xv, rep(0, Nn - N0))
  f <- fft(xp); pg <- Mod(f)^2 / (switch(scaleN, N0 = N0, N = Nn) * xfreq)
  u2 <- (1 - (5 / 8) * taper * 2); pg <- pg / u2
  if (!is.null(spans)) {
    k <- kernel("modified.daniell", spans %/% 2)
    if (zero == "I1") pg[1] <- pg[2] else if (zero == "zero") pg[1] <- 0 else if (zero == "avg") pg[1] <- 0.5 * (pg[2] + pg[Nn])
    pg <- kernapply(pg, k, circular = TRUE)
  }
  nfq <- floor(Nn / 2)
  list(freq = (1:nfq) * xfreq / Nn, spec = pg[2:(nfq + 1)])
}
chk <- function(x, ...) { a <- spec.pgram(x, ..., plot = FALSE); cc <- cand(x, ...); list(rel_spec = rd(cc$spec, as.vector(a$spec)), rel_freq = rd(cc$freq, a$freq)) }
out$lh_default <- chk(lh)
out$lh_taper0 <- chk(lh, taper = 0)
out$lh_taper25 <- chk(lh, taper = 0.25)
out$lh_taper5 <- chk(lh, taper = 0.5)
out$lh_nodetrend_demean <- chk(lh, detrend = FALSE, demean = TRUE)
out$lh_none <- chk(lh, detrend = FALSE, demean = FALSE)
out$lh_pad <- chk(lh, pad = 0.5)
out$lh47_pad03 <- chk(lh[1:47], pad = 0.3)
out$lh47_pad03_nofast <- chk(lh[1:47], pad = 0.3, fast = FALSE)
out$lh47_nofast <- chk(lh[1:47], fast = FALSE)
out$lh47_fast <- chk(lh[1:47])
out$ldeaths <- chk(ldeaths)
out$ldeaths_pad_nofast <- chk(ldeaths, pad = 0.3, fast = FALSE)
out$deltat <- chk(ts(as.vector(lh), deltat = 0.1))
# the scaling variants if the default fails
cc <- function(x, ...) { a <- spec.pgram(x, ..., plot = FALSE); list(scaleN_N = rd(cand(x, ..., scaleN = "N")$spec, as.vector(a$spec))) }
out$pad_scaleN <- cc(lh, pad = 0.5)
out$fast_scaleN <- cc(lh[1:47])
# --- the zero frequency (designed: a big mean, no demean, no detrend, no taper, daniell(1) smoother)
set.seed(21)
y <- ts(100 + rnorm(40))
for (z in c("orig", "I1", "zero", "avg")) {
  a <- spec.pgram(y, spans = 3, taper = 0, detrend = FALSE, demean = FALSE, plot = FALSE)
  cc2 <- cand(y, spans = 3, taper = 0, detrend = FALSE, demean = FALSE, zero = z)
  out[[paste0("zero_", z)]] <- list(rel = rd(cc2$spec, as.vector(a$spec)), first_actual = as.vector(a$spec)[1:2], first_cand = cc2$spec[1:2])
}
# the zero frequency at Nyquist side: N even / odd, spans 5
y47 <- ts(100 + rnorm(47)); y40 <- ts(100 + rnorm(40))
for (nm in c("y47", "y40")) {
  yy <- if (nm == "y47") y47 else y40
  for (z in c("orig", "I1", "zero", "avg")) {
    a <- spec.pgram(yy, spans = 5, taper = 0, detrend = FALSE, demean = FALSE, fast = FALSE, plot = FALSE)
    cc2 <- cand(yy, spans = 5, taper = 0, detrend = FALSE, demean = FALSE, fast = FALSE, zero = z)
    out[[paste0("zero5_", nm, "_", z)]] <- list(rel = rd(cc2$spec, as.vector(a$spec)))
  }
}
# smoothed, with taper and demean (default detrend)
chk2 <- function(x, spans, ...) { a <- spec.pgram(x, spans = spans, ..., plot = FALSE); cd <- cand(x, spans = spans, ..., zero = "I1"); list(rel_spec = rd(cd$spec, as.vector(a$spec))) }
out$sm_lh_3 <- chk2(lh, 3)
out$sm_lh_5 <- chk2(lh, 5)
out$sm_ldeaths_33 <- { a <- spec.pgram(ldeaths, spans = c(3, 3), plot = FALSE); NULL }
# --- df and bandwidth: candidate formulas
dfbw <- function(x, taper, N, kk, xfreq = 1) { u2 <- 1 - (5 / 8) * taper * 2; u4 <- 1 - (93 / 128) * taper * 2
  list(df = (if (is.null(kk)) 2 else df.kernel(kk)) / (u4 / u2^2), bw = (if (is.null(kk)) bandwidth.kernel(kernel(1)) else bandwidth.kernel(kk)) * xfreq / N) }
dd <- list()
for (cs in list(list(taper = 0.1, spans = NULL), list(taper = 0, spans = 3), list(taper = 0.25, spans = c(3, 5)), list(taper = 0.5, spans = c(5, 7)), list(taper = 0.05, spans = 9), list(taper = 0.3, spans = NULL))) {
  for (xx in list(lh, ldeaths)) {
    a <- if (is.null(cs$spans)) spec.pgram(xx, taper = cs$taper, plot = FALSE) else spec.pgram(xx, taper = cs$taper, spans = cs$spans, plot = FALSE)
    kk <- if (is.null(cs$spans)) NULL else kernel("modified.daniell", cs$spans %/% 2)
    b <- dfbw(xx, cs$taper, a$n.used, kk, frequency(xx))
    dd[[length(dd) + 1]] <- list(taper = cs$taper, spans = cs$spans, df_actual = a$df, df_cand = b$df, bw_actual = a$bandwidth, bw_cand = b$bw)
  }
}
out$dfbw <- dd
out$dfbw_reldiff <- max(vapply(dd, function(z) max(abs(z$df_actual / z$df_cand - 1), abs(z$bw_actual / z$bw_cand - 1)), 0))
# the pad with u2: df uses taper but pad does not enter df
a1 <- spec.pgram(lh, pad = 0.5, plot = FALSE); a0 <- spec.pgram(lh, plot = FALSE)
out$pad_df <- list(df_pad = a1$df, df_nopad = a0$df, bw_pad = a1$bandwidth, bw_nopad = a0$bandwidth)
# --- coherency and phase
cand_mv <- function(X, spans, taper = 0.1, sign = 1) {
  xfreq <- frequency(X); N0 <- nrow(X); Xm <- as.matrix(X)
  t <- 1:N0 - (N0 + 1) / 2; st2 <- sum(t^2)
  Xm <- apply(Xm, 2, function(v) v - mean(v) - sum(v * t) * t / st2)
  Xm <- apply(Xm, 2, function(v) as.vector(spec.taper(v, taper)))
  N <- nextn(N0); Xm <- rbind(Xm, matrix(0, N - N0, ncol(Xm)))
  f <- mvfft(Xm); u2 <- 1 - (5 / 8) * taper * 2
  k <- kernel("modified.daniell", spans %/% 2)
  p <- ncol(Xm); P <- array(0 + 0i, c(N, p, p))
  for (i in 1:p) for (j in 1:p) { v <- f[, i] * Conj(f[, j]) / (N0 * xfreq) / u2; v[1] <- v[2]; P[, i, j] <- kernapply(v, k, circular = TRUE) }
  nfq <- floor(N / 2); idx <- 2:(nfq + 1)
  spec <- sapply(1:p, function(i) Re(P[idx, i, i]))
  coh <- NULL; ph <- NULL
  for (j in 2:p) for (i in 1:(j - 1)) { coh <- cbind(coh, Mod(P[idx, i, j])^2 / (Re(P[idx, i, i]) * Re(P[idx, j, j]))); ph <- cbind(ph, sign * Arg(P[idx, i, j])) }
  list(spec = spec, coh = coh, phase = ph)
}
for (nm in c("mf", "X3")) {
  X <- if (nm == "mf") ts.union(mdeaths, fdeaths) else { set.seed(11); ts(cbind(a = rnorm(60), b = rnorm(60) + 0.5 * (1:60) / 60, c = cumsum(rnorm(60))), frequency = 4, start = c(1990, 2)) }
  a <- spec.pgram(X, spans = c(3, 3), plot = FALSE)
  for (sg in c(1, -1)) {
    cd <- cand_mv(X, c(3, 3), sign = sg)
    out[[paste0("mv_", nm, "_sign", sg)]] <- list(rel_spec = rd(cd$spec, a$spec), rel_coh = rd(cd$coh, a$coh), maxabs_phase = max(abs(cd$phase - a$phase)), dims = list(spec = dim(a$spec), coh = dim(a$coh), phase = dim(a$phase)))
  }
}
out$mv_names <- { a <- spec.pgram(ts.union(mdeaths, fdeaths), spans = c(3, 3), plot = FALSE); list(snames = a$snames, series = a$series, colnames_spec = colnames(a$spec), colnames_coh = colnames(a$coh), dimnames_phase = dimnames(a$phase)) }
a3 <- spec.pgram(ts.union(a = mdeaths, b = fdeaths, c = ldeaths), spans = 3, plot = FALSE)
out$mv3_cols <- list(snames = a3$snames, dim_coh = dim(a3$coh), colnames_coh = colnames(a3$coh), dim_spec = dim(a3$spec))
# check coherency column order for 3 series: column i + (j-1)(j-2)/2 is (i, j)
f3 <- cand_mv(ts.union(a = mdeaths, b = fdeaths, c = ldeaths), 3)
out$mv3_order <- list(rel_coh = rd(f3$coh, a3$coh), maxabs_phase = max(abs(f3$phase - a3$phase)))
# coherency range and exact cases: an exact linear relation, shifted copy, independent
set.seed(5); e <- rnorm(80); xx <- ts(cbind(e, 2 * e, c(e[-1], 0) , rnorm(80)))
r <- spec.pgram(xx, spans = c(3, 3), plot = FALSE)
out$coh_exact <- list(range_12 = range(r$coh[, 1]), phase_12 = range(r$phase[, 1]), range_13 = range(r$coh[, 2]), coh_14 = mean(r$coh[, 3]))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
