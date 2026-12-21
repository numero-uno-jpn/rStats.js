# 1.35.1 P3t: free1way's nbins (a fraction, 0) and a Surv response with nbins (all events, and censored times).
# Public calls only.
suppressPackageStartupMessages(library(survival))
set.seed(1)
y <- round(10 + 3 * rnorm(24, rep(c(0, 1), each = 12)), 3)
g <- factor(rep(c("A", "B"), each = 12))
show <- function(lab, f) cat(lab, sprintf("%.15g", c(coef(f), as.numeric(logLik(f)))), "\n")
for (nb in c(0, 0.2, 0.5, 1, 1.2, 1.5, 1.7, 2, 2.5, 3)) show(paste("nbins", nb), free1way(y ~ g, nbins = nb))
ev <- rep(TRUE, 24)
show("surv all events nbins 2", free1way(Surv(y, ev) ~ g, nbins = 2))
show("surv all events", free1way(Surv(y, ev) ~ g))
ev[c(3, 15, 20)] <- FALSE
show("surv censored nbins 2", free1way(Surv(y, ev) ~ g, nbins = 2))
show("surv censored", free1way(Surv(y, ev) ~ g))
cat("y", sprintf("%.15g", y), "\n")
