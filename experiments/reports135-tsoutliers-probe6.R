# 1.34.1 reports, tsoutliers probe 6: the outside reader (experiments/reports135-chatgpt-answer.md, item 5) says the
# first pass seasonally adjusts only when the strength of seasonality F = 1 - Var(R) / Var(Y - T) of the robust MSTL is
# at least 0.6, and uses the series itself otherwise. Probe 5's sweep (month 10 x 1.6, 40 x 0.5, 41 x f) with F and the
# flags of both branches next to tsoutliers(iterate = 1). Public calls only.
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
base <- as.numeric(USAccDeaths)
mk <- function(idx, f) { v <- base; v[idx] <- v[idx] * f; ts(v, frequency = 12) }
flags <- function(y) { r <- y - supsmu(seq_along(y), y)$y; q <- quantile(r, c(0.25, 0.75)); iqr <- diff(q); which(r < q[1] - 3 * iqr | r > q[2] + 3 * iqr) }
row <- function(x) {
  m <- mstl(x, robust = TRUE); rem <- as.numeric(remainder(m)); trend <- as.numeric(trendcycle(m)); y <- as.numeric(x)
  Fs <- max(0, 1 - var(rem) / var(y - trend))
  list(F = Fs, adjusted = flags(as.numeric(seasadj(m))), plain = flags(y), R = as.numeric(tsoutliers(x, iterate = 1)$index))
}
out <- list(R = R.version.string, forecast = as.character(packageVersion("forecast")),
  with10 = lapply(seq(0.5, 1, by = 0.025), function(f) c(list(f41 = f), row(mk(c(10, 40, 41), c(1.6, 0.5, f))))),
  without10 = lapply(seq(0.5, 1, by = 0.025), function(f) c(list(f41 = f), row(mk(c(40, 41), c(0.5, f))))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
