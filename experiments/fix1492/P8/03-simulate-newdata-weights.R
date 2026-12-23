# lme4's simulate(newdata) of a fit with the weights in a column: does newdata need the column?
suppressPackageStartupMessages(library(lme4))
d <- data.frame(y = c(1.2, 2.1, 2.9, 4.4, 1.9, 2.2, 3.1, 4.9, 0.4, 1.8, 2.0, 3.5), x = rep(1:4, 3), g = rep(c("a", "b", "c"), each = 4), w = rep(c(1, 4, 25, 100), 3))
f <- suppressMessages(lmer(y ~ x + (1 | g), d, weights = w))
cat("sigma", sigma(f), "\n")
for (nd in list(d, d[c("x", "g")])) {
  s <- tryCatch(simulate(f, nsim = 3000, seed = 1, newdata = nd, re.form = NULL), error = function(e) conditionMessage(e))
  if (is.character(s)) cat("error:", s, "\n") else cat("newdata with", names(nd), ": sd of the first four rows", apply(as.matrix(s)[1:4, ], 1, sd), "\n")
}
