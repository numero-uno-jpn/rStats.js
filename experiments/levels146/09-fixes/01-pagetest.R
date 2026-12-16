# levels 1.46.0 (b) fixes, probe 1: whether PMCMRplus's pageTest has a formula form (to choose the naAction of
# rStats.js's pageTest("y ~ g | b", data)), and how its other forms treat a missing value. Public calls only.
suppressPackageStartupMessages(library(PMCMRplus))
options(digits = 15)
run <- function(label, expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  cat(sprintf("%-34s %s%s\n", label, if (is.character(r)) paste(r, collapse = " ") else paste(sprintf("%.15g", r), collapse = " "),
    if (length(w)) paste0("  [W] ", paste(unique(w), collapse = " | ")) else ""))
}
y <- c(1.2, 2.3, 3.1, 0.9, 2.8, 3.5, 1.5, 1.9, 2.7, 1.1, 2.2, 3.9, 0.7, 2.5, 3.3)
g <- rep(c("a", "b", "c"), 5)
b <- rep(paste0("B", 1:5), each = 3)
d <- data.frame(y = y, g = factor(g), b = factor(b))
m <- matrix(y, ncol = 3, byrow = TRUE)
run("matrix statistic", pageTest(m)$statistic)
run("matrix p", pageTest(m)$p.value)
run("y, groups, blocks statistic", pageTest(y, factor(g), factor(b))$statistic)
run("formula statistic", pageTest(y ~ g | b, data = d)$statistic)
run("formula with data, p", pageTest(y ~ g | b, data = d)$p.value)
# a missing y: the vector form and (when it exists) the formula form with na.omit / na.fail
y2 <- y; y2[5] <- NA
d2 <- data.frame(y = y2, g = factor(g), b = factor(b))
run("vector form, NA in y", pageTest(y2, factor(g), factor(b))$statistic)
run("formula, NA in y", pageTest(y ~ g | b, data = d2)$statistic)
run("formula, NA, na.action = na.omit", pageTest(y ~ g | b, data = d2, na.action = na.omit)$statistic)
run("formula, NA, na.action = na.fail", pageTest(y ~ g | b, data = d2, na.action = na.fail)$statistic)
# the same without the block that held the NA (the complete-block answer)
keep <- b != "B2"
run("vector form without block B2", pageTest(y[keep], factor(g[keep]), factor(b[keep]))$statistic)
# friedman.test's formula form for comparison (stats)
run("friedman formula, NA", friedman.test(y ~ g | b, data = d2)$statistic)
run("friedman formula, NA, na.fail", friedman.test(y ~ g | b, data = d2, na.action = na.fail)$statistic)
