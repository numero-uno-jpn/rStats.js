# 1.35.1 P3b (polr): MASS's polr with a contrasts argument, at the top level and with a data frame (public calls only).
suppressPackageStartupMessages(library(MASS))
set.seed(1)
d <- data.frame(y = factor(sample(c("a", "b", "c"), 40, TRUE)), x = rnorm(40), g = factor(sample(c("p", "q", "r"), 40, TRUE)))
print(tryCatch(coef(polr(y ~ x + g, data = d, contrasts = list(g = "contr.sum"))), error = function(e) conditionMessage(e)))
print(tryCatch(coef(polr(y ~ x + g, data = d, contrasts = list(g = contr.sum))), error = function(e) conditionMessage(e)))
d$g2 <- d$g; contrasts(d$g2) <- contr.sum(3)
print(tryCatch(coef(polr(y ~ x + g2, data = d)), error = function(e) conditionMessage(e)))
print(coef(polr(y ~ x + g, data = d)))
