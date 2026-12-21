# 1.44.3 review of the tests (T3): PMCMRplus's pageTest formula method stops ("argument groups is missing", fix2), so
# the value for pageTest("log(y) ~ w | b") is that of the blocks-by-treatments matrix of log(y) and of the vector form.
options(digits = 15)
suppressPackageStartupMessages(library(PMCMRplus))
show <- function(label, expr) cat(label, ":", tryCatch(format(expr, digits = 15), error = function(e) paste("ERROR:", conditionMessage(e))), "\n")
y <- c(1, 4, 2, 8, 5, 6, 3, 9, 7, 2.5, 11, 6.5); w <- factor(rep(c("a", "b", "c"), 4)); b <- factor(rep(1:4, each = 3))
m <- matrix(log(y), nrow = 4, byrow = TRUE)
show("pg matrix log", unlist(pageTest(m)[c("statistic", "p.value")]))
show("pg vector log", unlist(pageTest(log(y), w, b)[c("statistic", "p.value")]))
show("pg vector plain", unlist(pageTest(y, w, b)[c("statistic", "p.value")]))
