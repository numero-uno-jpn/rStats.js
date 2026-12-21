# W3 batch 2, UNRESOLVED-Csurv-1 and surv-6: crr is not invariant to shifting or scaling the times (the Fine-Gray fit
# depends on their order and ties only): case 274 of fuzz1351-tests-Csurv (times 1e8 apart by 1e-6 to 2.5e-4) as
# recorded and less 1e8; case 302 of fuzz1351-tests-surv (times near 1e-305, maxiter 2, cengroup) as recorded and times
# 2^1013. Public calls only.
suppressPackageStartupMessages(library(cmprsk))
g <- function(x) paste(sprintf("%.10g", x), collapse = " ")
ft <- c(100000000.00000182, 100000000.00000267, 100000000.00024576, 100000000.00000906, 100000000.00000839, 100000000.00000095, 100000000.00000314, 100000000.00000229, 100000000.00000095, 100000000.00000115, 100000000.00000229, 100000000.00000134, 100000000.00000104, 100000000.00000247, 100000000.00000572)
fs <- c(1, 2, 0, 2, 1, 2, 0, 1, 1, 1, 2, 1, 2, 0, 1)
x <- cbind(c(-0.28, 0.22, -0.15, -2.31, -0.5, 1.08, 0.17, 0.04, -0.5, -0.71, 0.28, 0.66, 0.47, 1.25, 0.08), c(1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 0, 1, 0, 1, 1))
for (sh in c(0, 1e8)) {
  f <- NULL; invisible(capture.output(f <- crr(ft - sh, fs, x)))
  p <- predict(f, rbind(c(0, 0), c(1, 1), c(-0.5, 0)))
  cat("case 274 less", sh, ": coef", g(f$coef), " predict (first rows)", g(p[1:3, 2]), "\n")
}
ft2 <- c(2.384185791015625e-306, 7.0571899414062503e-306, 5.3405761718749999e-306, 9.0599060058593756e-306, 3.3893585205078124e-304, 3.8146972656250001e-306, 1.1920928955078126e-305, 5.7220458984375005e-306)
fs2 <- c(1, 2, 1, 1, 2, 0, 2, 1)
x2 <- cbind(c(-0.6, 0.11, -0.32, -0.02, -0.96, 0.43, -1.17, 0.29), c(0, 1, 1, 1, 1, 1, 0, 0))
for (sc in c(1, 2^1013)) {
  f <- NULL; invisible(capture.output(f <- crr(ft2 * sc, fs2, x2, cencode = 2, maxiter = 2, variance = FALSE, cengroup = c(1, 1, 1, 1, 2, 2, 1, 2))))
  cat("case 302 times", sc, ": coef", g(f$coef), "loglik", g(f$loglik), "\n")
}
