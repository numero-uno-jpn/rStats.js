# cluster138 probe 8: dpih's steps through KernSmooth's public bkfe on the standardised data (pilot bandwidths from the
# outside reader's formulas), with truncate TRUE and FALSE, and dpih with range.x nudged outward or inward by a hair.
# Black box: public calls on data built here. Written for rStats.js (no ported code).
suppressMessages(library(KernSmooth))
for (x in list(c(1, 2, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144), c(-3.1, -1.7, -0.9, -0.4, 0, 0.2, 0.7, 1.1, 1.9, 2.8, 4.4))) {
  n <- length(x); sc <- min(sd(x), IQR(x) / 1.349); z <- (x - mean(x)) / sc; rz <- range(z)
  for (tr in c(TRUE, FALSE)) {
    a4 <- sqrt(2) * (2 / (5 * n))^(1 / 7)
    p4 <- bkfe(z, 4, a4, 401, rz, truncate = tr)
    a2 <- (sqrt(2 / pi) / (n * p4))^(1 / 5)
    p2 <- bkfe(z, 2, a2, 401, rz, truncate = tr)
    cat(sprintf("truncate %s psi4=%.17g psi2=%.17g h=%.17g\n", tr, p4, p2, sc * (6 / (-n * p2))^(1 / 3)))
  }
  cat(sprintf("dpih=%.17g  range out by 1e-9: %.17g  in by 1e-9: %.17g\n", dpih(x), dpih(x, range.x = range(x) + c(-1, 1) * 1e-9),
    dpih(x, range.x = range(x) + c(1, -1) * 1e-9)))
}
