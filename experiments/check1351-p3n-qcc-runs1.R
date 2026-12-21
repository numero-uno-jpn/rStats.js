# 1.35.1 P3n: probe of qcc's runs with a run length longer than the data (case 665 of fuzz1351-descriptive-qcc after
# the arrays were made again: 12 points above the center, run.length 16, R reports the runs 7 to 12).
# Run: Rscript --vanilla - < experiments/check1351-p3n-qcc-runs1.R. Public calls only.
suppressPackageStartupMessages(library(qcc))
x12 <- c(5.1, 4.2, 6.3, 5.5, 4.9, 5.0, 6.1, 5.2, 4.8, 5.6, 5.3, 5.9)
for (rl in c(7, 8, 12, 13, 16, 30)) {
  old <- qcc.options("run.length"); qcc.options(run.length = rl)
  q <- qcc(x12, type = "xbar.one", center = 1, plot = FALSE)
  q2 <- qcc(c(x12, x12), type = "xbar.one", center = 1, plot = FALSE)
  cat("run.length", rl, " option now", qcc.options("run.length"), ": 12 points runs", q$violations$violating.runs, "| 24 points runs", q2$violations$violating.runs, "\n")
  qcc.options(run.length = old)
}
