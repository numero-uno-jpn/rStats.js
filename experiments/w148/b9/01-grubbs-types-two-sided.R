# b9 item 1: outliers' grubbs.test with two.sided = TRUE for types 10, 11 and 20, on designed samples:
# a sample without outliers (Studio's 24 values), the same with one high outlier, with two high outliers, with one at
# each end, and a small sample. For each: the one-sided p, the two-sided p and whether two-sided = 2 * one-sided, or
# 2 - 2 * one-sided (the reflection when the one-sided p is above 0.5).
suppressPackageStartupMessages(library(outliers))
cat("outliers", as.character(packageVersion("outliers")), "\n")
base <- c(18, 24, 16, 28, 21, 31, 19, 27, 14, 29, 22, 33, 17, 25, 20, 30, 15, 26, 23, 34, 18, 29, 21, 32)
samples <- list(
  none = base,
  oneHigh = c(base, 60),
  twoHigh = c(base, 58, 60),
  bothEnds = c(-10, base, 60),
  small = c(1.2, 2.3, 2.9, 3.1, 4.4, 5.0),
  small10 = c(3.1, 2.4, 2.9, 3.3, 2.8, 3.0, 2.7, 3.2, 2.6, 3.4)
)
for (nm in names(samples)) {
  x <- samples[[nm]]
  for (ty in c(10, 11, 20)) for (op in c(FALSE, TRUE)) {
    r1 <- try(grubbs.test(x, type = ty, opposite = op, two.sided = FALSE), silent = TRUE)
    r2 <- try(grubbs.test(x, type = ty, opposite = op, two.sided = TRUE), silent = TRUE)
    if (inherits(r1, "try-error") || inherits(r2, "try-error")) {
      cat(sprintf("%-8s n %2d type %d opposite %-5s: error %s", nm, length(x), ty, op,
                  if (inherits(r1, "try-error")) r1 else r2))
      next
    }
    p1 <- r1$p.value; p2 <- r2$p.value
    cat(sprintf("%-8s n %2d type %d opposite %-5s: stat %s | p1 %.12g p2 %.12g | 2p1 %.12g 2-2p1 %.12g | %s\n",
                nm, length(x), ty, op, paste(sprintf("%.6f", r1$statistic), collapse = " "), p1, p2,
                2 * p1, 2 - 2 * p1, r2$alternative))
  }
}
