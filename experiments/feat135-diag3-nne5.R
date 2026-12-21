# 1.35.0 diag3: survivalROC's NNE neighbourhoods of every subject for n = 37 (n * span not an integer), both windows
suppressPackageStartupMessages({ library(survivalROC); library(jsonlite) })
set.seed(5)
n <- 37
tm <- sample(seq_len(n))
run <- function(...) {
  msg <- capture.output(res <- tryCatch(survivalROC(Stime = tm, status = rep(1, n), marker = seq_len(n), ...), error = function(e) paste("ERROR", conditionMessage(e))))
  list(input = list(...), printed = msg, res = res)
}
cases <- list()
for (sp in c(0.025, 0.05, 0.1, 0.5)) for (w in c("symmetric", "asymmetric")) for (t in seq(1.5, n - 0.5, 1))
  cases[[length(cases) + 1]] <- c(list(markers = "lin"), run(predict.time = t, span = sp, window = w))
cat(toJSON(list(times = tm, cases = cases), digits = NA, auto_unbox = TRUE, null = "null"))
