# 1.35.1 P3n: probe 1 of outliers' grubbs.test (type 10): which value it tests (highest, lowest, by the distance from
# the mean?), with opposite and two.sided, how the alternative prints the value, and pgrubbs / qgrubbs at the edges.
# Run: Rscript --vanilla - < experiments/check1351-p3n-grubbs1.R. Public calls only.
suppressPackageStartupMessages(library(outliers))
xs <- list(c(1, 2, 3), c(1, 2, 3, 10), c(-10, 1, 2, 3), c(1, 2, 3, 4), c(0, 0, 0, -1.9073486328125e-06),
  c(95.367431090354913, 95.36743187236786, 95.36743233299255), c(1, 5, 9), c(2.5, 3.1, 1.2, 8.7, 4.4), c(-3, 1, 1, 1, 0.5))
for (x in xs) for (op in c(FALSE, TRUE)) for (ts in c(FALSE, TRUE)) {
  t <- grubbs.test(x, opposite = op, two.sided = ts)
  cat(sprintf("x = %s opposite %s two.sided %s: G %.17g U %.17g p %.17g | %s\n", paste(format(x, digits = 17), collapse = " "), op, ts,
    t$statistic[1], t$statistic[2], t$p.value, t$alternative))
}
cat("as.character:", as.character(c(4.0821532000000007e-298, 2.4860000000000003e-300, 0.1 + 0.2, 1 / 3, 123456789012345678, 1e-5, 1e5, 100000, 1e15, 1e16, 123456.7, -0.5, 1.0000024726000001e+308)), sep = "\n  ")
cat("pgrubbs(c(-1, NaN, 0, 0.5), 3):", format(pgrubbs(c(-1, NaN, 0, 0.5), 3), digits = 17), "\n")
cat("pgrubbs(c(-1, 0), 6):", format(pgrubbs(c(-1, 0), 6), digits = 17), "\n")
cat("qgrubbs(c(0, 1, 1 - 1e-9, 1e-9), 6):", format(qgrubbs(c(0, 1, 1 - 1e-9, 1e-9), 6), digits = 17), "\n")
cat("pgrubbs(2, 6, opposite?) two.sided pieces: ", format(pgrubbs(2, 6), digits = 17), "\n")
