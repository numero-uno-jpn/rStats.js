# 1.35.0 mixed (experiments/feat135-mixed-log.md): probe2 again for the cbpp Laplace (nAGQ = 1) endpoints after the
# glmer profile switched to the analytic gradient: period2's upper endpoint before (-0.40777952916236127) and after
# (-0.4077801740198871), and the intercept's upper (-0.9477872896726413 before, -0.9477878237568074 after).
suppressPackageStartupMessages(library(lme4))
cb <- as.data.frame(cbpp); cb$failures <- cb$size - cb$incidence
cb$p2 <- as.numeric(cb$period == "2"); cb$p3 <- as.numeric(cb$period == "3"); cb$p4 <- as.numeric(cb$period == "4")
ctl <- glmerControl(optimizer="bobyqa", optCtrl=list(rhoend=1e-12, maxfun=1e5))
fit <- glmer(cbind(incidence, failures) ~ p2 + p3 + p4 + (1 | herd), data=cb, family=binomial(), control=ctl)
dmin <- -2 * as.numeric(logLik(fit))
z2 <- function(b) { d <- cb; d$off <- b * d$p2
  f <- glmer(cbind(incidence, failures) ~ p3 + p4 + (1 | herd), data=d, offset=off, family=binomial(), control=ctl)
  sign(b - fixef(fit)[2]) * sqrt(-2 * as.numeric(logLik(f)) - dmin) }
z1 <- function(b) { d <- cb; d$off <- rep(b, nrow(d))
  f <- glmer(cbind(incidence, failures) ~ 0 + p2 + p3 + p4 + (1 | herd), data=d, offset=off, family=binomial(), control=ctl)
  sign(b - fixef(fit)[1]) * sqrt(-2 * as.numeric(logLik(f)) - dmin) }
cat(sprintf("period2 upper: zeta(before) %.9f zeta(after) %.9f (target 1.959963985)\n", z2(-0.40777952916236127), z2(-0.4077801740198871)))
cat(sprintf("(Intercept) upper: zeta(before) %.9f zeta(after) %.9f\n", z1(-0.9477872896726413), z1(-0.9477878237568074)))
