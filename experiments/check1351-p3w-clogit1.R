# 1.35.1 P3w: survival's clogit with the exact likelihood: a missing covariate, and covariates on scales from 1e-300
# to 1e300, one factor at a time against the approximate likelihood. Public calls only.
# Run: cat <this file> | Rscript --vanilla -
suppressPackageStartupMessages(library(survival))
set.seed(1)
k <- 10
s <- rep(seq_len(k), each = 3)
y <- rep(c(1, 0, 0), k)
x1 <- round(0.8 * y + rnorm(3 * k), 2)
x2 <- round(rnorm(3 * k), 2)
fit <- function(lbl, d, method) {
  r <- tryCatch({ f <- clogit(y ~ x1 + x2 + strata(s), data = d, method = method); sprintf("coef %s n %d", paste(signif(coef(f), 8), collapse = " "), f$n) },
    error = function(e) paste("ERROR", conditionMessage(e)))
  cat(sprintf("%-24s %-12s %s\n", lbl, method, r))
}
d <- data.frame(y, x1, x2, s)
for (m in c("exact", "approximate")) fit("plain", d, m)
dn <- d; dn$x1[4] <- NA
for (m in c("exact", "approximate")) fit("x1 NA (row 4)", dn, m)
for (m in c("exact", "approximate")) fit("rows 4 dropped", d[-4, ], m)
dy <- d; dy$y[4] <- NA
for (m in c("exact", "approximate")) fit("y NA (row 4)", dy, m)
for (sc in c(1e-300, 1e-200, 1e-100, 1e-20, 1e20, 1e100, 1e200, 1e300)) {
  ds <- d; ds$x1 <- d$x1 * sc
  for (m in c("exact", "approximate")) fit(paste("x1 *", sc), ds, m)
}
ds <- d; ds$x1 <- d$x1 + 1e8
for (m in c("exact", "approximate")) fit("x1 + 1e8", ds, m)
ds <- d; ds$x1 <- d$x1 + 1e300
for (m in c("exact", "approximate")) fit("x1 + 1e300", ds, m)
