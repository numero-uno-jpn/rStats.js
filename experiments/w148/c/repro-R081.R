library(ordinal)
library(emmeans)
set.seed(1)
d <- data.frame(x = runif(80, 0, 10), B = factor(rep(c("b1", "b2"), 40)))
lat <- 0.4 * d$x + rlogis(80) * ifelse(d$B == "b2", 2, 1)
d$y <- cut(lat, c(-Inf, 1, 2.5, 4, Inf), labels = c("c1", "c2", "c3", "c4"), ordered_result = TRUE)
fit <- clm(y ~ x, scale = ~ B, data = d)
coef(fit)
h <- 1e-4
x0 <- mean(d$x)
emtrends(fit, ~ B, var = "x", mode = "mean.class")
m0 <- summary(emmeans(fit, ~ B, mode = "mean.class", at = list(x = x0)))
m1 <- summary(emmeans(fit, ~ B, mode = "mean.class", at = list(x = x0 + h)))
(m1$mean.class - m0$mean.class) / h
fit0 <- clm(y ~ x, data = d)
emtrends(fit0, ~ 1, var = "x", mode = "mean.class")
n0 <- summary(emmeans(fit0, ~ 1, mode = "mean.class", at = list(x = x0)))
n1 <- summary(emmeans(fit0, ~ 1, mode = "mean.class", at = list(x = x0 + h)))
(n1$mean.class - n0$mean.class) / h
