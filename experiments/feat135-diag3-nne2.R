# 1.35.0 diag3: survivalROC's NNE, the same designed input as nne1 at every t between the event times (to read each
# subject's neighbourhood from the steps of S_i(t)); spans and a fine grid of lambdas (public calls only)
suppressPackageStartupMessages({ library(survivalROC); library(jsonlite) })
tm <- c(3, 7, 1, 9, 5, 10, 2, 8, 4, 6)
mk <- 1:10
st <- rep(1, 10)
run <- function(...) {
  msg <- capture.output(res <- tryCatch(survivalROC(Stime = tm, status = st, marker = mk, ...), error = function(e) paste("ERROR", conditionMessage(e))))
  list(input = list(...), printed = msg, res = res)
}
cases <- list()
for (sp in c(0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5)) for (w in c("symmetric", "asymmetric")) for (t in seq(0.5, 9.5, 1))
  cases[[length(cases) + 1]] <- run(predict.time = t, span = sp, window = w)
for (la in c(0.03, 0.04, 0.045, 0.049, 0.05, 0.051, 0.06, 0.075, 0.099, 0.1, 0.101, 0.15, 0.2, 0.25, 0.3)) for (t in seq(0.5, 9.5, 1))
  cases[[length(cases) + 1]] <- run(predict.time = t, lambda = la)
cat(toJSON(cases, digits = NA, auto_unbox = TRUE, null = "null"))
