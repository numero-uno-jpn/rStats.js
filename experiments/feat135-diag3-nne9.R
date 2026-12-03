# 1.35.0 diag3: survivalROC's NNE at floating-point boundaries of n * span (the reach of the lowest marker read from
# one call, as nne4), the lambda boundary, and the behaviour at the edges (no span/lambda, both, invalid values,
# predict.time before the first time, given cut.values, method KM with span, censored-only neighbourhoods)
suppressPackageStartupMessages({ library(survivalROC); library(jsonlite) })
one <- function(n, ...) {
  msg <- capture.output(res <- survivalROC(Stime = seq_len(n), status = rep(1, n), marker = seq_len(n), predict.time = 1.5, ...))
  list(input = list(...), n = n, TP = res$TP[1:3], FP = res$FP[1:3])
}
reach <- list()
for (cfg in list(list(100, 0.29, "asymmetric"), list(100, 0.57, "asymmetric"), list(50, 0.58, "asymmetric"),
                 list(50, 0.29, "symmetric"), list(50, 0.57, "symmetric"), list(50, 0.07, "symmetric"), list(50, 0.55, "symmetric"),
                 list(100, 0.29, "symmetric"), list(300, 0.41, "asymmetric")))
  reach[[length(reach) + 1]] <- one(cfg[[1]], span = cfg[[2]], window = cfg[[3]])
# lambda boundary: d / lambda around 27.2971 (markers 0 and d, lambda 1)
lam <- list()
for (d in c(27.29, 27.296, 27.2970, 27.2972, 27.298, 27.30)) {
  msg <- capture.output(res <- survivalROC(Stime = c(1, 2, 3), status = c(1, 1, 1), marker = c(0, d, 1000), predict.time = 1.5, lambda = 1))
  lam[[length(lam) + 1]] <- list(d = d, TP = res$TP, FP = res$FP, AUC = res$AUC)
}
set.seed(9)
tm <- round(rexp(20, 0.2), 1) + 0.5; st <- rbinom(20, 1, 0.6); mk <- rnorm(20)
edge <- function(label, ...) {
  out <- NULL
  msg <- capture.output(res <- tryCatch(survivalROC(...), error = function(e) paste("ERROR", conditionMessage(e)), warning = function(w) paste("WARNING", conditionMessage(w))))
  list(label = label, printed = msg, res = res)
}
ed <- list(
  edge("no span or lambda", Stime = tm, status = st, marker = mk, predict.time = 3),
  edge("both span and lambda", Stime = tm, status = st, marker = mk, predict.time = 3, span = 0.2, lambda = 0.1),
  edge("span only", Stime = tm, status = st, marker = mk, predict.time = 3, span = 0.2),
  edge("lambda only", Stime = tm, status = st, marker = mk, predict.time = 3, lambda = 0.1),
  edge("span 0", Stime = tm, status = st, marker = mk, predict.time = 3, span = 0),
  edge("span 1", Stime = tm, status = st, marker = mk, predict.time = 3, span = 1),
  edge("span 2", Stime = tm, status = st, marker = mk, predict.time = 3, span = 2),
  edge("span -0.1", Stime = tm, status = st, marker = mk, predict.time = 3, span = -0.1),
  edge("lambda 0", Stime = tm, status = st, marker = mk, predict.time = 3, lambda = 0),
  edge("lambda -1", Stime = tm, status = st, marker = mk, predict.time = 3, lambda = -1),
  edge("window other", Stime = tm, status = st, marker = mk, predict.time = 3, span = 0.2, window = "left"),
  edge("before the first time", Stime = tm, status = st, marker = mk, predict.time = 0.1, span = 0.2),
  edge("KM before the first time", Stime = tm, status = st, marker = mk, predict.time = 0.1, method = "KM"),
  edge("after the last time", Stime = tm, status = st, marker = mk, predict.time = 100, span = 0.2),
  edge("at a time", Stime = tm, status = st, marker = mk, predict.time = sort(tm)[5], span = 0.2),
  edge("cut values", Stime = tm, status = st, marker = mk, predict.time = 3, span = 0.2, cut.values = c(0.5, -0.5, 0)),
  edge("one cut value", Stime = tm, status = st, marker = mk, predict.time = 3, span = 0.2, cut.values = 0),
  edge("KM with span", Stime = tm, status = st, marker = mk, predict.time = 3, span = 0.2, method = "KM"),
  edge("all censored", Stime = tm, status = rep(0, 20), marker = mk, predict.time = 3, span = 0.2),
  edge("NA marker", Stime = tm, status = st, marker = replace(mk, 3, NA), predict.time = 3, span = 0.2),
  edge("constant marker", Stime = tm, status = st, marker = rep(1, 20), predict.time = 3, span = 0.2),
  edge("method nne lowercase", Stime = tm, status = st, marker = mk, predict.time = 3, span = 0.2, method = "nne"))
cat(toJSON(list(reach = reach, lambda = lam, data = list(time = tm, status = st, marker = mk), edge = ed), digits = NA, auto_unbox = TRUE, null = "null"))
