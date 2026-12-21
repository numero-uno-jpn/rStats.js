# clusteredge probe 6: R kmeans (Hartigan-Wong) on the 50 values of fuzz1351-multivariate-clusteredge case 576 (classIntervals
# style kmeans, iter.max 2: R warned "did not converge in 2 iterations", rStats.js did not), started as classInt starts
# it (set.seed(rseed), k = nclass.Sturges): iter, ifault and warnings for iter.max 1 to 4. Public calls only.
# Written for rStats.js (no ported code).
x <- c(0.567, -0.809, 0.835, 0.817, -1.353, -1.211, -0.304, 0.267, 5.535, 0.577, 1.199, -0.194, 0.362, -1.009, 0.661, -1.168, 1.43, 0.23, 0.878, 1.05, 1.48, -1.162, -1.42, -0.446, -0.802, -0.233, -0.662, -1.156, -0.294, -0.682, -1.173, 1.236, -0.964, 2.335, 0.731, -0.887, 0.498, -0.183, -1.249, 5.002, 0.086, -0.318, 1.359, -0.279, 5.97, 4.86, 0.854, 1.741, 0.309, 5.561)
k <- grDevices::nclass.Sturges(x)
for (im in 1:4) {
  set.seed(83009)
  w <- character(0)
  r <- withCallingHandlers(stats::kmeans(x, k, iter.max = im), warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") })
  cat(sprintf("k=%d iter.max=%d iter=%d ifault=%d size=%s warn=%s\n", k, im, r$iter, r$ifault, paste(r$size, collapse = ","), paste(w, collapse = " | ")))
}
