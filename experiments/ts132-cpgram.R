# 1.32.0 experiment 8: what cpgram draws. The plot's numeric arguments are read from the recorded plot (the display list of a
# pdf(NULL) device: only the numbers and strings passed to the drawing primitives are collected, never a function), then
# compared with candidate formulas for the cumulative periodogram and the 95% band.
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)))
collect <- function(x, depth = 0) {
  if (depth > 6) return(list())
  if (is.function(x)) return(list())
  if (is.numeric(x) || is.character(x) || is.logical(x)) return(list(if (length(x) > 300) x[seq_len(300)] else x))
  if (is.list(x) || is.pairlist(x)) { r <- list(); for (e in as.list(x)) r <- c(r, collect(e, depth + 1)); return(r) }
  list()
}
rec <- function(expr) {
  pdf(NULL); dev.control("enable"); on.exit(dev.off())
  expr
  p <- recordPlot()
  dl <- p[[1]]
  lapply(seq_along(dl), function(i) collect(dl[[i]]))
}
out <- list()
r <- cap(rec(cpgram(lh)))
out$lh_record <- r
out$lh_record_len <- if (is.list(r)) length(r) else NA
# the candidate: periodogram of the demeaned (not detrended), tapered series
cand <- function(x, taper = 0.1) {
  x <- as.vector(x); x <- x[!is.na(x)]; xt <- as.vector(spec.taper(x - mean(x), taper))
  y <- Mod(fft(xt))^2 / length(xt); y[1] <- 0
  n <- length(xt); fr <- (0:(n %/% 2)) / n
  y <- y[seq_along(fr)]
  list(freq = fr, cum = cumsum(y) / sum(y))
}
cc <- cand(lh)
out$cand_lh <- list(freq = cc$freq, cum = cc$cum)
out$cand_lh_even_trim <- { fr <- cc$freq; list(n = length(fr)) }
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
