d <- data.frame(y = c(1.2, 2.3, 3.1, 4.8, 2.2, 5.9, 3.3, 4.1, 6.2, 7.7, 5.1, 8.8), g = gl(2, 6))
set.seed(1)
for (B in c(0, 10000)) { f <- free1way(y ~ g, data = d, B = B); print(confint(f, test = "Permutation"), digits = 9) }
f <- free1way(y ~ g, data = d, exact = TRUE); print(confint(f, test = "Permutation"), digits = 9)
f <- free1way(y ~ g, data = d); for (l in c(0.8, 0.9, 0.99)) print(confint(f, level = l), digits = 9)
s <- summary(f, test = "Permutation"); print(s$statistic, digits = 10); print(s$p.value, digits = 10)
print(wilcox.test(y ~ g, data = d, correct = FALSE, exact = FALSE)$p.value, digits = 10)
