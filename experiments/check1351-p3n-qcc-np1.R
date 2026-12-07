# 1.35.1 P3n: probe of an np chart with a center given (NEW-qcc-27, the owner's decision of 2026-12-05: as qcc reads
# it): unequal sizes, with newdata, and equal sizes with newsizes that differ. Builds on
# experiments/check1351-p3e-qcc-probe2.R. Run: Rscript --vanilla - < experiments/check1351-p3n-qcc-np1.R.
suppressPackageStartupMessages(library(qcc))
show <- function(lab, q) {
  cat(lab, "\n  center:", format(q$center, digits = 15), " std.dev:", format(q$std.dev, digits = 15),
    "\n  limits:", format(c(q$limits), digits = 15), "\n")
  v <- q$violations
  cat("  beyond:", v$beyond.limits, " runs:", v$violating.runs, "\n")
}
x <- c(29, 6, 6, 5); n <- c(60, 47, 57, 40)
show("unequal, center 0.96, nsigmas 3", qcc(x, type = "np", sizes = n, center = 0.96, plot = FALSE))
show("unequal, center 0.96, nsigmas 2", qcc(x, type = "np", sizes = n, center = 0.96, nsigmas = 2, plot = FALSE))
show("unequal, center 8, nsigmas 3", qcc(x, type = "np", sizes = n, center = 8, plot = FALSE))
show("unequal, center 8, conf 0.9", qcc(x, type = "np", sizes = n, center = 8, confidence.level = 0.9, plot = FALSE))
show("unequal, center 8, newdata c(3, 9) newsizes c(30, 90)", qcc(x, type = "np", sizes = n, center = 8, newdata = c(3, 9), newsizes = c(30, 90), plot = FALSE))
show("unequal, center 8, conf 0.9, newdata", qcc(x, type = "np", sizes = n, center = 8, confidence.level = 0.9, newdata = c(3, 9), newsizes = c(30, 90), plot = FALSE))
show("unequal, no center, newdata", qcc(x, type = "np", sizes = n, newdata = c(3, 9), newsizes = c(30, 90), plot = FALSE))
show("equal 50, center 8, newdata newsizes c(30, 90)", qcc(x, type = "np", sizes = 50, center = 8, newdata = c(3, 9), newsizes = c(30, 90), plot = FALSE))
show("equal 50, center 8", qcc(x, type = "np", sizes = 50, center = 8, plot = FALSE))
show("equal 50, center 8, conf 0.9", qcc(x, type = "np", sizes = 50, center = 8, confidence.level = 0.9, plot = FALSE))
show("unequal, center 8, std.dev 2", qcc(x, type = "np", sizes = n, center = 8, std.dev = 2, plot = FALSE))
show("unequal c(60, 60, 57, 40), center 8 (runs)", qcc(c(9, 10, 11, 12, 13, 14, 15, 16), type = "np", sizes = c(60, 60, 57, 40, 60, 60, 57, 40), center = 8, plot = FALSE))
