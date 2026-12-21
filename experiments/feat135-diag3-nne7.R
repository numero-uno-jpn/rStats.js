# 1.35.0 diag3: survivalROC's NNE symmetric window with unequally spaced markers (squares, exponentials), no censoring,
# n = 20: does the symmetric window depend on the marker's values?
suppressPackageStartupMessages({ library(survivalROC); library(jsonlite) })
set.seed(3)
tm <- sample(1:20)
run <- function(mk, ...) {
  msg <- capture.output(res <- tryCatch(survivalROC(Stime = tm, status = rep(1, 20), marker = mk, ...), error = function(e) paste("ERROR", conditionMessage(e))))
  list(input = list(...), printed = msg, res = res)
}
cases <- list()
for (sp in c(0.1, 0.2, 0.33)) for (t in seq(1.5, 19.5, 1)) {
  cases[[length(cases) + 1]] <- c(list(markers = "sq"), run((1:20)^2, predict.time = t, span = sp, window = "symmetric"))
  cases[[length(cases) + 1]] <- c(list(markers = "exp"), run(exp((1:20) / 4), predict.time = t, span = sp, window = "symmetric"))
  cases[[length(cases) + 1]] <- c(list(markers = "neg"), run(-exp((20:1) / 4), predict.time = t, span = sp, window = "symmetric"))
}
cat(toJSON(list(times = tm, cases = cases), digits = NA, auto_unbox = TRUE, null = "null"))
