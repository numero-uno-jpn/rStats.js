# 1.35.1 P3b (p3h): R's values for the regression tests of the fixes found on the covering arrays of
# experiments/fuzz1351-regression-aovtools.R: se.contrast and model.tables' standard errors of a response near 1e301
# (y times 2^1000, exact), from R's values on y (R's own on the scaled y overflow). Public calls only.
suppressPackageStartupMessages(library(jsonlite))
num <- function(v) sprintf("%.17g", v)
d <- data.frame(y = c(10.2, 9.1, 11.4, 10.8, 9.9, 12.1, 10.5, 8.7, 11.9, 10.1, 9.4, 12.6), A = factor(rep(c("a", "b", "c"), 4)), B = factor(rep(c("p", "q"), each = 6)))
f <- aov(y ~ A + B, data = d)
s <- se.contrast(f, list(d$A == "a", d$A == "b", d$A == "c"), coef = c(-1, 0.5, 0.5))
mt <- model.tables(f, se = TRUE)
d2 <- d; d2$y <- d$y * 2^1000
f2 <- aov(y ~ A + B, data = d2)
s2 <- tryCatch(se.contrast(f2, list(d$A == "a", d$A == "b", d$A == "c"), coef = c(-1, 0.5, 0.5)), error = function(e) conditionMessage(e))
cat(toJSON(list(y = num(d$y), seContrast = num(s), se = num(unlist(mt$se)), seNames = names(mt$se), seContrastScaled = if (is.numeric(s2)) num(s2) else s2), auto_unbox = TRUE))
