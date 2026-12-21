# 1.35.1 P3b (continued, P4): R's values for the regression test of BUG-reg-6 (rq left the rows of weight 0 out of its
# fitted values and residuals; R's rq keeps every row of the model frame). Public calls only.
suppressPackageStartupMessages({ library(quantreg); library(jsonlite) })
num <- function(v) sprintf("%.17g", v)
set.seed(1351306)
n <- 20
d <- data.frame(x1 = round(rnorm(n, 10, 3), 3))
d$y <- round(1 + 0.5 * d$x1 + rt(n, 3), 3)
d$w <- c(0, rep(1, 8), 0, rep(2, 9), 0)
d$y[5] <- NA
f <- rq(y ~ x1, data = d, weights = w)
f2 <- rq(y ~ x1, data = d, weights = w, tau = c(0.25, 0.75))
out <- list(data = list(y = num(d$y), x1 = num(d$x1), w = num(d$w)),
  coefficients = num(unname(coef(f))), fitted = num(unname(fitted(f))), residuals = num(unname(resid(f))),
  fitted2 = num(as.vector(fitted(f2))), residuals2 = num(as.vector(resid(f2))), dim2 = dim(fitted(f2)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
