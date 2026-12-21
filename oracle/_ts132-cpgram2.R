# 1.32.0 experiment 9: cpgram's plotted values (from the recorded plot) for many lengths, tapers, frequencies, against candidates
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) { w <- character(0); v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("error:", conditionMessage(e))), warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }); if (length(w)) list(value = v, warnings = w) else v }
collect <- function(x, depth = 0) {
  if (depth > 6 || is.function(x)) return(list())
  if (is.numeric(x) || is.character(x) || is.logical(x)) return(list(x))
  if (is.list(x) || is.pairlist(x)) { r <- list(); for (e in as.list(x)) r <- c(r, collect(e, depth + 1)); return(r) }
  list()
}
plot_calls <- function(expr) {
  pdf(NULL); dev.control("enable"); on.exit(dev.off())
  expr
  dl <- recordPlot()[[1]]
  res <- list()
  for (i in seq_along(dl)) {
    e <- collect(dl[[i]])
    nm <- if (length(e) && is.character(e[[1]])) e[[1]][1] else ""
    if (nm == "C_plotXY" || nm == "C_plot_window") {
      nums <- Filter(function(z) is.numeric(z) && length(z) > 1, e[-1])
      res[[length(res) + 1]] <- c(list(kind = nm), nums)
    }
  }
  res
}
cand <- function(x, taper = 0.1, freq = 1) {
  x <- as.vector(x); x <- x[!is.na(x)]; xt <- as.vector(spec.taper(x - mean(x), taper))
  y <- Mod(fft(xt))^2 / length(xt); y[1] <- 0
  n <- length(xt); fr <- (0:(n %/% 2)) * freq / n
  list(fr = fr, y = y, n = n)
}
probe <- function(x, taper = 0.1) {
  fr <- frequency(x)
  pc <- plot_calls(cpgram(x, taper = taper))
  xy <- pc[[2]]; a <- pc[[3]]; b <- pc[[4]]
  list(n = length(x), npts = length(xy[[2]]), x = xy[[2]], cum = xy[[3]], band1 = list(a[[2]], a[[3]]), band2 = list(b[[2]], b[[3]]), window = list(pc[[1]][[2]], pc[[1]][[3]]))
}
out <- list()
set.seed(7)
for (n in c(2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 20, 46, 47, 48, 49, 50, 51, 100, 101)) {
  x <- ts(rnorm(n))
  out[[paste0("n", n)]] <- cap({ r <- probe(x); cc <- cand(x); y <- cc$y; fr <- cc$fr; k <- length(fr)
    full_cum <- cumsum(y[seq_len(k)]) / sum(y[seq_len(k)])
    list(npts = r$npts, n = n, k_cand = k, x_head = head(r$x, 4), x_tail = tail(r$x, 3), cum_tail = tail(r$cum, 3), maxdiff_untrimmed = if (r$npts == k) max(abs(full_cum - r$cum)) else NA,
         maxdiff_trimmed = if (r$npts == k - 1) max(abs((cumsum(y[1:(k - 1)]) / sum(y[1:(k - 1)])) - r$cum)) else NA,
         maxdiff_trimmed_sum_all = if (r$npts == k - 1) max(abs((cumsum(y[1:(k - 1)]) / sum(y[seq_len(k)])) - r$cum)) else NA,
         band1 = r$band1, band2 = r$band2, window = r$window, crit_cand_m_npts_minus1 = 1.358 / (sqrt(r$npts - 1) + 0.12 + 0.11 / sqrt(r$npts - 1)),
         crit_cand_m_k_minus1 = 1.358 / (sqrt(k - 1) + 0.12 + 0.11 / sqrt(k - 1)), crit_cand_n2 = 1.358 / (sqrt(n / 2) + 0.12 + 0.11 / sqrt(n / 2))) })
}
# taper
for (tp in c(0, 0.05, 0.25, 0.5)) out[[paste0("taper", tp)]] <- cap({ r <- probe(lh, tp); cc <- cand(lh, tp); k <- length(cc$fr); list(maxdiff = max(abs(cumsum(cc$y[1:k]) / sum(cc$y[1:k]) - r$cum))) })
out$taper_bad <- cap(probe(lh, 0.7))
# frequency: x axis scaled by frequency(x)
out$ldeaths <- cap({ r <- probe(ldeaths); cc <- cand(ldeaths, 0.1, 12); k <- length(cc$fr); list(npts = r$npts, x_head = head(r$x, 3), x_tail = tail(r$x, 3), maxdiff = max(abs(cumsum(cc$y[1:k]) / sum(cc$y[1:k]) - r$cum)), band1 = r$band1, band2 = r$band2, window = r$window) })
out$freq4 <- cap({ x <- ts(as.vector(lh), frequency = 4); r <- probe(x); list(x_tail = tail(r$x, 2), band1 = r$band1, band2 = r$band2, window = r$window) })
# NA removed
out$na <- cap({ x <- lh; x[c(3, 9)] <- NA; r <- probe(x); cc <- cand(x); k <- length(cc$fr); list(npts = r$npts, k = k, maxdiff = if (r$npts == k) max(abs(cumsum(cc$y[1:k]) / sum(cc$y[1:k]) - r$cum)) else NA) })
# a plain vector, a mean shift (demeaning but no detrending), a trend
out$vec <- cap({ r <- probe(as.vector(lh)); list(npts = r$npts, x_tail = tail(r$x, 1)) })
out$trend <- cap({ x <- ts(1:48 + rnorm(48)); r <- probe(x); cc <- cand(x); k <- length(cc$fr); list(maxdiff_demean_only = max(abs(cumsum(cc$y[1:k]) / sum(cc$y[1:k]) - r$cum))) })
out$const <- cap(probe(ts(rep(3, 20))))
out$mv <- cap(probe(ts.union(mdeaths, fdeaths)))
out$char <- cap(probe(c("a", "b", "c", "d")))
out$len1 <- cap(probe(ts(5)))
out$ar_resid <- cap({ f <- ar(lh, order.max = 9); r <- probe(f$resid); cc <- cand(f$resid); k <- length(cc$fr); list(npts = r$npts, n = length(cc$y), k = k, ok = if (r$npts == k) max(abs(cumsum(cc$y[1:k]) / sum(cc$y[1:k]) - r$cum)) else NA) })
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
