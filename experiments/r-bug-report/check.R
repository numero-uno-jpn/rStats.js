library(splines); x <- 1:6; y <- c(20, 15, 11, 8, 6, 5); s <- interpSpline(x, y); print(all(diff(predict(s, seq(1, 6, .01))$y) < 0)); print(predict(backSpline(s), y)$y)
for (k in c(1e-8, 1e-6, 1e7, 1e8)) print(tryCatch(predict(interpSpline(x * k, y), 2.5 * k)$y, error = conditionMessage))
d <- data.frame(y = c(1, 2.5, 3, 7, 4.2), g = factor(c("a", "a", "a", "b", "a"))); f <- lm(y ~ g, d); i <- lm.influence(f); print(i$hat); print(i$sigma); print(summary(f)$sigma); print(i$coefficients)
