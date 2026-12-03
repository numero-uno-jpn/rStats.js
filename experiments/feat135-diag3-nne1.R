# 1.35.0 diag3: survivalROC's NNE on designed inputs (no censoring, distinct markers 1..10, distinct times), to read each
# subject's conditional survival S_i(t) from the TP/FP steps; spans, lambdas and both windows (public calls only)
suppressPackageStartupMessages({ library(survivalROC); library(jsonlite) })
tm <- c(3, 7, 1, 9, 5, 10, 2, 8, 4, 6)
mk <- 1:10
st <- rep(1, 10)
run <- function(...) {
  out <- NULL
  msg <- capture.output(res <- tryCatch(survivalROC(Stime = tm, status = st, marker = mk, ...), error = function(e) paste("ERROR", conditionMessage(e))))
  list(input = list(...), printed = msg, res = res)
}
cases <- list()
for (sp in c(0.1, 0.2, 0.25, 0.3, 0.5, 0.75)) for (t in c(2.5, 5.5)) for (w in c("symmetric", "asymmetric"))
  cases[[length(cases) + 1]] <- run(predict.time = t, span = sp, window = w)
for (la in c(0.001, 0.01, 0.05, 0.1, 0.5, 1, 5)) for (t in c(2.5, 5.5)) for (w in c("symmetric", "asymmetric"))
  cases[[length(cases) + 1]] <- run(predict.time = t, lambda = la, window = w)
cat(toJSON(cases, digits = NA, auto_unbox = TRUE, null = "null"))
