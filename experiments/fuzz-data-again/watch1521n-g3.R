cat("## 2600003825\n")
d <- data.frame(
  x1 = c(100009.1, 100009.3, 100010.7, 100011, 100008, 100008.9, 100009.1, 100006.6, 100007.2, 100007.1, 100006.9, 100007.1, 100007.6, 100009.1, 100004.5, 100008.1, 100006, 100007.7, 100008, 100007.5, 100010, 100007.7, 100008.5, 100007, 100004, 100007.1, 100010.1, 100011.8, 100010.7, 100008.2, 100008.1, 100003),
  x2 = c(100009.4, 100010.2, 100010, 100007.1, 100008.3, 100008.8, 100009.1, 100008.8, 100007.4, 100009.4, 100007.3, 100006.6, 100007.2, 100007.2, 100005.4, 100007.4, 100006.6, 100008.5, 100006.8, 100007.2, 100008.5, 100008.9, 100009.2, 100005.8, 100005, 100007.8, 100010.7, 100010.6, 100010.9, 100007.9, 100007.6, 100003.6),
  g = c("low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control"),
  x3 = c(0.29999999998835847, 0.8999999999941792, -0.6999999999970896, -3.8999999999941792, 0.3000000000029104, -0.09999999999126885, 0, 2.1999999999970896, 0.19999999999708962, 2.2999999999883585, 0.40000000000873115, -0.5, -0.40000000000873115, -1.9000000000087311, 0.8999999999941792, -0.7000000000116415, 0.6000000000058208, 0.8000000000029104, -1.1999999999970896, -0.3000000000029104, -1.5, 1.1999999999970896, 0.6999999999970896, -1.1999999999970896, 1, 0.6999999999970896, 0.5999999999912689, -1.1999999999970896, 0.19999999999708962, -0.3000000000029104, -0.5, 0.6000000000058208),
  y = c(7, 11, 8, 11, 6, 12, 13, 5, 12, 7, 9, 15, 5, 15, 3, 7, 4, 9, 17, 13, 23, 14, 20, 17, 9, 13, 24, 34, 28, 14, 10, 8))
nd <- data.frame(
  x1 = c(100009, 100007, 100008),
  x2 = c(100010, 100008, 100009),
  g = c("control", "control", "low"),
  x3 = c(0.1, -1.1, 0.65))
fit <- glm(y ~ x1 + x2 + x3 + g, data = d, family = poisson(link = "log"))
cat("conv", fit$converged, "iter", fit$iter, "dev", format(fit$deviance, digits = 15), "df", fit$df.residual, "rank", fit$rank, "design rank", qr(model.matrix(fit))$rank, "sv", signif(svd(scale(model.matrix(fit)[, -1]))$d, 4), "\n"); print(coef(fit), digits = 12); print(anova(fit)); for (e in c(1e-8, 1e-12, 1e-14)) { f <- update(fit, control = glm.control(epsilon = e, maxit = 500)); cat("eps", e, "iter", f$iter, "dev", format(f$deviance, digits = 16), "rank", f$rank, "\n"); print(coef(summary(f))) }
print(d)
cat("## 2600205239\n")
d <- data.frame(
  x1 = c(0.81, 1.06, 0.82, 0.68, 10000.91, 0.97, 0.71, 0.78, 1.02),
  x2 = c(2, 2, 1, 2, 2, 2, 2, 2, 3),
  g = c("yes", "unknown", "no", "yes", "no", "unknown", "yes", "yes", "no"),
  y = c(0, 1, 0, 0, 1, 0, 1, 1, 0))
nd <- data.frame(
  x1 = c(0.885, 5000.85, 5000.97),
  x2 = c(2, 2.5, 2),
  g = c("no", "yes", "yes"))
fit <- glm(y ~ x1 + x2 + g, data = d, family = poisson(link = "log"))
cat("conv", fit$converged, "iter", fit$iter, "dev", format(fit$deviance, digits = 15), "df", fit$df.residual, "rank", fit$rank, "design rank", qr(model.matrix(fit))$rank, "sv", signif(svd(scale(model.matrix(fit)[, -1]))$d, 4), "\n"); print(coef(fit), digits = 12); print(anova(fit)); for (e in c(1e-8, 1e-12, 1e-14)) { f <- update(fit, control = glm.control(epsilon = e, maxit = 500)); cat("eps", e, "iter", f$iter, "dev", format(f$deviance, digits = 16), "rank", f$rank, "\n"); print(coef(summary(f))) }
print(d)
cat("## 2600474069\n")
d <- data.frame(
  x1 = c(46.6, 33.8, 55.9, 32, 31, 35, 56, 59.6, 52.6, 58.2, 48.8, 34.1, 54.1, 43.8, 54, 50.5, 40.3, 66.6, 45.6, 43.1, 56.6, 50.9, 69.2, 46.1, 40.1, 53.5, 52.3, 51.1, 45.9, 31, 46.3, 63, 48.2, 47.9, 51.2, 59.2),
  x2 = c(144, 116, 131, 97, 99, 115, 120, 125, 132, 101, 134, 138, 147, 122, 102, 104, 128, 128, 121, 101, 127, 101, 90, 109, 127, 105, 132, 118, 119, 123, 119, 107, 123, 123, 136, 119),
  y = c(4, 5, 1, 3, 2, 4, 0, 1, 3, 0, 2, 6, 5, 0, 1, 2, 0, 2, 2, 1, 1, 2, 3, 1, 2, 2, 2, 2, 4, 9, 2, 1, 1, 4, 6, 0),
  w = c(0.0646, 31.1, 0.696, 0.399, 10.9, 0.00563, 0.465, 2.41, 1.31, 17.5, 1.14, 15.2, 18.9, 1.59, 8.51, 1030, 4.31, 0.141, 0.4, 2.2, 0.621, 1.18, 1.11, 0.561, 13.7, 1.77, 6.13, 0.255, 0.556, 0.0474, 0.215, 2.53, 0.104, 4.68, 0.0839, 0.0541))
nd <- data.frame(
  x1 = c(49.85, 48.55, 64.2),
  x2 = c(108.5, 125, 130))
fit <- glm(y ~ poly(x1, 2) + x2, data = d, family = poisson(link = "sqrt"), weights = w)
cat("conv", fit$converged, "iter", fit$iter, "dev", format(fit$deviance, digits = 15), "df", fit$df.residual, "rank", fit$rank, "design rank", qr(model.matrix(fit))$rank, "sv", signif(svd(scale(model.matrix(fit)[, -1]))$d, 4), "\n"); print(coef(fit), digits = 12); print(anova(fit)); for (e in c(1e-8, 1e-12, 1e-14)) { f <- update(fit, control = glm.control(epsilon = e, maxit = 500)); cat("eps", e, "iter", f$iter, "dev", format(f$deviance, digits = 16), "rank", f$rank, "\n"); print(coef(summary(f))) }
