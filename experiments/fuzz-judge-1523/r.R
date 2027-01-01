# grubbs.test on constant data; anova.loess where the larger model fits worse
suppressMessages(library(outliers)); options(digits = 10)
for (v in list(rep(2, 8), rep(0.1, 5), c(2, 2))) { g <- suppressWarnings(grubbs.test(v)); cat("constant, n", length(v), ": G", g$statistic[[1]], "U", g$statistic[[2]], "p", g$p.value, "\n") }
x <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16)
y <- c(1.2, 3.8, 9.1, 16.3, 24.8, 36.2, 48.9, 64.1, 81.2, 99.8, 121.1, 143.9, 169.2, 195.8, 225.1, 255.9)
e <- loess.control(statistics = "exact", surface = "direct")
a <- loess(y ~ x, degree = 2, span = 5, control = e)
b <- loess(y ~ x, degree = 1, span = 0.4, control = e)
cat("enp", a$enp, b$enp, "one.delta", a$one.delta, b$one.delta, "rss", sum(a$residuals^2), sum(b$residuals^2), "\n")
print(anova(a, b)); print(anova(b, a))
cat("F from the formula", ((sum(a$residuals^2) - sum(b$residuals^2)) / (a$one.delta - b$one.delta)) / (sum(b$residuals^2) / b$one.delta), "\n")
