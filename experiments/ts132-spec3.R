# 1.32.0 experiment 6: spec.pgram cross-spectrum zero frequency, pad rounding probes, small / degenerate series, NA, scale
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) { w <- character(0); v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("error:", conditionMessage(e))), warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }); if (length(w)) list(value = v, warnings = w) else v }
rd <- function(a, b) max(abs(a - b) / pmax(abs(b), 1e-300))
out <- list()
# --- cross spectrum with candidates for the zero frequency
cand_mv <- function(X, spans, taper = 0.1, zero = "avg", detrend = TRUE, demean = FALSE) {
  xfreq <- frequency(X); N0 <- nrow(X); Xm <- as.matrix(X)
  if (detrend) { t <- 1:N0 - (N0 + 1) / 2; st2 <- sum(t^2); Xm <- apply(Xm, 2, function(v) v - mean(v) - sum(v * t) * t / st2) } else if (demean) Xm <- apply(Xm, 2, function(v) v - mean(v))
  Xm <- apply(Xm, 2, function(v) as.vector(spec.taper(v, taper)))
  N <- nextn(N0); Xm <- rbind(Xm, matrix(0, N - N0, ncol(Xm)))
  f <- mvfft(Xm); u2 <- 1 - (5 / 8) * taper * 2
  k <- if (length(spans)) kernel("modified.daniell", spans %/% 2) else NULL
  p <- ncol(Xm); P <- array(0 + 0i, c(N, p, p))
  for (i in 1:p) for (j in 1:p) {
    v <- f[, i] * Conj(f[, j]) / (N0 * xfreq) / u2
    if (zero == "avg") v[1] <- 0.5 * (v[2] + v[N]) else if (zero == "I1") v[1] <- v[2] else if (zero == "re") v[1] <- Re(v[2]) else if (zero == "conjavg") v[1] <- v[1]
    P[, i, j] <- if (is.null(k)) v else kernapply(v, k, circular = TRUE)
  }
  nfq <- floor(N / 2); idx <- 2:(nfq + 1)
  coh <- NULL; ph <- NULL
  for (j in 2:p) for (i in 1:(j - 1)) { coh <- cbind(coh, Mod(P[idx, i, j])^2 / (Re(P[idx, i, i]) * Re(P[idx, j, j]))); ph <- cbind(ph, Arg(P[idx, i, j])) }
  list(coh = coh, phase = ph)
}
X3 <- { set.seed(11); ts(cbind(a = rnorm(60), b = rnorm(60) + 0.5 * (1:60) / 60, c = cumsum(rnorm(60))), frequency = 4, start = c(1990, 2)) }
mfX <- ts.union(mdeaths, fdeaths)
for (nm in c("X3", "mf")) {
  X <- if (nm == "X3") X3 else mfX
  a <- spec.pgram(X, spans = c(3, 3), plot = FALSE)
  for (z in c("avg", "I1", "re", "conjavg")) {
    cd <- cand_mv(X, c(3, 3), zero = z)
    dc <- abs(cd$coh - a$coh); dp <- abs(cd$phase - a$phase)
    out[[paste0("cross_", nm, "_", z)]] <- list(max_coh = max(dc), max_phase = max(dp), argmax_coh = which(dc == max(dc), arr.ind = TRUE)[1, ], n_bad_coh = sum(dc > 1e-9))
  }
}
# raw (no spans) coherency is 1 everywhere, phase = arg of the cross periodogram
for (nm in c("mf")) {
  a <- spec.pgram(mfX, plot = FALSE); cd <- cand_mv(mfX, NULL, zero = "avg")
  out$cross_raw <- list(coh_range = range(a$coh), max_phase = max(abs(cd$phase - a$phase)), first_phases = a$phase[1:3], cand_first = cd$phase[1:3])
}
a <- spec.pgram(mfX, spans = 3, detrend = FALSE, demean = TRUE, taper = 0.2, pad = 0.25, plot = FALSE)
out$cross_opts <- { cd <- cand_mv(mfX, 3, taper = 0.2, zero = "avg", detrend = FALSE, demean = TRUE); list(n.used = a$n.used, note = "pad ignored by the candidate, expect a mismatch in length", len_actual = nrow(a$coh), len_cand = nrow(cd$coh)) }
# --- the padded length: floor / round / ceil of N0 * pad, and floating-point corner cases (fast = FALSE)
used <- function(n, pad) { x <- ts(sin(1:n) + (1:n) %% 3); spec.pgram(x, pad = pad, fast = FALSE, plot = FALSE)$n.used }
probes <- list(c(10, 0.3), c(10, 0.7), c(10, 0.1), c(20, 0.15), c(50, 0.14), c(30, 0.1), c(7, 0.5), c(9, 0.5), c(11, 0.5), c(100, 0.07), c(100, 0.29), c(100, 0.57), c(3, 0.1 + 0.2), c(10, 0.6), c(35, 0.2), c(17, 0.3), c(6, 1/3), c(9, 1/3), c(12, 1/4 + 1e-12), c(12, 1/4 - 1e-12), c(10, 0.35), c(10, 0.25), c(10, 0.95), c(10, 2.0), c(10, 1.55), c(7, 1.2))
out$pad_probes <- lapply(probes, function(pp) { n <- pp[1]; pad <- pp[2]; u <- cap(used(n, pad)); list(n = n, pad = pad, used = u, floor_form = n + floor(n * pad), floor_total = floor(n * (1 + pad)), round_form = n + round(n * pad), ceil_form = n + ceiling(n * pad)) })
# --- small and degenerate series
for (n in 1:8) out[[paste0("len", n)]] <- cap({ r <- spec.pgram(ts(c(3, 1, 4, 1, 5, 9, 2, 6)[1:n]), plot = FALSE); list(freq = r$freq, spec = as.vector(r$spec), df = r$df, bandwidth = r$bandwidth, n.used = r$n.used) })
for (n in c(2, 3, 4, 5)) out[[paste0("len", n, "_nodetrend")]] <- cap({ r <- spec.pgram(ts(c(3, 1, 4, 1, 5, 9, 2, 6)[1:n]), detrend = FALSE, plot = FALSE); list(freq = r$freq, spec = as.vector(r$spec)) })
for (n in c(2, 3, 4, 5, 8)) out[[paste0("len", n, "_nodetrend_notaper")]] <- cap({ r <- spec.pgram(ts(c(3, 1, 4, 1, 5, 9, 2, 6)[1:n]), detrend = FALSE, taper = 0, plot = FALSE); list(freq = r$freq, spec = as.vector(r$spec)) })
out$len0 <- cap(spec.pgram(ts(numeric(0)), plot = FALSE))
out$len3_spans3 <- cap({ r <- spec.pgram(ts(c(3, 1, 4)), spans = 3, plot = FALSE); list(freq = r$freq, spec = as.vector(r$spec)) })
out$len4_spans3 <- cap({ r <- spec.pgram(ts(c(3, 1, 4, 1)), spans = 3, plot = FALSE); list(freq = r$freq, spec = as.vector(r$spec)) })
out$len5_spans3 <- cap({ r <- spec.pgram(ts(c(3, 1, 4, 1, 5)), spans = 3, fast = FALSE, plot = FALSE); list(freq = r$freq, spec = as.vector(r$spec)) })
out$len3_fast <- cap({ r <- spec.pgram(ts(c(3, 1, 4)), plot = FALSE); r$n.used })
out$len7_fast <- cap({ r <- spec.pgram(ts(c(3, 1, 4, 1, 5, 9, 2)), plot = FALSE); r$n.used })
# nextn for lengths: how n.used follows for n = 1..40 (fast)
out$fast_nused <- vapply(2:40, function(n) { r <- cap(spec.pgram(ts(sin(1:n) + (1:n) %% 3), plot = FALSE)); if (is.list(r)) r$n.used else NA_real_ }, 0)
# constant, zero
out$const <- cap({ r <- spec.pgram(ts(rep(5, 20)), plot = FALSE); list(spec = as.vector(r$spec), df = r$df) })
out$const_none <- cap({ r <- spec.pgram(ts(rep(5, 20)), detrend = FALSE, demean = FALSE, plot = FALSE); list(spec = as.vector(r$spec)) })
out$const_demean <- cap({ r <- spec.pgram(ts(rep(5, 20)), detrend = FALSE, demean = TRUE, plot = FALSE); list(spec = as.vector(r$spec)) })
out$zeros <- cap({ r <- spec.pgram(ts(rep(0, 20)), plot = FALSE); list(spec = as.vector(r$spec)) })
out$linear <- cap({ r <- spec.pgram(ts(1:20), plot = FALSE); list(spec = as.vector(r$spec)) })
out$const_mv <- cap({ r <- spec.pgram(ts(cbind(rep(1, 20), (1:20)^2 %% 7)), spans = 3, plot = FALSE); list(spec = as.vector(r$spec), coh = as.vector(r$coh), phase = as.vector(r$phase)) })
out$const_mv_raw <- cap({ r <- spec.pgram(ts(cbind(rep(1, 20), (1:20)^2 %% 7)), plot = FALSE); list(coh = as.vector(r$coh), phase = as.vector(r$phase)) })
# NA handling
xna <- lh; xna[10] <- NA
out$na_default <- cap(spec.pgram(xna, plot = FALSE))
out$na_omit <- cap({ r <- spec.pgram(xna, na.action = na.omit, plot = FALSE); list(n.used = r$n.used, orig.n = r$orig.n, spec = as.vector(r$spec)[1:4], freq = r$freq[1:3]) })
out$na_pass <- cap({ r <- spec.pgram(xna, na.action = na.pass, plot = FALSE); list(spec = as.vector(r$spec)[1:4]) })
xna2 <- lh; xna2[1] <- NA
out$na_omit_start <- cap({ r <- spec.pgram(xna2, na.action = na.omit, plot = FALSE); list(n.used = r$n.used, spec = as.vector(r$spec)[1:4]) })
out$na_interp <- cap({ r <- spec.pgram(xna, na.action = na.contiguous, plot = FALSE); list(n.used = r$n.used, orig.n = r$orig.n) })
out$inf_value <- cap({ x <- lh; x[5] <- Inf; r <- spec.pgram(x, na.action = na.pass, plot = FALSE); as.vector(r$spec)[1:3] })
mvna <- X3; mvna[5, 2] <- NA
out$mv_na <- cap(spec.pgram(mvna, plot = FALSE))
out$nan_vec <- cap(spec.pgram(c(1, 2, NaN, 4, 5, 6, 7, 8), plot = FALSE))
# scale
for (sc in c(1e-8, 1e8, 1e150, 1e-150)) out[[paste0("scale_", format(sc))]] <- cap({ r <- spec.pgram(lh * sc, spans = 3, plot = FALSE); list(ratio_to_unit = as.vector(r$spec)[1:3] / (as.vector(spec.pgram(lh, spans = 3, plot = FALSE)$spec)[1:3] * sc^2)) })
out$scale_1e200 <- cap({ r <- spec.pgram(lh * 1e200, plot = FALSE); as.vector(r$spec)[1:3] })
out$scale_1e160 <- cap({ r <- spec.pgram(lh * 1e160, plot = FALSE); as.vector(r$spec)[1:3] })
# large n
set.seed(8); big <- ts(rnorm(10007))
out$big_prime_fast <- cap({ r <- spec.pgram(big, plot = FALSE); list(n.used = r$n.used, nf = length(r$freq), spec3 = as.vector(r$spec)[1:3]) })
out$big_prime_nofast <- cap({ r <- spec.pgram(big, fast = FALSE, plot = FALSE); list(n.used = r$n.used, nf = length(r$freq), spec3 = as.vector(r$spec)[1:3]) })
# integer data, logical, character, list
out$logical <- cap({ r <- spec.pgram(c(TRUE, FALSE, TRUE, TRUE, FALSE, FALSE, TRUE, FALSE), plot = FALSE); as.vector(r$spec) })
out$char <- cap(spec.pgram(c("a", "b"), plot = FALSE))
out$plain_matrix <- cap({ set.seed(2); m <- matrix(rnorm(40), 20, 2); r <- spec.pgram(m, spans = 3, plot = FALSE); list(freq = r$freq[1:3], snames = r$snames, series = r$series, dimspec = dim(r$spec), coh = as.vector(r$coh)[1:3]) })
out$plain_matrix_named <- cap({ set.seed(2); m <- matrix(rnorm(40), 20, 2, dimnames = list(NULL, c("u", "v"))); r <- spec.pgram(m, spans = 3, plot = FALSE); list(snames = r$snames, series = r$series) })
out$series_name <- cap({ r <- spec.pgram(lh, plot = FALSE); list(series = r$series) })
out$series_name2 <- cap({ y <- lh + 1; r <- spec.pgram(y, plot = FALSE); list(series = r$series) })
out$one_col_ts <- cap({ r <- spec.pgram(ts(matrix(1:20 + c(0, 3, 1), 20, 1)), plot = FALSE); list(snames = r$snames, series = r$series, specdim = dim(r$spec), coh = r$coh) })
out$spec_matrix_dim_uni <- cap({ r <- spec.pgram(lh, plot = FALSE); list(isnull = is.null(dim(r$spec)), coh = is.null(r$coh), phase = is.null(r$phase), snames = r$snames) })
# the spectrum() wrapper
out$spectrum_pgram <- cap({ a <- spectrum(lh, spans = 3, plot = FALSE); b <- spec.pgram(lh, spans = 3, plot = FALSE); list(same = max(abs(a$spec - b$spec)), method = a$method) })
out$spectrum_ar <- cap({ a <- spectrum(lh, method = "a", plot = FALSE); b <- spec.ar(lh, plot = FALSE); list(same = max(abs(a$spec - b$spec)), method = a$method) })
out$spectrum_partial <- cap({ a <- spectrum(lh, method = "a", plot = FALSE); list(method = a$method) })
out$spectrum_bad <- cap(spectrum(lh, method = "x", plot = FALSE))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
