# W3 batch 3, UNRESOLVED-Ctd-2: SeSpPPVNPV's warnings with iid at a time equal to the first observed time (censored or
# an event), and its NPV at a time without a case. Public calls only.
suppressPackageStartupMessages({ library(survival); library(timeROC) })
g <- function(x) paste(sprintf('%.8g', x), collapse = ' ')
w <- function(expr) withCallingHandlers(tryCatch(expr, error = function(e) { cat('  error:', conditionMessage(e), '\n'); NULL }), warning = function(w) { cat('  warning:', conditionMessage(w), '\n'); invokeRestart('muffleWarning') })
sp <- function(label, T, d, mk, cut, times, iid = FALSE) {
  cat(label, "\n")
  r <- w(SeSpPPVNPV(cutpoint = cut, T = T, delta = d, marker = mk, cause = 1, weighting = "marginal", times = times, iid = iid))
  if (!is.null(r)) cat("  times", g(r$times), "| TP", g(r$TP), "| FP", g(r$FP), "| PPV", g(r$PPV), "| NPV", g(r$NPV), "\n")
}
T <- c(1.5, 1.8, 2.5, 3, 4, 5, 6, 7); mk <- c(0.3, 0.9, 0.1, 0.7, 0.5, 0.8, 0.2, 0.6)
sp("T1 first time censored, times 1.5, 4", T, c(0, 0, 1, 0, 1, 1, 0, 1), mk, 0.4, c(1.5, 4), TRUE)
sp("T2 first time an event, times 1.5, 4", T, c(1, 0, 1, 0, 1, 1, 0, 1), mk, 0.4, c(1.5, 4), TRUE)
sp("T3 first time an event, times 1.4, 4", T, c(1, 0, 1, 0, 1, 1, 0, 1), mk, 0.4, c(1.4, 4), TRUE)
sp("N1 no case at 1.6 (positives exist)", T, c(0, 0, 1, 0, 1, 1, 0, 1), mk, 0.4, c(1.6, 4))
