# 1.34.0 X2 probe 4: candidates for tsoutliers' first pass where it flags 10 and 40 but not 41 (probe 3): the
# remainder with supsmu on time(x) instead of 1:n, the plain mstl remainder, a non-robust mstl, and the flags of each
# with the 3 IQR fences; and tsoutliers on the series with only one of the adjacent pair planted. Public calls only.
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
out <- list()
base <- as.numeric(USAccDeaths)
mk <- function(idx, f) { v <- base; v[idx] <- v[idx] * f; ts(v, frequency = 12) }
fl <- function(res) { q <- quantile(res, c(0.25, 0.75), na.rm = TRUE); iqr <- diff(q); which(res < q[1] - 3 * iqr | res > q[2] + 3 * iqr) }
cand <- function(x) {
  m <- mstl(x, robust = TRUE); adj <- seasadj(m)
  list(
    r_index = fl(as.numeric(adj) - supsmu(seq_along(adj), as.numeric(adj))$y),
    r_time = fl(as.numeric(adj) - supsmu(as.numeric(time(adj)), as.numeric(adj))$y),
    r_rem = fl(as.numeric(remainder(m))),
    r_nonrobust = { m2 <- mstl(x); a2 <- as.numeric(seasadj(m2)); fl(a2 - supsmu(seq_along(a2), a2)$y) },
    it1 = as.numeric(tsoutliers(x, iterate = 1)$index), it2 = as.numeric(tsoutliers(x, iterate = 2)$index))
}
out$pair <- cand(mk(c(10, 40, 41), c(1.6, 0.5, 0.55)))
out$pair_only <- cand(mk(c(40, 41), c(0.5, 0.55)))
out$single <- cand(mk(c(10, 40), c(1.6, 0.5)))
out$triple <- cand(mk(c(40, 41, 42), c(0.5, 0.55, 0.6)))
out$far <- cand(mk(c(10, 40, 50), c(1.6, 0.5, 0.55)))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
