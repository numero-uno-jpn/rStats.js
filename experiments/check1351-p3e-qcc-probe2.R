# 1.35.1 P3e: probe 2 of fuzz1351-descriptive-qcc: the probability limits of an np chart with unequal sizes and a
# center given (case 4428 of seed 1351017). Run: Rscript --vanilla - < experiments/check1351-p3e-qcc-probe2.R.
suppressPackageStartupMessages(library(qcc))
q <- qcc(c(29, 6, 6, 5), type = "np", sizes = c(60, 47, 57, 40), center = 0.96, confidence.level = 0.939, plot = FALSE)
cat("limits:", format(c(q$limits)), "\n")
cat("std.dev:", format(q$std.dev), "\n")
cat("qbinom(0.9695, n, 0.96 / 60) for n = 60, 47, 57, 40:", qbinom(0.9695, c(60, 47, 57, 40), 0.96 / 60), "\n")
cat("qbinom(0.9695, n, 0.96 / n):", qbinom(0.9695, c(60, 47, 57, 40), 0.96 / c(60, 47, 57, 40)), "\n")
p <- sum(c(29, 6, 6, 5)) / sum(c(60, 47, 57, 40))
cat("pooled p:", p, " qbinom(0.9695, n, pooled p):", qbinom(0.9695, c(60, 47, 57, 40), p), "\n")
q2 <- qcc(c(29, 6, 6, 5), type = "np", sizes = c(60, 47, 57, 40), center = 0.96, plot = FALSE)
cat("nsigmas 3: limits:", format(c(q2$limits)), "\n")
q3 <- qcc(c(29, 6, 6, 5), type = "np", sizes = c(60, 47, 57, 40), confidence.level = 0.939, plot = FALSE)
cat("no center, conf: limits:", format(c(q3$limits)), " center:", format(q3$center), "\n")
