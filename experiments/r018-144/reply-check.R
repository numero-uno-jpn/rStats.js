# R018 (1.44.2): the counterexample for the reply, with R's public output only.
# x = (1, 2, 2, 4), y = (2, 3, 5, 5): the interval at 0.95 has both ends at the first and last differences, level 1.
x <- c(1, 2, 2, 4); y <- c(2, 3, 5, 5)
r <- suppressWarnings(wilcox.test(x, y, conf.int = TRUE, exact = TRUE, conf.level = 0.95))
print(r$conf.int)
print(sort(outer(x, y, "-")))
# The original data's pooled midranks: one value alone, a triple, ..., a pair (1; 3, 3, 3; 5; 6; 7.5, 7.5).
print(rank(c(x, y)))
# Data with the same pattern of ties and the largest W (x on the four largest scores 7.5, 7.5, 6, 5): the exact
# conditional p-value of W >= 16 under the original data's null distribution.
x2 <- c(3, 4, 5, 5); y2 <- c(1, 2, 2, 2)
print(rank(c(x2, y2)))
r2 <- suppressWarnings(wilcox.test(x2, y2, alternative = "greater", exact = TRUE))
print(c(W = unname(r2$statistic), p = r2$p.value, one_in_70 = 1 / 70))
r3 <- suppressWarnings(wilcox.test(y2, x2, alternative = "less", exact = TRUE))
print(c(W = unname(r3$statistic), p = r3$p.value))
