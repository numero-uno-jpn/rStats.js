# 1.35.1 P3h: the scale geepack holds with scale.fix = TRUE (scale.value has no effect in probe2): compared with the
# Pearson moments of the starting glm; public calls only
suppressPackageStartupMessages(library(geepack))
set.seed(2)
d <- data.frame(id = rep(1:6, each = 4), x1 = round(rnorm(24), 3), x2 = round(runif(24), 3))
d$y <- round(1 + d$x1 + rnorm(24), 3)
d$cnt <- rpois(24, 3)
g0 <- glm(y ~ x1 + x2, data = d)
r0 <- residuals(g0, type = "pearson")
cat("glm moments: N", sum(r0^2) / 24, "N-p", sum(r0^2) / 21, "\n")
for (cs in c("independence", "exchangeable", "ar1")) for (v in c(1, 2)) {
  g <- geese(y ~ x1 + x2, id = id, data = d, scale.fix = TRUE, scale.value = v, corstr = cs)
  cat(cs, "value", v, ": gamma", format(g$gamma, digits = 15), "alpha", format(g$alpha, digits = 10), "beta", format(g$beta, digits = 10), "\n")
}
g <- geese(y ~ x1 + x2, id = id, data = d, scale.fix = TRUE, corstr = "exchangeable")
cat("exch fix no value: gamma", format(g$gamma, digits = 15), "alpha", format(g$alpha, digits = 10), "\n")
fx <- geeglm(y ~ x1 + x2, id = id, data = d, scale.fix = TRUE, corstr = "exchangeable")
r <- residuals(fx, type = "pearson")
cat("geeglm fixed exch: disp", format(summary(fx)$dispersion$Estimate, digits = 15), "own moment N", sum(r^2) / 24, "\n")
# what alpha the exchangeable moment gives at phi = 1 and at the glm moment
rr <- split(residuals(fx, type = "pearson"), d$id)
s <- sum(sapply(rr, function(e) { m <- outer(e, e); sum(m[upper.tri(m)]) }))
cat("alpha at phi 1:", s / 36, "at fixed disp:", s / (36 * summary(fx)$dispersion$Estimate), "reported", summary(fx)$corr$Estimate, "\n")
p0 <- glm(cnt ~ x1, data = d, family = poisson)
cat("poisson glm moment N", sum(residuals(p0, type = "pearson")^2) / 24, "\n")
fp <- geeglm(cnt ~ x1, id = id, data = d, family = poisson, scale.fix = TRUE, corstr = "exchangeable")
cat("poisson fixed: disp", format(summary(fp)$dispersion$Estimate, digits = 15), "alpha", summary(fp)$corr$Estimate, "\n")
