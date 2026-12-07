# 1.35.1 P3w: survival's clogit with the exact likelihood and a constant covariate (aliased), with and without a
# missing value, one factor at a time (case 17 of experiments/fuzz1351-tests-Csurv.json). Public calls only.
# Run: cat <this file> | Rscript --vanilla -
suppressPackageStartupMessages(library(survival))
y <- c(1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0)
s <- c(1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4)
x2 <- c(0.5, -1.2, 0.3, 1.1, -0.4, 0.8, -0.9, 0.2, 1.4, -0.3, 0.6, -1.5, 0.1)
fit <- function(lbl, x1, method) {
  d <- data.frame(y, x1, x2, s)
  r <- tryCatch({ f <- clogit(y ~ x1 + x2 + strata(s), data = d, method = method); sprintf("coef %s n %d loglik %s", paste(signif(coef(f), 8), collapse = " "), f$n, paste(signif(f$loglik, 8), collapse = " ")) },
    error = function(e) paste("ERROR", conditionMessage(e)))
  cat(sprintf("%-26s %-12s %s\n", lbl, method, r))
}
k <- rep(1.41, 13)
kn <- k; kn[3] <- NA
v <- round(seq(-1, 1, length.out = 13), 2)
vn <- v; vn[3] <- NA
for (m in c("exact", "approximate")) {
  fit("varying", v, m); fit("varying, NA", vn, m); fit("constant 1.41", k, m); fit("constant 1.41, NA", kn, m)
  fit("constant 0", rep(0, 13), m); fit("constant 1", rep(1, 13), m); fit("constant 1, NA", replace(rep(1, 13), 3, NA), m)
  fit("constant 1.41, row 3 out", replace(k, 3, 1.41), m)
}
cat("rows without row 3:\n")
y <- y[-3]; s <- s[-3]; x2 <- x2[-3]
for (m in c("exact", "approximate")) fit("constant 1.41, 12 rows", k[-3], m)
