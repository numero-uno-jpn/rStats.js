# 1.35.1 P3b (p3h): R's values for the regression test of geeglm with a column near 1e-301 (x1 times 2^-1000, exact):
# geepack's exchangeable fit of the unscaled data (its own fit of the scaled column fails). Public calls only.
suppressPackageStartupMessages({ library(geepack); library(jsonlite) })
num <- function(v) sprintf("%.17g", v)
set.seed(7)
d <- data.frame(id = rep(1:8, each = 4), x1 = round(rnorm(32, 0, 2), 3), x2 = round(runif(32), 3))
d$y <- round(5 + d$x1 - d$x2 + rep(rnorm(8, 0, 0.5), each = 4) + rnorm(32), 3)
f <- geeglm(y ~ x1 + x2, id = id, data = d, corstr = "exchangeable", control = geese.control(epsilon = 1e-10, maxit = 200))
d2 <- d; d2$x1 <- d$x1 * 2^-1000
f2 <- tryCatch(geeglm(y ~ x1 + x2, id = id, data = d2, corstr = "exchangeable", control = geese.control(epsilon = 1e-10, maxit = 200)), error = function(e) NULL)
cat(toJSON(list(y = num(d$y), x1 = num(d$x1), x2 = num(d$x2), coefficients = num(coef(f)), vcov = num(as.vector(vcov(f))),
  alpha = num(summary(f)$corr$Estimate), scaledVcov = if (is.null(f2)) "error" else num(as.vector(vcov(f2)))), auto_unbox = TRUE))
