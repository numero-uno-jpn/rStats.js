# 1.28.0 experiment 3: williamsTest's critical values for doses 2..10 as a function of the df with n_i / n0 = 1
# (n0 = 1, doses 2..10 of size 1, dose 1 of size df + 1) and with n0 / n_i = 2 (n0 = 2, doses 2..10 of size 1, dose 1
# of size df), and other ratios; shirleyWilliamsTest's at the same ratios (log 3)
suppressPackageStartupMessages({ library(PMCMRplus); library(jsonlite) })
out <- list()
set.seed(3)
crit <- function(sizes) { g <- factor(rep(seq_along(sizes) - 1, sizes)); x <- rnorm(length(g))
  f <- suppressWarnings(williamsTest(x, g)); c(df = unname(f$parameter), as.vector(f$crit.value)) }
dfs <- c(5:130, 135, 140, 150, 160, 180, 200, 250, 300, 400, 500, 750, 1000, 2000, 5000, 10000, 1e5)
out$dfs <- dfs
out$w1 <- t(sapply(dfs, function(v) crit(c(1, v + 1, rep(1, 9)))))
out$w2 <- t(sapply(dfs, function(v) crit(c(2, v, rep(1, 9)))))
# other ratios at a few df: n0 = 3, 4, 6 and 3/2 (n0 = 3, n_i = 2)
few <- c(6, 12, 20, 25, 40, 90, 120, 500)
out$few <- few
out$w3 <- t(sapply(few, function(v) crit(c(3, v - 1, rep(1, 9)))))
out$w4 <- t(sapply(few, function(v) crit(c(4, v - 2, rep(1, 9)))))
out$w6 <- t(sapply(few, function(v) crit(c(6, v - 4, rep(1, 9)))))
out$w15 <- t(sapply(few[few > 11], function(v) crit(c(3, v - 10, rep(2, 9)))))
# shirleyWilliamsTest (one-sided look-up) at the ratios 1, 2, 3, 3/2 with ten doses
scrit <- function(sizes) { g <- factor(rep(seq_along(sizes) - 1, sizes)); x <- rnorm(length(g))
  f <- suppressWarnings(suppressMessages(shirleyWilliamsTest(x, g, alternative = "greater"))); as.vector(f$crit.value) }
out$sw <- list(w1 = scrit(c(2, rep(2, 10))), w2 = scrit(c(4, rep(2, 10))), w3 = scrit(c(6, rep(2, 10))), w15 = scrit(c(3, rep(2, 10))), w05 = scrit(c(1, rep(2, 10))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string", null = "null"))
