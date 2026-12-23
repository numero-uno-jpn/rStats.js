# Reproductions of four report candidates without an R output of their own
suppressPackageStartupMessages({ library(survival); library(qcc); library(pwr) })
print("survfit: robust se(rmean), weights w and 100 w")
d <- data.frame(t = c(3, 5, 7, 8, 11, 12, 15, 20), s = c(1, 1, 0, 1, 1, 0, 1, 1), w = c(1, 2, 1.5, 0.5, 1, 2.5, 1, 0.8))
for (k in c(1, 100)) { d$v <- d$w * k; f <- survfit(Surv(t, s) ~ 1, d, weights = v, robust = TRUE); print(summary(f, rmean = 20)$table[c("rmean", "se(rmean)")]); print(f$std.err[1:3]) }
print("quantile type 1 at 0.07 of 1:100")
print(quantile(1:100, 0.07, type = 1)); print(quantile(1:100, 0.29, type = 1))
print("predict of a rank-deficient fit, x in two units")
y <- c(3.28, 1.054, 1.471, .041, .694, .789, .355, 2.921, .688, .483); x <- c(8.83, 6.01, 7.22, -6.12, -10.09, 2, .74, 7.28, 2.7, 3.29); g <- factor(c("b","c","c","c","b","c","a","b","c","c"))
for (u in c(1, 1e-9)) { e <- data.frame(y = y, x = x * u, g = g); m <- lm(y ~ x * g, e); w <- NULL; p <- withCallingHandlers(predict(m, data.frame(x = -1.2 * u, g = "a")), warning = function(c) { w <<- conditionMessage(c); invokeRestart("muffleWarning") }); print(c(u, p)); print(if (is.null(w)) "no warning" else w) }
print("pwr.r.test at r = 0, sig.level 0.9, greater")
print(pwr.r.test(n = 20, r = 0, sig.level = 0.9, alternative = "greater")$power)
print("process.capability: Cpm interval at a target 2 sd away")
set.seed(1); z <- matrix(rnorm(100), 25); q <- qcc(z, type = "xbar", plot = FALSE); r <- process.capability(q, spec.limits = c(-4, 4), target = 2 * q$std.dev + q$center, print = FALSE); print(r$indices)
