# sizeedge-tests: R's rules that change with the sample size, at n - 1, n and n + 1 of each boundary (the edge check
# A-1 after 1.40.2: experiments/edgeall-log.md). The 1.35.1 covering arrays drew sizes 2 to 5, 8 to 50 and 10000, so
# the boundaries were seldom met on both sides. wilcox.test (exact below 50 values, the confidence interval too),
# ansari.test (exact below 50 each), cor.test Kendall (exact below 50) and Spearman (exact up to 1290), ks.test (exact
# below 100 values; two samples below m n = 10000), shapiro.test (its small-sample branch to 11; 5000 the largest).
# Each record: the function, its input (the data, written in full), its options and R's answer. Public calls only.
# Written for rStats.js (no ported code).
suppressPackageStartupMessages(library(jsonlite))
num <- function(v) I(ifelse(is.na(v), "NA", sprintf("%.17g", as.numeric(v))))
out <- list()
add <- function(fn, input, opts, expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  r <- if (inherits(v, "err")) list(error = v[[1]]) else {
    o <- list(statistic = num(unname(v$statistic)), p = num(v$p.value))
    if (!is.null(v$conf.int)) o$conf <- num(v$conf.int)
    if (!is.null(v$estimate)) o$estimate <- num(unname(v$estimate))
    if (!is.null(v$method)) o$method <- v$method
    o
  }
  r$warnings <- I(unique(w))
  out[[length(out) + 1]] <<- list(fn = fn, input = input, opts = opts, r = r)
}
draw <- function(n, shift = 0) round(rnorm(n, 10 + shift, 3), 3)

set.seed(1401)
# wilcox.test: one sample (exact below 50), two samples (exact when both below 50), with the confidence interval
for (n in c(49, 50, 51)) {
  x <- draw(n)
  add("wilcox.test", list(x = num(x)), list(mu = 10, conf.int = TRUE), wilcox.test(x, mu = 10, conf.int = TRUE))
  y <- draw(30, 1)
  add("wilcox.test", list(x = num(x), y = num(y)), list(conf.int = TRUE), wilcox.test(x, y, conf.int = TRUE))
}
# ansari.test: exact when both below 50
for (m in c(49, 50)) for (n in c(30, 49, 50)) {
  x <- draw(m); y <- draw(n) * 1.5
  add("ansari.test", list(x = num(x), y = num(y)), list(), ansari.test(x, y))
}
# cor.test: Kendall exact below 50, Spearman exact up to 1290 (no ties: values drawn without rounding)
for (n in c(49, 50, 51)) {
  x <- rnorm(n); y <- x + rnorm(n)
  add("cor.test", list(x = num(x), y = num(y)), list(method = "kendall"), cor.test(x, y, method = "kendall"))
}
for (n in c(1289, 1290, 1291)) {
  x <- rnorm(n); y <- 0.05 * x + rnorm(n)
  add("cor.test", list(x = num(x), y = num(y)), list(method = "spearman"), cor.test(x, y, method = "spearman"))
}
# ks.test: one sample exact below 100 values (no ties); two samples exact below m n = 10000
for (n in c(99, 100, 101)) {
  x <- rnorm(n)
  add("ks.test", list(x = num(x)), list(y = "pnorm"), ks.test(x, "pnorm"))
}
for (mn in list(c(99, 100), c(100, 100), c(100, 101))) {
  x <- rnorm(mn[1]); y <- rnorm(mn[2], 0.3)
  add("ks.test", list(x = num(x), y = num(y)), list(), ks.test(x, y))
}
# shapiro.test: the branch of 11 values and fewer, and the limit of 5000
for (n in c(10, 11, 12, 5000, 5001)) {
  x <- draw(n)
  add("shapiro.test", list(x = num(x)), list(), shapiro.test(x))
}
cat(toJSON(list(R = R.version.string, cases = out), auto_unbox = TRUE, digits = NA, null = "null", na = "string"), "\n")
