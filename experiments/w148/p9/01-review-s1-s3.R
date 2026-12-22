# Review of 1.48.0 (S1, S3): R's signif on exact halves and wilcox.test's digits.rank; ordinal's slice with grid = 1
p <- function(label, v) cat(label, paste(format(v, digits = 17), collapse = " "), "\n")
p("signif.halves.1", signif(c(0.5, 1.5, 2.5, 3.5, 0.15, 0.25, 0.35, -2.5), 1))
p("signif.0.125.2", signif(0.125, 2))
p("signif.1234568.5.7", signif(1234568.5, 7))
x <- c(2.5, 3, 5.1, 8.2, 9.3); y <- c(1.1, 4.4, 2.2, 6.6, 7.7, 0.4)
w <- suppressWarnings(wilcox.test(x, y, digits.rank = 1, exact = FALSE))
p("wilcox.digits1.W", unname(w$statistic)); p("wilcox.digits1.p", w$p.value)
suppressPackageStartupMessages(library(ordinal))
fm <- clm(rating ~ temp + contact, data = wine)
s <- tryCatch(slice(fm, parm = 1, grid = 1), error = function(e) conditionMessage(e))
if (is.character(s)) cat("slice.grid1.error", s, "\n") else {
  d <- s[[1]]; p("slice.grid1.theta", d[, 1]); p("slice.grid1.logLik", d$logLik)
  p("coef1", coef(fm)[1])
}
