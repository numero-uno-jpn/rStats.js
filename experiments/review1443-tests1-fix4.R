# 1.44.3 review of the tests (T3): which parts of a block formula may be calls (fix1: factor(w) | factor(b) stops).
options(digits = 15)
show <- function(label, expr) cat(label, ":", tryCatch(format(expr, digits = 15), error = function(e) paste("ERROR:", conditionMessage(e))), "\n")
d3 <- data.frame(y = c(1, 4, 2, 8, 5, 6, 3, 9, 7, 2.5, 11, 6.5), w = rep(c("a", "b", "c"), 4), b = rep(1:4, each = 3))
show("friedman factor group", friedman.test(y ~ factor(w) | b, data = d3)$statistic)
show("friedman factor block", friedman.test(y ~ w | factor(b), data = d3)$statistic)
show("quade factor group", quade.test(y ~ factor(w) | b, data = d3)$statistic)
show("quade factor block", quade.test(y ~ w | factor(b), data = d3)$statistic)
show("quade I response", quade.test(I(2 * y - 1) ~ w | b, data = d3)$statistic)
