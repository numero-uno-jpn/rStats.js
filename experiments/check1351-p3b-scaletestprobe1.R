# 1.35.1 P3b (p3g): R's scale_test and nominal_test give NA for every term in the fuzz (fuzz1351-regression-ordinal):
# are the refits failing because the fit's call refers to local variables? The same data fitted with the data in a
# closure (as the fuzz) and at the top level. Public calls only.
suppressPackageStartupMessages(library(ordinal))
set.seed(3)
n <- 60
d <- data.frame(y = factor(sample(c("y1", "y2", "y3", "y4"), n, TRUE)), x1 = round(rnorm(n), 3), x2 = round(rnorm(n), 3), g = factor(sample(c("a", "b", "c"), n, TRUE)))
local_fit <- function(dd) { rhs <- "x1 + g"; clm(as.formula(paste("y ~", rhs)), data = dd) }
f1 <- local_fit(d)
cat("closure fit:\n"); print(scale_test(f1)); print(nominal_test(f1))
f2 <- clm(y ~ x1 + g, data = d)
cat("top-level fit:\n"); print(scale_test(f2)); print(nominal_test(f2))
