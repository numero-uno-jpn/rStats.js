# W3 batch 2, UNRESOLVED-roc-2: case 63 of fuzz1351-tests-roc (values 1e8 and near 1e294 to 1e296): bw.nrd of all the
# observations and R's density of the controls and of the cases on smoothRoc's grid (from/to three adjusted bandwidths
# beyond the data, n 20). Public calls only.
g <- function(x) paste(sprintf("%.10g", x), collapse = " ")
ctl <- c(100000000, 100000000, 100000000, 100000000, -1.9073486328125001e+294, -1.9073486328125001e+294, 100000000, 2.3675918579101561e+296)
cas <- c(100000000, 1.9073486328125001e+294, 3.8146972656250002e+294, 100000000, 1.9073486328125001e+294, 1.9073486328125001e+294, 1.9073486328125001e+294, 1.9073486328125001e+294, 1.9073486328125001e+294, 100000000)
all <- c(ctl, cas)
bw <- bw.nrd(all)
cat("bw.nrd", g(bw), " sd", g(sd(all)), " IQR", g(IQR(all)), "\n")
from <- min(all) - 3 * 2 * bw; to <- max(all) + 3 * 2 * bw
for (nm in c("ctl", "cas")) {
  x <- if (nm == "ctl") ctl else cas
  d <- density(x, bw = bw, adjust = 2, n = 20, from = from, to = to, kernel = "epanechnikov")
  cat(nm, ": y", g(d$y), "\n")
}
