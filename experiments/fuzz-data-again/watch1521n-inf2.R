cat("## 2601902345\n")
d <- data.frame(
  x1 = c(54.3, 54.7, 52, 49.7, 40.7, 56.4, 38.3, 65, 46.8, 56.2, 30, 61.3, 48.1, 39.3, 66.9, 42.4, 44.7, 50.7, 46.3, 58, 39.6, 43.4, 38.2, 46.4, 40, 55.7, 45.3, 40.1, 65.1, 71.5, 41.9, 36.2, 42.6, 41.9, 47.1, 39.4, 39, 54.8, 47.6, 44.6, 36.4, 41.2, 57, 44.4, 51.5, 31.2, 65.1, 60.7, 64, 41.4, 71.1, 51.8, 50.4, 49.7, 52.4, 53.9, 66.8, 44.7, 39.7, 38.2, 38.5, 37.7, 30.3),
  g = c("placebo", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug2", "drug3", "drug3", "drug3", "drug3", "drug3", "drug3", "drug3", "drug3", "drug3", "drug3", "drug3", "drug3", "drug3", "drug3", "drug3", "drug3", "drug3", "drug3"),
  y = c(-0.07, -1.63, -0.82, -2.86, 0.43, -1.3, -1.94, -2.53, -1.31, -3.4, 1.13, -1.16, 0.56, 0.21, -1.14, 1.02, 0.09, 0.82, 0.6, -1.38, 1.41, 2.32, 0.78, 0.57, 1.58, 0.44, -0.02, 1.72, -1.67, -2.3, 0.44, 0.35, 0.74, -0.07, -1.06, -0.09, 0.14, 0.23, -0.76, 0.98, 2.14, 3.02, -1.47, 0.23, -1.44, 3.39, -2.1, -1.67, 0.41, 0.64, -1.98, 0.49, 0.33, 0.93, -1.76, -0.4, -2.35, -0.4, 1.14, 1.08, 1.93, 0.37, 4.4))
fit <- lm(y ~ g, data = d)
cat("n", nobs(fit), "sigma", sigma(fit), "cook", signif(head(cooks.distance(fit), 25), 5), "| hat", signif(head(hatvalues(fit), 25), 5), "\n"); print(head(d, 30))
cat("## 2602321129\n")
d <- data.frame(
  x1 = c(3, 1, 2, 2, 2, 3, 3, 1),
  y = c(3, 1, 2, 2, 2, 3, 3, 1))
fit <- lm(y ~ x1, data = d)
cat("n", nobs(fit), "sigma", sigma(fit), "cook", signif(head(cooks.distance(fit), 25), 5), "| hat", signif(head(hatvalues(fit), 25), 5), "\n"); print(head(d, 30))
