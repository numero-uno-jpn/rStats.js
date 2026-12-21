# clusteredge probe 13 (session 69, 2026-12-10): D1400, the reproduction for the report (R069-style: one statement a
# line). e1071's bclust on 111 values near 1e300 (their squared distances overflow), then gc(). Public calls only.
# Written for rStats.js (no ported code).
library(e1071)
raw <- c(-9.808, -2.698, 0.787, -0.816, -1.074, 2.075, -5.056, -1.038, 7.017, 3.406, 0.904, 1.195, 0.399, -0.735, -1.821, -0.506, -1.839, 1.513, -2.013, 1.205, 0.773, -2.233, 0.66, 3.709, 6.338, 6.316, -1.048, 2.181, 0.788, -0.899, 1.962, -0.614, -2.179, -28.521, 0.625, 0.523, -1.6)
set.seed(2)
y <- jitter(rep(raw, 3)) * 1e300
r <- try(bclust(y, centers = 7, verbose = FALSE))
cat("bclust returned\n")
invisible(gc())
cat("gc returned\n")
print(sessionInfo()[c("R.version", "platform")]$platform)
print(packageVersion("e1071"))
