# Issue 15, third round: R104 (is the test two-sided?), R112 (what the manual says of threshold and eps; the prediction itself)
suppressPackageStartupMessages({ library(PMCMRplus); library(e1071) }); options(warn = 1)
cat(R.version.string, "PMCMRplus", as.character(packageVersion("PMCMRplus")), "e1071", as.character(packageVersion("e1071")), "\n")
cat("## R104\n")
x <- c(8, 9, 11, 10, 7, 9, 12, 10, 13, 11, 12, 15, 14, 16, 13, 17); g <- gl(4, 4)
for (a in c("two.sided", "greater", "less")) for (s in c(1, -1)) { set.seed(1); r <- tryCatch(shirleyWilliamsTest(s * x, g, alternative = a, method = "boot", nperm = 2000), error = function(e) conditionMessage(e)); if (is.list(r)) cat(a, "sign", s, "statistic", round(r$statistic, 4), "p", round(r$p.value, 4), "alternative", r$alternative, "\n") else cat(a, s, r, "\n") }
cat("## R112\n"); set.seed(1); d <- data.frame(x = c(rnorm(20, 0, 1), rnorm(20, 10, .1))); k <- factor(rep(c("a", "b"), each = 20)); m <- naiveBayes(d, k); print(m$tables)
for (v in c(5, 12, 14, 30, 60)) { p <- predict(m, data.frame(x = v), type = "raw"); l <- sapply(1:2, function(i) dnorm(v, m$tables$x[i, 1], m$tables$x[i, 2], log = TRUE)); cat("x", v, "raw", signif(p, 4), "log densities", signif(l, 5), "larger:", c("a", "b")[which.max(l)], "predicted:", as.character(predict(m, data.frame(x = v))), "\n") }
for (th in c(.001, 1e-300)) cat("threshold", th, "x 60 predicted", as.character(predict(m, data.frame(x = 60), threshold = th)), "\n")
