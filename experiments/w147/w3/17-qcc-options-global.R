# W3 finding (i): a way for the fuzz experiment to set qcc.options(run.length) where qcc sees it, from inside a
# function: the call made in the global environment (do.call with envir). Public calls only.
suppressPackageStartupMessages(library(qcc))
x12 <- c(5.1, 4.2, 6.3, 5.5, 4.9, 5.0, 6.1, 5.2, 4.8, 5.6, 5.3, 5.9)
runs <- function() qcc(x12, type = "xbar.one", center = 1, plot = FALSE)$violations$violating.runs
set_rl <- function(rl) do.call(qcc.options, list(run.length = rl), envir = globalenv())
with_rl <- function(rl, expr) {
  if (is.null(rl)) return(expr)
  old <- unlist(qcc.options("run.length"))
  set_rl(rl)
  on.exit(set_rl(old))
  expr
}
f <- function(rl) with_rl(rl, runs())
cat("16 via globalenv:", f(16), "\n")
cat("after (back to 7):", unlist(qcc.options("run.length")), "\n")
cat("10 via globalenv:", f(10), "\n")
cat("5 via globalenv:", f(5), "\n")
cat("NULL (default 7):", f(NULL), "\n")
cat("2.5 via globalenv:", tryCatch(f(2.5), error = function(e) conditionMessage(e)), "\n")
cat("after:", unlist(qcc.options("run.length")), "\n")
