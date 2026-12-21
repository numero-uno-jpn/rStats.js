# 1.35.0 diag3: survivalROC's NNE on designed inputs of 20 subjects (no censoring, distinct times): the neighbourhoods
# by span (both windows) and by lambda, with markers 1..20 and with markers exp(k / 3) (does lambda act on the values?)
suppressPackageStartupMessages({ library(survivalROC); library(jsonlite) })
set.seed(3)
tm <- sample(1:20)
run <- function(mk, ...) {
  msg <- capture.output(res <- tryCatch(survivalROC(Stime = tm, status = rep(1, 20), marker = mk, ...), error = function(e) paste("ERROR", conditionMessage(e))))
  list(input = list(...), printed = msg, res = res)
}
cases <- list()
for (sp in c(0.05, 0.1, 0.15, 0.2, 0.3)) for (w in c("symmetric", "asymmetric")) for (t in seq(1.5, 19.5, 1))
  cases[[length(cases) + 1]] <- c(list(markers = "lin"), run(1:20, predict.time = t, span = sp, window = w))
for (la in c(0.02, 0.05, 0.1, 0.2)) for (t in seq(1.5, 19.5, 1)) {
  cases[[length(cases) + 1]] <- c(list(markers = "lin"), run(1:20, predict.time = t, lambda = la))
  cases[[length(cases) + 1]] <- c(list(markers = "exp"), run(exp((1:20) / 3), predict.time = t, lambda = la))
}
cat(toJSON(list(times = tm, cases = cases), digits = NA, auto_unbox = TRUE, null = "null"))
