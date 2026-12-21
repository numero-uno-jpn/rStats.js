# 1.44.3 review of the tests (T3): PMCMRplus's pageTest formula with factors (fix1 gave it character/numeric columns).
options(digits = 15)
suppressPackageStartupMessages(library(PMCMRplus))
show <- function(label, expr) cat(label, ":", tryCatch(format(expr, digits = 15), error = function(e) paste("ERROR:", conditionMessage(e))), "\n")
d3 <- data.frame(y = c(1, 4, 2, 8, 5, 6, 3, 9, 7, 2.5, 11, 6.5), w = factor(rep(c("a", "b", "c"), 4)), b = factor(rep(1:4, each = 3)))
show("pg log", unlist(pageTest(log(y) ~ w | b, data = d3)[c("statistic", "p.value")]))
show("pg plain", unlist(pageTest(y ~ w | b, data = d3)[c("statistic", "p.value")]))
show("pg sqrt", unlist(pageTest(sqrt(y) ~ w | b, data = d3)[c("statistic", "p.value")]))
show("quade log", unlist(quade.test(log(y) ~ w | b, data = d3)[c("statistic", "p.value")]))
