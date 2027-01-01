# lmerTest's ls_means and emmeans on one fit (after#12000001023): the standard errors, for default and given optimizers
suppressPackageStartupMessages({library(lmerTest); library(emmeans)}); options(digits = 10, width = 150)
d <- data.frame(x1 = c(2, 2, 2, 2, 2, 1, 2, 1, 2, 2, 2), g = factor(c("unknown", "yes", "no", "no", "yes", "no", "yes", "yes", "unknown", "unknown", "yes")),
  h = factor(c("low", "control", "control", "low", "control", "low", "control", "low", "control", "low", "low")),
  id = c("s10", "s10", "s10", "s11", "s11", "s12", "s13", "s14", "s14", "s15", "s15"), y = c(36.8, 35.6, 36.4, 37.3, 36.4, 36.4, 35.9, 37, 36.4, 36.4, 36.2))
for (ctl in list(lme4::lmerControl(), lme4::lmerControl(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-10, maxfun = 1e5)))) {
  f <- suppressMessages(lmerTest::lmer(y ~ x1 + g + h + (1 | id), data = d, control = ctl))
  cat("theta", lme4::getME(f, "theta"), "sigma", sigma(f), "\n"); print(as.data.frame(ls_means(f))[, c("Estimate", "Std. Error", "df")])
}
print(as.data.frame(emmeans(f, "g", lmer.df = "satterthwaite"))); print(as.data.frame(emmeans(f, "h", lmer.df = "satterthwaite")))
m <- cbind(1, mean(d$x1), 0, 0, 0.5); cat("se of g no by hand", sqrt(drop(m %*% as.matrix(vcov(f)) %*% t(m))), "\n")
