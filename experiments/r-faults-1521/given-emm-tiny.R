# given#2400003459: emmeans with a covariate near 4e-8, a group (A) of one row
d <- data.frame(
  x1 = c(3.68e-8, 3.68e-8, 3.74e-8, 3.72e-8, 3.76e-8, 3.73e-8, 3.7e-8, 3.61e-8, 3.59e-8, 3.74e-8, 3.72e-8, 3.7e-8, 3.75e-8, 3.72e-8, 3.71e-8, 3.65e-8, 3.72e-8, 3.74e-8, 3.67e-8, 3.62e-8, 3.68e-8, 3.77e-8, 3.71e-8, 3.62e-8),
  x2 = c(2.5, 1.9000000000000001, 2.4000000000000004, 2.4000000000000004, 2.3000000000000003, 2.5, 1.7000000000000002, 1.5, 1.2000000000000002, 2.7, 2.3000000000000003, 1.6, 2.3000000000000003, 2.1, 2.1, 2.2, 2.4000000000000004, 2.6, 1.8, 1.3, 2.1, 2.2, 1.9000000000000001, 1.9000000000000001),
  g = c("C", "C", "A", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B"),
  h = c("B", "A", "B", "B", "A", "A", "A", "A", "B", "B", "A", "B", "B", "A", "B", "B", "A", "A", "B", "A", "A", "B", "A", "A"),
  id = c("s10", "s10", "s10", "s10", "s11", "s11", "s11", "s11", "s12", "s12", "s12", "s12", "s13", "s13", "s13", "s13", "s14", "s14", "s14", "s14", "s15", "s15", "s15", "s15"),
  o = c(-1.23, -0.22, -0.27, -0.05, -0.02, 0.35, -0.18, 0.71, 0.4, -0.16, -0.56, -0.31, 0.44, 0.39, 0, 0.1, -0.6, -0.71, -0.19, -0.39, -0.08, -0.82, -0.1, -0.37),
  w = c(2, 3, 3, 3, 2, 1, 3, 3, 1, 2, 1, 2, 3, 2, 3, 2, 3, 3, 1, 1, 2, 3, 1, 3),
  y = c(0.41, 0.67, 0.56, 0.38, 0.81, 0.55, 0.68, 0.72, 0.9, 1, 1.04, 1.22, 0.73, 0.79, 0.66, 0.82, 0.52, 0.79, 0.8, 0.68, 0.59, 0.89, 0.87, 0.75))
suppressMessages(library(emmeans))
T <- function(n, e) { cat("\n###", n, "\n"); tryCatch(print(e, digits = 9), error = function(e) cat("ERROR", conditionMessage(e), "\n")) }
k <- sd(d$x1); d$z <- d$x1 / k
a <- lm(y ~ x1 * g + h, d); b <- lm(y ~ z * g + h, d)
T("the two fits: deviance", c(deviance(a), deviance(b)))
T("emmeans at x1 = 3.68e-8", as.data.frame(suppressMessages(emmeans(a, "g", at = list(x1 = 3.68e-8), weights = "proportional")))[, 1:3])
T("emmeans at z = 3.68e-8 / sd(x1)", as.data.frame(suppressMessages(emmeans(b, "g", at = list(z = 3.68e-8 / k), weights = "proportional")))[, 1:3])
p <- mean(d$h == "B"); e <- lm(y ~ I(x1 / k - 3.68e-8 / k) * relevel(factor(g), "B") + I((h == "B") - p), d)
T("the mean of B as an intercept", coef(summary(e))[1, 1:2])
