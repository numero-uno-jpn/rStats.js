# levels 1.45.1 probe 7: clinfun's jonckheere.test with an ordered factor holding an empty level; lda's formula with
# na.action = na.fail on a level left out
suppressPackageStartupMessages({ library(clinfun); library(MASS) })
run <- function(label, expr) {
  r <- tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e)))
  cat(sprintf("%-34s %s\n", label, paste(r, collapse = " ")))
}
num <- function(v) sprintf("%.15g", v)
xj <- c(1.1, 2.0, 1.6, 2.4, 3.5, 2.9, 3.1, 4.6, 4.0, 3.8, 5.2, 4.9)
gj <- rep(c("a", "b", "d"), each = 4)
run("clinfun ordered without empty", { r <- jonckheere.test(xj, ordered(gj, levels = c("a", "b", "d"))); c(num(r$statistic), num(r$p.value)) })
run("clinfun ordered with empty c", { r <- jonckheere.test(xj, ordered(gj, levels = c("a", "b", "c", "d"))); c(num(r$statistic), num(r$p.value)) })
x1 <- c(1.2, 2.3, 3.1, 0.8, 2.9, 4.2, 5.1, 3.8, 6.0, 5.5, 7.1, 6.4, 2.2, 3.3, 4.9)
x2 <- c(0.5, 1.9, 2.2, 1.1, 0.7, 3.0, 2.5, 1.4, 3.9, 2.8, 2.0, 4.4, 1.6, 2.4, 3.1)
g <- rep(c("a", "b", "c"), 5)
d <- data.frame(x1, x2, g = factor(g, levels = c("a", "b")))
run("lda formula na.fail", { f <- lda(g ~ x1 + x2, d, na.action = na.fail); f$N })
run("lda formula prior 0.3 0.7", { f <- lda(g ~ x1 + x2, d, prior = c(0.3, 0.7)); c(f$N, num(f$scaling)) })
