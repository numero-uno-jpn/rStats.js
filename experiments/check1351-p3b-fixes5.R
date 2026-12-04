# 1.35.1 P3b (continued, P4): R's values for the regression tests of BUG-reg-4 (rqPredict and rqPredictInterval coded
# new data on their own factor levels: a level missing from them shifted the columns) and BUG-reg-5 (rqSummary refused
# iid = TRUE). Public calls only.
suppressPackageStartupMessages({ library(quantreg); library(jsonlite) })
num <- function(v) sprintf("%.17g", v)
set.seed(1351305)
n <- 30
d <- data.frame(x1 = round(rnorm(n, 10, 3), 3), g = factor(sample(c("a", "b", "c"), n, TRUE), levels = c("a", "b", "c")))
d$y <- round(1 + 0.5 * d$x1 + c(a = 0, b = 1, c = -1)[as.character(d$g)] + rt(n, 3), 3)
f <- rq(y ~ x1 + g, data = d)
nd <- data.frame(x1 = c(8.5, 11.25, 9.75), g = factor(c("c", "b", "c"), levels = c("a", "b", "c")))
p <- predict(f, newdata = nd)
pi <- predict(f, newdata = nd, interval = "confidence")
s <- summary(f, iid = TRUE)
out <- list(data = list(y = num(d$y), x1 = num(d$x1), g = as.character(d$g)), newdata = list(x1 = num(nd$x1), g = as.character(nd$g)),
  predict = num(unname(p)), interval = list(fit = num(unname(pi[, 1])), lower = num(unname(pi[, 2])), upper = num(unname(pi[, 3]))),
  summary = num(as.vector(t(s$coefficients))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
