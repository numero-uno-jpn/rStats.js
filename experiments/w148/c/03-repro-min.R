# 1.48.0 C: minimal reproductions for the emmeans reports (D1548 and D1554), on emmeans 2.0.6. Public calls only.
suppressPackageStartupMessages({ library(ordinal); library(emmeans) })
cat("emmeans", as.character(packageVersion("emmeans")), "ordinal", as.character(packageVersion("ordinal")), "\n")
set.seed(1)
d <- data.frame(x = runif(80, 0, 10), B = factor(rep(c("b1", "b2"), 40)))
lat <- 0.4 * d$x + rlogis(80) * ifelse(d$B == "b2", 2, 1)
d$y <- cut(lat, c(-Inf, 1, 2.5, 4, Inf), labels = c("c1", "c2", "c3", "c4"), ordered_result = TRUE)
fit <- clm(y ~ x, scale = ~ B, data = d)
print(coef(fit))
h <- 1e-4
for (m in c("linear.predictor", "latent")) {
  cat("== mode", m, "\n")
  tr <- summary(emtrends(fit, ~ B, var = "x", mode = m))$x.trend
  e0 <- summary(emmeans(fit, ~ B, mode = m, at = list(x = 5)))$emmean
  e1 <- summary(emmeans(fit, ~ B, mode = m, at = list(x = 5 + h)))$emmean
  print(data.frame(B = c("b1", "b2"), trend = tr, quotient = (e1 - e0) / h))
}
cat("== mode mean.class\n")
x0 <- mean(d$x)
et <- emtrends(fit, ~ B, var = "x", mode = "mean.class")
print(et)
e0 <- summary(emmeans(fit, ~ B, mode = "mean.class", at = list(x = x0)))$mean.class
e1 <- summary(emmeans(fit, ~ B, mode = "mean.class", at = list(x = x0 + h)))$mean.class
print(data.frame(B = c("b1", "b2"), trend = summary(et)$x.trend, quotient = (e1 - e0) / h))
fit0 <- clm(y ~ x, data = d)
et0 <- emtrends(fit0, ~ 1, var = "x", mode = "mean.class")
print(et0)
e0 <- summary(emmeans(fit0, ~ 1, mode = "mean.class", at = list(x = x0)))$mean.class
e1 <- summary(emmeans(fit0, ~ 1, mode = "mean.class", at = list(x = x0 + h)))$mean.class
cat("without the scale model: quotient", (e1 - e0) / h, "\n")
cat("== D1554: a covariate that is constant (aliased), the grid at other values\n")
d2 <- data.frame(y = d$y, A = factor(rep(c("a1", "a2"), each = 40)), z = 1)
fit2 <- clm(y ~ A + z, data = d2)
print(coef(fit2))
r <- function(expr) tryCatch({ print(expr); invisible() }, error = function(e) cat("ERROR:", conditionMessage(e), "\n"))
r(emmeans(fit2, ~ A, at = list(z = 3)))
for (m in c("prob", "cum.prob", "exc.prob", "mean.class", "linear.predictor", "latent")) { cat("-- mode", m, "\n"); r(emmeans(fit2, ~ A, mode = m, at = list(z = 3))) }
cat("-- mode prob at z = 1 (the data's value)\n"); r(emmeans(fit2, ~ A, mode = "prob", at = list(z = 1)))
