# 1.35.1 P1 (experiments/check1351-p1-log.md): TOSTER's log_TOST warns "the standard deviation is zero" for the paired
# x = (2.01, 2.01), y = (4.01, 2.01) (fuzz1351-tests-toster case 47), rStats.js does not. When does the warning come?
# Paired and unpaired, x or y constant, the log differences constant. Public calls only: the warnings and messages.
suppressPackageStartupMessages(library(TOSTER))
show <- function(label, ...) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch({ log_TOST(...); "ok" }, error = function(e) paste("error:", conditionMessage(e))),
    warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") },
    message = function(e) invokeRestart("muffleMessage"))
  cat(sprintf("%-34s %s | warnings: %s\n", label, r, paste(unique(w), collapse = "; ")))
}
show("paired, x constant (n 2)", x = c(2.01, 2.01), y = c(4.01, 2.01), paired = TRUE)
show("paired, x constant (n 5)", x = rep(3, 5), y = c(2, 3.5, 4, 2.5, 5), paired = TRUE)
show("paired, y constant (n 5)", x = c(2, 3.5, 4, 2.5, 5), y = rep(3, 5), paired = TRUE)
show("paired, both vary, log ratio constant", x = c(2, 4, 6, 8, 10), y = c(1, 2, 3, 4, 5), paired = TRUE)
show("paired, both vary", x = c(2, 4, 6, 8, 11), y = c(1, 2.5, 3, 4, 5), paired = TRUE)
show("unpaired, x constant", x = rep(3, 5), y = c(2, 3.5, 4, 2.5, 5))
show("unpaired, y constant", x = c(2, 3.5, 4, 2.5, 5), y = rep(3, 5))
show("paired, x constant, MET", x = rep(3, 5), y = c(2, 3.5, 4, 2.5, 5), paired = TRUE, hypothesis = "MET")
