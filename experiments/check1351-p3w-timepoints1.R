# 1.35.1 P3w: cmprsk's timepoints just below a jump of the curve of cause 1 at 8: how far below a jump time the jump is already taken,
# for times near 0, 1e4 and 1e8 (case 133 of experiments/fuzz1351-tests-Csurv.json). Public calls only.
# Run: cat <this file> | Rscript --vanilla -
suppressPackageStartupMessages(library(cmprsk))
ft0 <- c(2, 4, 6, 8, 10, 12)
fs <- c(1, 1, 2, 1, 0, 1)
for (off in c(0, 1e4, 1e8, 1e12)) {
  fit <- cuminc(ft0 + off, fs)
  for (d in c(1e-3, 1e-2, 0.1, 0.5, 0.9, 1.4, 1.6, 2)) {
    tt <- off + 8 - d
    e <- timepoints(fit, tt)$est
    cat(sprintf("offset %-6g t = 8 - %-6g est %s\n", off, d, paste(format(e[, 1], digits = 6), collapse = " ")))
  }
}
