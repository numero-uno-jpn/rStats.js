# joint_tests where h repeats g (each level of h is one of g), with the interaction of g and a covariate z
set.seed(1); n <- 48
g <- factor(rep(c("no", "yes"), each = 24)); h <- factor(rep(c("drug", "placebo"), each = 24)); k <- factor(rep(c("a", "b", "c", "d"), each = 12))
z01 <- rep(c(0, 1), 24); zc <- round(rnorm(n), 2); y <- round(5 + z01 * (g == "yes") + zc * 0.5 + rnorm(n), 2)
cat("y", y, "\nzc", zc, "\n")
d <- data.frame(y, g, h, k, z01, zc)
for (f in c("y ~ z01 * g + h", "y ~ zc * g + h", "y ~ zc * g", "y ~ zc + g + h", "y ~ zc * h + k", "y ~ zc * k + h", "y ~ zc * g + k")) {
  cat("==", f, "\n"); print(as.data.frame(suppressMessages(emmeans::joint_tests(lm(as.formula(f), data = d)))), digits = 6)
}
