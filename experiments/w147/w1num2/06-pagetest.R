# W1 numerics, second batch, item 6 (D0678, D1325): PMCMRplus's pageTest with missing values (the matrix and the
# long form) and with one block. Public calls and printed values only.
suppressPackageStartupMessages(library(PMCMRplus))
d17 <- function(x) paste(format(x, digits = 17), collapse = " ")
run <- function(label, expr) {
  cat("==", label, "\n")
  ws <- character(0)
  r <- tryCatch(withCallingHandlers(expr, warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") }),
    error = function(e) { cat("ERROR:", conditionMessage(e), "\n"); NULL })
  if (length(ws)) cat("WARNINGS:", paste(ws, collapse = " | "), "\n")
  if (!is.null(r)) cat("statistic", d17(r$statistic), "p", d17(r$p.value), "estimate", d17(r$estimate), "names", names(r$statistic), names(r$estimate), "\n")
}
y <- matrix(c(3.1, 4.2, 5.0, 6.3,
              2.8, 4.9, 4.4, 6.0,
              3.5, 3.9, 5.6, 5.8,
              2.9, 4.1, 5.2, 6.6,
              3.3, 4.6, 4.8, 5.9), nrow = 5, byrow = TRUE)
run("complete", pageTest(y))
run("NA in block 2 col 1", pageTest(replace(y, cbind(2, 1), NA)))
run("NA in block 2 col 4", pageTest(replace(y, cbind(2, 4), NA)))
run("NA in block 2 col 2", pageTest(replace(y, cbind(2, 2), NA)))
run("two NA in block 3 (cols 1, 2)", pageTest(replace(y, cbind(c(3, 3), c(1, 2)), NA)))
run("two NA in block 3 (cols 4, 2)", pageTest(replace(y, cbind(c(3, 3), c(4, 2)), NA)))
run("NA in blocks 1 and 4", pageTest(replace(y, cbind(c(1, 4), c(3, 1)), NA)))
run("NaN in block 2 col 1", pageTest(replace(y, cbind(2, 1), NaN)))
run("whole block NA", pageTest(replace(y, cbind(rep(2, 4), 1:4), NA)))
run("alternative less, NA", pageTest(replace(y, cbind(2, 1), NA), alternative = "less"))
run("alternative two.sided, NA", pageTest(replace(y, cbind(2, 1), NA), alternative = "two.sided"))
run("one block", pageTest(y[1, , drop = FALSE]))
run("one block vector", pageTest(matrix(y[1, ], nrow = 1)))
# the long form
x <- as.vector(t(y)); g <- rep(1:4, 5); b <- rep(1:5, each = 4)
run("long complete", pageTest(x, g, b))
run("long NA x[5] (block 2, treatment 1)", pageTest(replace(x, 5, NA), g, b))
run("long NA x[8] (block 2, treatment 4)", pageTest(replace(x, 8, NA), g, b))
run("long NA x[9], x[10]", pageTest(replace(x, 9:10, NA), g, b))
run("long NA group label", pageTest(x, replace(g, 5, NA), b))
run("long NA block label", pageTest(x, g, replace(b, 5, NA)))
run("long one block", pageTest(x[1:4], g[1:4], b[1:4]))
