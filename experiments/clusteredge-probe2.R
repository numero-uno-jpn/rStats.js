# clusteredge probe 2: the case of fuzz1351-multivariate-clusteredge after which R aborted (classIntervals style
# bclust on 40 values times 1e300, seed 1383315, rseed 83322): each step alone in a fresh state, followed by gc().
# Public calls only. Written for rStats.js (no ported code).
suppressPackageStartupMessages({ library(e1071); library(classInt) })
raw <- c(-9.8079999999999998,-2.698,0.78700000000000003,-0.81599999999999995,-1.0740000000000001,2.0750000000000002,-5.056,-1.038,7.0170000000000003,3.4060000000000001,0.90400000000000003,1.1950000000000001,0.39900000000000002,-0.73499999999999999,-1.821,-0.50600000000000001,-1.839,1.5129999999999999,-2.0129999999999999,1.2050000000000001,0.77300000000000002,-2.2330000000000001,0.66000000000000003,3.7090000000000001,6.3380000000000001,6.3159999999999998,-1.048,2.181,0.78800000000000003,-0.89900000000000002,1.962,-0.61399999999999999,-2.1789999999999998,-28.521000000000001,0.625,0.52300000000000002,-1.6)
x <- raw * 1e300
step <- function(name, expr) {
  message("step ", name)
  r <- tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)))
  if (is.character(r)) message("  ", r)
  for (g in 1:5) invisible(gc())
  message("  gc ok")
}
which <- Sys.getenv("PROBE_STEP")
set.seed(83322)
if (which == "kmeans") for (b in 1:10) step(paste("kmeans on a bootstrap sample", b), stats::kmeans(x[sample(40, 40, TRUE)], 20, iter.max = 10))
if (which == "bclust") for (sd in 1:10) { set.seed(sd); step(paste("e1071 bclust, seed", sd), e1071::bclust(x, centers = 7, verbose = FALSE)) }
if (which == "jitter") for (sd in 1:10) { set.seed(sd); step(paste("e1071 bclust on jitter(x), seed", sd), e1071::bclust(jitter(x), centers = 7, verbose = FALSE)) }
if (which == "classInt") step("classIntervals bclust", classIntervals(x, style = "bclust", verbose = FALSE))
if (which == "classIntervalsUnscaled") step("classIntervals bclust unscaled", classIntervals(raw, style = "bclust", verbose = FALSE))
message("END")
