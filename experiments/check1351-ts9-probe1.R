# UNRESOLVED-ts-9 (fcstl, case 91 of seed 1351005): stlf of a series near 1e8 with one missing value, frequency 12.
# R's fit of the seasonally adjusted series, then ETS(M,N,N) and ETS(A,N,N) of that series, free and with alpha fixed.
# Run: cat <x> experiments/check1351-ts9-probe1.R | Rscript --vanilla - (x as in the case; black-box only).
suppressPackageStartupMessages(library(forecast))
f <- stlf(ts(x, frequency = 12))
m <- f$model
cat("stlf method:", f$method, "\n")
cat("model par:", format(m$par, digits = 17), "\n")
cat("model loglik:", format(m$loglik, digits = 17), "\n")
adj <- as.numeric(m$x)
cat("adj:", format(adj, digits = 17), "\n")
for (mod in c("MNN", "ANN")) {
  e <- ets(adj, model = mod)
  cat(mod, "free: par", format(e$par, digits = 17), "loglik", format(e$loglik, digits = 17), "\n")
}
for (a in c(0.2, 0.5, 0.8)) {
  e <- ets(adj, model = "MNN", alpha = a)
  cat("MNN alpha", a, ": l", format(e$par, digits = 17), "loglik", format(e$loglik, digits = 17), "\n")
}
