# clusteredge probe 3: R's kmeans (Hartigan-Wong) when its quick-transfer stage does not settle (ifault 4, "Quick-TRANSfer
# stage steps exceeded maximum (= m)"): the maximum m against n and k, and what is returned (iter, ifault, the clusters).
# Data: values on a grid of 2 plus 1e15, times 1e150 (as fuzz1351-multivariate-clusteredge case 175: classInt's bclust
# style). Public calls only. Written for rStats.js (no ported code).
one <- function(n, k, seed, scale = 1e150, shift = 1e15) {
  set.seed(seed)
  raw <- round(rnorm(n, 10, 3) / 2) * 2
  raw[1] <- 400
  x <- (raw + shift) * scale
  w <- character(0)
  set.seed(seed + 1)
  r <- withCallingHandlers(stats::kmeans(x, k), warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") })
  cat(sprintf("n=%d k=%d seed=%d iter=%d ifault=%d size=%s warn=%s\n", n, k, seed, r$iter, r$ifault,
    paste(r$size, collapse = ","), paste(w, collapse = " | ")))
}
for (n in c(50, 100, 200, 400, 1000)) for (k in c(2, 3, 5, 8)) for (seed in 1:3) one(n, k, seed)
