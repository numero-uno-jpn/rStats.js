# UNRESOLVED-qcc-1: case 665 of fuzz1351-descriptive-qcc through the experiment's own wrappers (run, with_run_length,
# copied from experiments/fuzz1351-lib.R and fuzz1351-descriptive-qcc.R) and directly. Public calls only.
suppressPackageStartupMessages(library(qcc))
run <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "fzerr")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  if (inherits(v, "fzerr")) list(error = v[[1]], warnings = I(unique(w))) else list(value = v, warnings = I(unique(w)))
}
with_run_length <- function(rl, expr) {
  if (is.null(rl)) return(expr)
  old <- qcc.options("run.length")
  qcc.options(run.length = rl)
  on.exit(qcc.options(run.length = old))
  expr
}
x <- c(100000007.65700001, 99999999.813999996, 100000001.147, 99999993.623999998, 100000363.05190973, 99999998.078999996, 99999996.239999995, 99999997.590000004, 100000000.632, 99999997.671000004, 100000004.25300001, 99999998.929000005)
a <- list(data = x, plot = FALSE, type = "xbar.one", sizes = 0.861, center = 1.728, std.dev = "SD", newsizes = 0.848, confidence.level = 0.475, k = -0.192)
cat("option before", unlist(qcc.options("run.length")), "\n")
v <- run(with_run_length(16, { q <- do.call(function(...) qcc(...), a); q$violations$violating.runs }))
cat("wrapped runs", v$value, "\n")
cat("option after", unlist(qcc.options("run.length")), " class of qcc.options('run.length'):", class(qcc.options("run.length")), "\n")
qcc.options(run.length = 16); q <- do.call(function(...) qcc(...), a); cat("direct 16 runs", q$violations$violating.runs, "\n")
# the option restored by the wrapper from what qcc.options("run.length") returns
old <- qcc.options("run.length"); qcc.options(run.length = old); cat("after restoring old:", class(qcc.options("run.length")), "\n")
v <- run(with_run_length(16, { q <- do.call(function(...) qcc(...), a); q$violations$violating.runs }))
cat("wrapped again runs", v$value, "\n")
