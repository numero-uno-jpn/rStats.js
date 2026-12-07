# 1.35.1 P2b (experiments/check1351-p2-log.md): R's warnings of optimize and uniroot where the function is NaN, Inf or
# -Inf at some points (fuzz1351-numerics-roots: "NA/NaN replaced by maximum positive value", which rStats.js lacks).
# The texts and when they come (maximum = TRUE too; uniroot inside the search and at the ends). Public calls only.
w <- function(label, expr) {
  ws <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR", conditionMessage(e))),
    warning = function(cnd) { ws <<- c(ws, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  cat(sprintf("%-4s | %s\n", label, paste(ws, collapse = " ## ")))
}
w("1", optimize(function(x) if (x > 1) NaN else (x - 0.5)^2, c(0, 2)))
w("2", optimize(function(x) if (x > 1) NA_real_ else (x - 0.5)^2, c(0, 2)))
w("3", optimize(function(x) if (x > 1) Inf else (x - 0.5)^2, c(0, 2)))
w("4", optimize(function(x) if (x > 1) -Inf else (x - 0.5)^2, c(0, 2)))
w("5", optimize(function(x) if (x > 1) NaN else -(x - 0.5)^2, c(0, 2), maximum = TRUE))
w("6", optimize(function(x) if (x > 1) -Inf else -(x - 0.5)^2, c(0, 2), maximum = TRUE))
w("7", optimize(function(x) if (x > 1) Inf else -(x - 0.5)^2, c(0, 2), maximum = TRUE))
w("8", uniroot(function(x) if (x > 1) NaN else x - 0.5, c(0, 2)))
w("9", uniroot(function(x) if (x > 1) Inf else x - 0.5, c(0, 2)))
w("10", uniroot(function(x) if (x > 1) -Inf else 0.5 - x, c(0, 2)))
w("11", uniroot(function(x) if (x > 0.6) NaN else x - 0.5, c(0, 2), f.upper = 1))
w("12", uniroot(function(x) if (x > 0.6) Inf else x - 0.5, c(0, 2), f.upper = 1))
w("13", uniroot(function(x) if (x > 0.6) -Inf else 0.5 - x, c(0, 2), f.upper = -1))
w("14", uniroot(function(x) if (x > 0.6) NaN else x - 0.5, c(0, 2), f.upper = 1, maxiter = 2))
