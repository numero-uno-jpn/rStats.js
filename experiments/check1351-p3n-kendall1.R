# 1.35.1 P3n: the fields of irr's kendall result (for the record of fuzz1351-tests-htestAagree), with ties and without.
# Run: Rscript --vanilla - < experiments/check1351-p3n-kendall1.R. Public calls only.
suppressPackageStartupMessages(library(irr))
r <- kendall(cbind(c(1, 2, 3, 4), c(2, 1, 4, 3), c(1, 3, 2, 4)))
cat("names:", names(r), "\n")
str(r[setdiff(names(r), "method")])
r2 <- kendall(cbind(c(1, 1, 3, 4), c(2, 1, 4, 3), c(1, 3, 3, 4)))
str(r2[setdiff(names(r2), "method")])
r3 <- kendall(cbind(c(1, 1, 3, 4), c(2, 1, 4, 3), c(1, 3, 3, 4)), correct = TRUE)
str(r3[setdiff(names(r3), "method")])
