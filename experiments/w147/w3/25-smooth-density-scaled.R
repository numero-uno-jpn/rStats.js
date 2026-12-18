# W3 batch 2, UNRESOLVED-roc-2 (written by c24-gen-smooth.mts): pROC's smooth(method = "density") of cases 34, 63, 65
# of fuzz1351-tests-roc as recorded and with the controls and cases times 2^k (exact): the sensitivities and
# specificities should not depend on the units. Public calls only.
suppressPackageStartupMessages(library(pROC))
g <- function(x) paste(sprintf("%.10g", x), collapse = " ")
ctl <- c(0, 0, 0, 0, 0, -1.9073486328125e-306, 0, 1.9073486328125e-306)
cas <- c(0, 0, 0, 0, 1.9073486328125e-306, 1.9073486328125e-306, 1.9073486328125e-306, 3.8146972656250001e-306, 0, 1.9073486328125e-306, 0, -1.9073486328125e-306, 0, 0, 1.9073486328125e-306, 1.9073486328125e-306, 3.7815093994140623e-304, 1.9073486328125e-306, 1.9073486328125e-306, 0, 1.9073486328125e-306, 0, 1.9073486328125e-306, 0, 1.9073486328125e-306, 0, 0, 0, 0, 1.9073486328125e-306, -1.9073486328125e-306, 5.7220458984375005e-306, 1.9073486328125e-306, 1.9073486328125e-306, 0, 1.9073486328125e-306, 0, 1.9073486328125e-306, -1.9073486328125e-306, 0, 1.9073486328125e-306, 1.9073486328125e-306, 1.9073486328125e-306, 1.9073486328125e-306, 1.9073486328125e-306, -1.9073486328125e-306, 1.9073486328125e-306, 3.8146972656250001e-306, 1.9073486328125e-306, 0)
for (s in c(1, 2^1008)) { r <- roc(controls = ctl * s, cases = cas * s, quiet = TRUE); sm <- smooth(r, method = "density", adjust = 2, kernel = "epanechnikov"); n <- length(sm$sensitivities); j <- unique(round(seq(1, n, length.out = 12))); cat("case 34 times", s, ": se", g(sm$sensitivities[j]), "\n  sp", g(sm$specificities[j]), "\n") }
ctl <- c(100000000, 100000000, 100000000, 100000000, -1.9073486328125001e+294, -1.9073486328125001e+294, 100000000, 2.3675918579101561e+296)
cas <- c(100000000, 1.9073486328125001e+294, 3.8146972656250002e+294, 100000000, 1.9073486328125001e+294, 1.9073486328125001e+294, 1.9073486328125001e+294, 1.9073486328125001e+294, 1.9073486328125001e+294, 100000000)
for (s in c(1, 2^-984)) { r <- roc(controls = ctl * s, cases = cas * s, quiet = TRUE); sm <- smooth(r, method = "density", n = 20, bw = "nrd", adjust = 2, kernel = "epanechnikov"); n <- length(sm$sensitivities); j <- unique(round(seq(1, n, length.out = 12))); cat("case 63 times", s, ": se", g(sm$sensitivities[j]), "\n  sp", g(sm$specificities[j]), "\n") }
ctl <- c(0, 0, -1.9073486328125e-306, 1.9073486328125e-306)
cas <- c(0, 1.9073486328125e-306, 3.8146972656250001e-306, 0)
for (s in c(1, 2^1015)) { r <- roc(controls = ctl * s, cases = cas * s, quiet = TRUE); sm <- smooth(r, method = "density", n = 300, bw = "nrd0", kernel = "epanechnikov"); n <- length(sm$sensitivities); j <- unique(round(seq(1, n, length.out = 12))); cat("case 65 times", s, ": se", g(sm$sensitivities[j]), "\n  sp", g(sm$specificities[j]), "\n") }
