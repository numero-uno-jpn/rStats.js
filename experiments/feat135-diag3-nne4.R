# 1.35.0 diag3: survivalROC's NNE, the reach of the lowest marker's neighbourhood read from one call (times = ranks,
# no censoring, predict.time 1.5: S_1 = b / (b + 1) for b neighbours above), over grids of lambda (markers on a 0.01
# grid, and the same scaled by 10) and of span (n = 400 and n = 37), both windows (public calls only)
suppressPackageStartupMessages({ library(survivalROC); library(jsonlite) })
one <- function(mk, ...) {
  n <- length(mk)
  msg <- capture.output(res <- survivalROC(Stime = seq_len(n), status = rep(1, n), marker = mk, predict.time = 1.5, ...))
  list(input = list(...), n = n, TP = res$TP[1:3], FP = res$FP[1:3], printed = msg)
}
cases <- list()
mk <- (0:399) * 0.01
for (la in c(0.001, 0.002, 0.005, 0.01, 0.02, 0.03, 0.05, 0.07, 0.1, 0.15, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3, 5, 10))
  cases[[length(cases) + 1]] <- c(list(scale = 1), one(mk, lambda = la))
for (la in c(0.01, 0.1, 0.5, 1, 5, 10, 50))
  cases[[length(cases) + 1]] <- c(list(scale = 10), one(mk * 10, lambda = la))
for (nn in c(400, 37)) for (sp in c(0.0123, 0.025, 0.05, 0.0625, 0.1, 0.11, 0.2, 0.25, 0.3, 0.33, 0.5)) for (w in c("symmetric", "asymmetric"))
  cases[[length(cases) + 1]] <- c(list(scale = 1), one((0:(nn - 1)) * 0.01, span = sp, window = w))
cat(toJSON(cases, digits = NA, auto_unbox = TRUE, null = "null"))
