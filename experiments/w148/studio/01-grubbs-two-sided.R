# 1.48.0: rStats Studio's feedback on 1.47.0 (item 1): outliers' grubbs.test two-sided on a sample without outliers.
suppressPackageStartupMessages(library(outliers))
cat("outliers", as.character(packageVersion("outliers")), "\n")
x <- c(18, 24, 16, 28, 21, 31, 19, 27, 14, 29, 22, 33, 17, 25, 20, 30, 15, 26, 23, 34, 18, 29, 21, 32)
for (ts in c(FALSE, TRUE)) for (op in c(FALSE, TRUE)) {
  r <- grubbs.test(x, type = 10, two.sided = ts, opposite = op)
  cat(sprintf("two.sided %s opposite %s: G %.6f U %.6f p %.10g | %s\n", ts, op, r$statistic[1], r$statistic[2], r$p.value, r$alternative))
}
y <- c(x, 60)
r <- grubbs.test(y, type = 10, two.sided = TRUE); cat(sprintf("with 60, two.sided: G %.6f p %.10g\n", r$statistic[1], r$p.value))
r <- grubbs.test(y, type = 10); cat(sprintf("with 60, one-sided: G %.6f p %.10g\n", r$statistic[1], r$p.value))
