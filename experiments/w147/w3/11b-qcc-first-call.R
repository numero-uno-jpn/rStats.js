# UNRESOLVED-qcc-1: in a fresh session, qcc.options(run.length = 16) and then qcc() twice, and the same after a first
# qcc() call. Public calls only.
suppressPackageStartupMessages(library(qcc))
x12 <- c(5.1, 4.2, 6.3, 5.5, 4.9, 5.0, 6.1, 5.2, 4.8, 5.6, 5.3, 5.9)
qcc.options(run.length = 16)
cat("first qcc after setting 16:", qcc(x12, type = "xbar.one", center = 1, plot = FALSE)$violations$violating.runs, "| option", unlist(qcc.options("run.length")), "\n")
cat("second qcc:", qcc(x12, type = "xbar.one", center = 1, plot = FALSE)$violations$violating.runs, "| option", unlist(qcc.options("run.length")), "\n")
qcc.options(run.length = 9)
cat("third qcc with 9:", qcc(x12, type = "xbar.one", center = 1, plot = FALSE)$violations$violating.runs, "\n")
