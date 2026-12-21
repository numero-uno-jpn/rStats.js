# 1.35.1 P3b (continued, P4): R's values for the regression tests of the fixes of rq and its summaries found on the
# covering arrays (experiments/fuzz1351-regression-rq.R): the fit of a response far from 0, the simplex on tied data
# that cycled, the rank intervals with few rows, and the nid bandwidth (the level does not change it). Public calls only.
suppressPackageStartupMessages({ library(quantreg); library(jsonlite) })
num <- function(v) sprintf("%.17g", v)
set.seed(1351307)
n <- 32
off <- data.frame(x1 = sample(seq(4, 16, 2), n, TRUE), g = sample(c("a", "b", "c"), n, TRUE))
off$y <- 1e8 + round(1 + 0.5 * off$x1 + c(a = 0, b = 1, c = -1)[off$g] + rt(n, 3))
fo <- lapply(c("fn", "br"), function(m) rq(y ~ x1 + g, data = off, tau = c(0.25, 0.5, 0.75), method = m))
tied <- data.frame(y = c(6, 8, 6, 259.26, 5, 8), x1 = c(6, 10, 8, 14, 10, 8), g = c("b", "b", "b", "a", "a", "b"))
ft <- rq(y ~ x1 + g, data = tied)
few <- data.frame(y = c(5.4473876953124998e-06, 7.7266693115234378e-06, 4.1732788085937503e-06, 7.677078247070313e-07),
  x1 = c(1.1591911315917968e-05, 1.3707160949707031e-05, 9.2744827270507809e-06, 6.2713623046874996e-06), g = c("c", "b", "c", "c"))
fw <- rq(y ~ x1 + g, data = few)
set.seed(1351308)
m <- 40
d <- data.frame(x1 = rnorm(m, 10, 3))
d$y <- 1 + 0.5 * d$x1 + rt(m, 3)
fd <- rq(y ~ x1, data = d)
nd <- data.frame(x1 = c(7, 13))
pr <- predict(fd, newdata = nd, interval = "confidence", level = 0.9)
out <- list(
  offset = list(data = list(y = num(off$y), x1 = num(off$x1), g = off$g),
    fn = list(coefficients = num(as.vector(t(coef(fo[[1]])))), rho = num(fo[[1]]$rho)),
    br = list(coefficients = num(as.vector(t(coef(fo[[2]])))), rho = num(fo[[2]]$rho))),
  tied = list(data = list(y = num(tied$y), x1 = num(tied$x1), g = tied$g), rho = num(ft$rho),
    rank = num(as.vector(t(summary(ft, se = "rank")$coefficients)))),
  few = list(data = list(y = num(few$y), x1 = num(few$x1), g = few$g),
    level5 = num(as.vector(t(summary(fw, se = "rank", alpha = 0.5)$coefficients))),
    level9 = num(as.vector(t(summary(fw, se = "rank", alpha = 0.1)$coefficients)))),
  nid = list(data = list(y = num(d$y), x1 = num(d$x1)), newdata = num(nd$x1),
    se = num(summary(fd, se = "nid")$coefficients[, 2]), se10 = num(summary(fd, se = "nid", alpha = 0.1)$coefficients[, 2]),
    lower90 = num(unname(pr[, 2])), upper90 = num(unname(pr[, 3]))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
