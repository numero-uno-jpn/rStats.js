# claude-code-work #47: the test anova() chooses by itself for a glm of a negative binomial family with a fixed theta
d <- data.frame(y = c(2, 5, 1, 7, 3, 9, 4, 12, 0, 6, 8, 15), x = 1:12, g = rep(c("a", "b"), 6))
fams <- list(nb = MASS::negative.binomial(1.5), quasi = quasi(link = "log", variance = "mu"), poisson = poisson(),
  quasipoisson = quasipoisson(), gaussian = gaussian(), Gamma = Gamma("log"), ig = inverse.gaussian("log"))
for (n in names(fams)) {
  dd <- if (n %in% c("Gamma", "ig")) transform(d, y = y + 1) else d
  fit <- glm(y ~ g + x, data = dd, family = fams[[n]])
  cat(n, ":", names(anova(fit)), "\n")
  cat("   two fits:", names(anova(update(fit, . ~ 1), fit)), "\n")
}
