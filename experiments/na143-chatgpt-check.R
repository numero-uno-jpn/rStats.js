# Checks the outside reader's explanation of forecast's dm.test with a missing difference (answer
# experiments/na143-chatgpt-answer.md, item 5): the autocovariances from the k observed differences, but the length n
# (with the missing one) dividing their sum and in the Harvey-Leybourne-Newbold correction. The DM statistic written
# from Diebold-Mariano (1995) and Harvey, Leybourne and Newbold (1997), with n or k, against dm.test's.
suppressPackageStartupMessages(library(forecast))
set.seed(143)
n <- 48
e1 <- rnorm(n); e2 <- rnorm(n, sd = 1.3)
e1[n] <- NA
d <- e1^2 - e2^2
dobs <- d[!is.na(d)]; k <- length(dobs)
dm <- function(len, h = 1) {
  g0 <- sum((dobs - mean(dobs))^2) / k          # lag-0 autocovariance of the observed differences
  s <- mean(dobs) / sqrt(g0 / len)
  s * sqrt((len + 1 - 2 * h + h * (h - 1) / len) / len)
}
r <- dm.test(e1, e2, h = 1, power = 2)
cat(sprintf("dm.test statistic %.12f  parameter %s\n", r$statistic, paste(r$parameter, collapse = " ")))
cat(sprintf("formula with n = %d: %.12f\n", n, dm(n)))
cat(sprintf("formula with k = %d: %.12f\n", k, dm(k)))
cat(sprintf("ratio dm.test / k-version %.12f  sqrt(k/(k-1)) %.12f  sqrt(n/k) %.12f\n",
            r$statistic / dm(k), sqrt(k / (k - 1)), sqrt(n / k)))
r2 <- dm.test(e1[-n], e2[-n], h = 1, power = 2)
cat(sprintf("dm.test on the observed pairs %.12f\n", r2$statistic))
