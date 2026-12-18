# W3 batch 3, UNRESOLVED-Ctd-2: SeSpPPVNPV's warnings with iid, its PPV at a time without a case, and when timeROC
# and SeSpPPVNPV take an event of another cause as competing risks (designed data). Public calls only.
suppressPackageStartupMessages({ library(survival); library(timeROC) })
g <- function(x) paste(sprintf('%.8g', x), collapse = ' ')
w <- function(expr) withCallingHandlers(tryCatch(expr, error = function(e) { cat('  error:', conditionMessage(e), '\n'); NULL }), warning = function(w) { cat('  warning:', conditionMessage(w), '\n'); invokeRestart('muffleWarning') })
sp <- function(label, T, d, mk, cut, times, iid = FALSE, cause = 1) {
  cat(label, "\n")
  r <- w(SeSpPPVNPV(cutpoint = cut, T = T, delta = d, marker = mk, cause = cause, weighting = "marginal", times = times, iid = iid))
  if (!is.null(r)) cat("  names", paste(names(r), collapse = ","), "| times", g(r$times), "| TP", g(r$TP), "| PPV", g(r$PPV), "| Stats ncol", ncol(r$Stats), "\n")
}
tr <- function(label, T, d, mk, times, cause = 1) {
  cat(label, "\n")
  r <- w(timeROC(T = T, delta = d, marker = mk, cause = cause, weighting = "marginal", times = times))
  if (!is.null(r)) cat("  names", paste(names(r), collapse = ","), "| Stats ncol", ncol(r$Stats), "\n")
}
# (1) the warnings with iid: W has a censoring at 1.5, a cause-2 event at 1.8, cause-1 events from 2.5
T <- c(1.5, 1.8, 2.5, 3, 4, 5, 6, 7); d <- c(0, 2, 1, 0, 1, 1, 0, 1); mk <- c(0.3, 0.9, 0.1, 0.7, 0.5, 0.8, 0.2, 0.6)
sp("W1 times 1, 4 (1: before every time)", T, d, mk, 0.4, c(1, 4), TRUE)
sp("W2 times 1.6, 4 (1.6: after a censoring, no event yet)", T, d, mk, 0.4, c(1.6, 4), TRUE)
sp("W3 times 2, 4 (2: after the cause-2 event, no case)", T, d, mk, 0.4, c(2, 4), TRUE)
sp("W4 times 3, 4 (cases at both)", T, d, mk, 0.4, c(3, 4), TRUE)
sp("W5 times 4 (single)", T, d, mk, 0.4, 4, TRUE)
d0 <- c(0, 0, 1, 0, 1, 1, 0, 1)
sp("W6 no competing, times 1.6, 4", T, d0, mk, 0.4, c(1.6, 4), TRUE)
sp("W7 no competing, times 1, 4", T, d0, mk, 0.4, c(1, 4), TRUE)
sp("W8 no competing, times 1.6, 4, cut above all (no positive)", T, d0, mk, 1, c(1.6, 4), TRUE)
sp("W9 no competing, times 1, 4, cut above all (no positive)", T, d0, mk, 1, c(1, 4), TRUE)
sp("W10 no competing, times 1.6, 4, constant marker at the cut", T, d0, rep(0.5, 8), 0.5, c(1.6, 4), TRUE)
sp("W11 no competing, times 1, 4, constant marker at the cut", T, d0, rep(0.5, 8), 0.5, c(1, 4), TRUE)
# (2) PPV at a time without a case (no iid)
sp("P1 no competing, times 1.6, 4, positives exist", T, d0, mk, 0.4, c(1.6, 4))
sp("P2 no competing, times 1.6, 4, no positive", T, d0, mk, 1, c(1.6, 4))
sp("P3 competing, times 2, 4, positives exist", T, d, mk, 0.4, c(2, 4))
sp("P4 cause 2 never before the times (cause = 2), times 1.6, 1.7", T, d, mk, 0.4, c(1.6, 1.7), cause = 2)
# (3) competing risks: one cause-2 event at 5
T3 <- 1:8; d3 <- c(0, 1, 0, 1, 2, 1, 0, 1); mk3 <- c(0.3, 0.9, 0.1, 0.7, 0.5, 0.8, 0.2, 0.6)
for (tt in list(c(3, 4), c(3, 5), c(3, 6), c(6, 3), 4.5, 5, 5.5, c(5, 7))) {
  sp(paste("C SeSpPPVNPV times", g(tt)), T3, d3, mk3, 0.4, tt)
  tr(paste("C timeROC times", g(tt)), T3, d3, mk3, tt)
}
