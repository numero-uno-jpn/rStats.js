# 1.34.0 X3 (experiments/check134-X3-log.md): follow-up probes. (1) smoothEnds with k larger than the series, to see how
# R's windows are bounded; (2) stl with robustness on a constant series with one spike, the weights and components
# after 1 to 4 outer passes, to see what R's loess does where all weights of a window are 0.
suppressPackageStartupMessages(library(jsonlite))
out <- list(version = R.version.string)
se <- list()
for (y in list(c(1, 5, 2), c(1, 5, 2, 8), c(1, 5, 2, 8, 3), c(9, 1, 5, 2, 8, 3))) for (k in c(3, 5, 7, 9, 11)) {
  se[[paste(paste(y, collapse = ","), k)]] <- tryCatch(smoothEnds(y, k = k), error = function(e) conditionMessage(e))
}
out$smoothEnds <- se
x <- ts(replace(rep(3, 24), 10, 5), frequency = 4)
st <- list()
for (o in 1:4) {
  s <- stl(x, s.window = 7, robust = TRUE, outer = o)
  st[[as.character(o)]] <- list(weights = s$weights, seasonal = as.vector(s$time.series[, 1]), trend = as.vector(s$time.series[, 2]))
}
s0 <- stl(x, s.window = 7, robust = FALSE)
st[["0"]] <- list(seasonal = as.vector(s0$time.series[, 1]), trend = as.vector(s0$time.series[, 2]), remainder = as.vector(s0$time.series[, 3]))
out$stl <- st
cat(toJSON(out, auto_unbox = TRUE, digits = NA), "\n")
