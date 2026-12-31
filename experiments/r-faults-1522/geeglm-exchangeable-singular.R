# geeglm where the moment estimate of the exchangeable correlation goes to -1/(m - 1) (R 4.6.2, geepack)
print(packageVersion("geepack"))
d <- data.frame(
  x1 = c(0.93, -1.01, -0.86, 0.04, 0.02, 1.05, 0.23, -0.8, 2.06, -0.91, -1.24, 0.99, 0.05, -0.61, -1.7, 0.43, -0.93, 0.58, 0.68, -1.29, -0.07, 0.09, 0.5, -0.47, -0.04, 0.84, 0.09, 1.98, 0.87, 0.3),
  x2 = c(0.94, 0.9, 0.66, 0.96, 0.37, 0.82, 0.81, 0.76, 0.25, 0.63, 0.53, 0.85, 1.08, 0.68, 0.72, 0.49, 1.15, 0.88, 0.86, 0.74, 0.8, 0.73, 0.86, 0.57, 0.5, 0.64, 0.91, 0.95, 0.94, 0.79),
  g = c("mid", "mid", "mid", "mid", "mid", "mid", "mid", "control", "control", "control", "control", "control", "control", "control", "control", "control", "low", "low", "low", "low", "low", "low", "high", "high", "high", "high", "high", "high", "high", "high"),
  id = c(1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6),
  y = c(8.6, 10.4, 10, 8.6, 5.4, 6.4, 6, 5.2, 5.6, 6.3, 6.2, 5.4, 7.2, 6.2, 6.3, 2.1, 8.2, 6.5, 10.2, 6.8, 9.7, 5, 6.2, 7.7, 5.9, 5.4, 11.5, 8.4, 8.3, 6.3))
f <- geepack::geeglm(y ~ x1 + x2 + g, data = d, id = id, corstr = "exchangeable")
print(summary(f)$coefficients); print(f$geese$alpha); print(f$geese$error)
f <- geepack::geeglm(y ~ x1 + x2 + g, data = d, id = id, corstr = "exchangeable", control = geepack::geese.control(epsilon = 1e-10, maxit = 200))
print(summary(f)$coefficients); print(f$geese$alpha); print(f$geese$error)
cat("the smallest eigenvalue of the working correlation of 5 rows:", 1 + 4 * f$geese$alpha, "\n")
