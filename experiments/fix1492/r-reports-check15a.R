# Issue 15, R105: roc.test(method = "venkatraman") with ties, order of the rows and size; R127: pwr.r.test
suppressPackageStartupMessages({ library(pROC); library(pwr) }); options(warn = 1)
cat(R.version.string, "pROC", as.character(packageVersion("pROC")), "pwr", as.character(packageVersion("pwr")), "\n")
t0 <- proc.time()[[3]]
V <- function(y, a, b, paired, n = 200) suppressWarnings(roc.test(roc(y, a, quiet = TRUE, direction = "<"), roc(y, b, quiet = TRUE, direction = "<"), method = "venkatraman", paired = paired, boot.n = n, progress = "none"))
set.seed(5); n <- 60; y <- rep(0:1, each = n / 2); a <- sample(1:4, n, TRUE) + y; b <- sample(1:4, n, TRUE) + y
cat("one paired data set, rows permuted within the classes: statistic, p\n")
for (i in 1:8) { o <- if (i == 1) 1:n else c(sample(n / 2), n / 2 + sample(n / 2)); set.seed(100); r <- V(y[o], a[o], b[o], TRUE, 500); cat(i, unname(r$statistic), r$p.value, "\n") }
cat("rows sorted by a, and by b\n"); for (s in list(a, b)) { o <- order(y, s); set.seed(100); r <- V(y[o], a[o], b[o], TRUE, 500); cat(unname(r$statistic), r$p.value, "\n") }
size <- function(paired, sorted, N) { k <- 0; for (i in 1:N) { a <- sample(1:4, n, TRUE) + y; b <- sample(1:4, n, TRUE) + y; o <- if (sorted) order(y, a) else 1:n; k <- k + (V(y[o], a[o], b[o], paired)$p.value < .05) }; k }
set.seed(6); N <- 200
for (s in c(FALSE, TRUE)) cat("paired, both markers of one distribution, rejections at 5 % of", N, if (s) "rows sorted by the first marker:" else "rows in random order:", size(TRUE, s, N), "\n")
cat("seconds", proc.time()[[3]] - t0, "\n")
cat("## R127: power at r = 0 must be the level\n"); for (l in c(.05, .4, .6, .9)) cat(l, pwr.r.test(n = 20, r = 0, sig.level = l, alternative = "greater")$power, "\n")
