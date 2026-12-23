# Issue 15, R105 again: the order of controls and cases among tied values
suppressPackageStartupMessages(library(pROC)); t0 <- proc.time()[[3]]
V <- function(y, a, b, paired, n) suppressWarnings(roc.test(roc(y, a, quiet = TRUE, direction = "<"), roc(y, b, quiet = TRUE, direction = "<"), method = "venkatraman", paired = paired, boot.n = n, progress = "none"))
cut4 <- function(x) pmax(0, pmin(3, floor((x + 1.5) / (3.5 / 4))))
make <- function(paired, n0 = 40, n1 = 40) { y <- rep(0:1, c(n0, n1)); m <- rnorm(n0 + n1); f <- function() { e <- rnorm(n0 + n1); y + if (paired) .6 * m + .8 * e else e }; list(y = y, a = cut4(f()), b = f()) }
set.seed(5)
for (paired in c(TRUE, FALSE)) { d <- make(paired); cat(if (paired) "paired" else "unpaired", ": one data set, marker 1 with 4 values, marker 2 continuous: statistic, p\n")
  for (k in 1:5) { o <- switch(k, 1:80, 80:1, sample(80), sample(80), sample(80)); set.seed(100); r <- V(d$y[o], d$a[o], d$b[o], paired, 500); cat("  ", c("controls first", "cases first", "shuffled", "shuffled", "shuffled")[k], unname(r$statistic), r$p.value, "\n") } }
N <- 100
for (paired in c(TRUE, FALSE)) for (k in 1:2) { set.seed(20261223); r <- 0; for (i in 1:N) { d <- make(paired); o <- if (k == 1) 1:80 else sample(80); r <- r + (V(d$y[o], d$a[o], d$b[o], paired, 99)$p.value <= .05) }
  cat(if (paired) "paired" else "unpaired", c("controls first", "shuffled")[k], ": rejections at 5 % under the null hypothesis,", r, "of", N, "\n") }
cat("seconds", proc.time()[[3]] - t0, "\n")
