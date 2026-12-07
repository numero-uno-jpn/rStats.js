# 1.35.1 P3t: R's values for the regression tests of test/check1351Fixes-p3t.test.ts (free1way and rfree1way). Public
# calls only. x86_64 R (rfree1way draws from R's stream).
suppressPackageStartupMessages(library(survival))
w <- function(expr) { ws <- character(0); v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))), warning = function(c) { ws <<- c(ws, conditionMessage(c)); invokeRestart("muffleWarning") }); list(v = v, w = ws) }
num <- function(x) paste(sprintf("%.17g", x), collapse = " ")
# rfree1way: truncated sizes, and the rows of classes block by block
set.seed(11); z <- rfree1way(5, alloc_ratio = 0.5); cat("rf1 y", num(z$y), "| g", as.character(z$groups), "\n")
set.seed(12); z <- rfree1way(3, alloc_ratio = 1.5, blocks = 2, strata_ratio = 0.5); cat("rf2 y", num(z$y), "| g", as.character(z$groups), "| b", as.character(z$blocks), "\n")
set.seed(13); z <- rfree1way(2, delta = 1, blocks = 2, prob = c(0.2, 0.3, 0.5)); cat("rf3 y", as.character(z$y), "| g", as.character(z$groups), "| b", as.character(z$blocks), "\n")
r <- w(rfree1way(5, alloc_ratio = -1)); cat("rf4", r$v[1], "\n")
# nbins: quantiles of every response, also of weight 0
y <- c(3.1, 2.2, 5.9, 4.4, 1.7, 6.3, 7.5, 2.8, 4.9, 8.1, 3.6, 6.8)
g <- factor(rep(c("A", "B"), each = 6))
wt <- c(2, 0, 1, 3, 0, 2, 1, 1, 0, 2, 3, 1)
f <- free1way(y ~ g, weights = wt, nbins = 2); cat("nb0w", num(c(coef(f), logLik(f))), "\n")
# B negative
r <- w(free1way(y ~ g, B = -1)); cat("Bneg", r$v[1], "\n")
# one-sided Rao and likelihood ratio
f <- free1way(y ~ g)
s <- summary(f, test = "Rao", alternative = "less"); cat("raoL", num(c(s$statistic, s$p.value)), "\n")
s <- summary(f, test = "Rao", alternative = "greater"); cat("raoG", num(c(s$statistic, s$p.value)), "\n")
r <- w(summary(f, test = "LRT", alternative = "greater")); cat("lrtG", r$v[1], "\n")
# confint that cannot be inverted (two observations)
d2 <- data.frame(y = c(6.7634582519531247e-06, 6.0377120971679691e-06), g = factor(c("A", "B")))
r <- w(confint(free1way(y ~ g, data = d2), test = "LRT")); cat("ci2", if (is.character(r$v)) r$v else num(r$v), "|", r$w, "\n")
d3 <- data.frame(y = c(1.5, 2.5), g = factor(c("A", "B")))
r <- w(confint(free1way(y ~ g, data = d3), test = "LRT")); cat("ci3", if (is.character(r$v)) r$v else num(r$v), "|", r$w, "\n")
# Jeffreys: optim stalled below (fuzz1351-tests-htestA2fw case 46)
y46 <- c(100000012, 100000012, 100000006, 100000012, 100000014, 100000008, 100000016, 100000016)
g46 <- factor(c("A", "A", "A", "B", "B", "B", "B", "B")); w46 <- c(1, 2, 4, 5, 2, 0, 1, 3)
f <- free1way(y46 ~ g46, weights = w46, link = "cloglog", MPL_Jeffreys = TRUE); cat("j46", num(c(coef(f), logLik(f), vcov(f))), "\n")
# a weight of 1e8 with mu -1 (case 123 without the penalty)
y123 <- c(7.62939453125e-06, 0.00039150238037109373, 1.1444091796875e-05, 9.5367431640625e-06, 1.33514404296875e-05, 1.33514404296875e-05, 9.5367431640625e-06, 1.52587890625e-05, 1.52587890625e-05, 1.33514404296875e-05, 1.1444091796875e-05, 1.33514404296875e-05, 1.33514404296875e-05)
g123 <- factor(c("A", "A", "A", "A", "B", "B", "B", "C", "C", "C", "C", "C", "C")); w123 <- c(5, 1, 1, 4, 2, 4, 2, 1, 2, 2, 4, 1e8, 3)
r <- w(free1way(y123 ~ g123, weights = w123, link = "cloglog", mu = -1)); cat("m123", num(c(coef(r$v), logLik(r$v))), "|", r$w, "\n")
