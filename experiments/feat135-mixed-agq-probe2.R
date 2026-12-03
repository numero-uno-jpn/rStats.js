# 1.35.0 mixed (experiments/feat135-mixed-log.md): the same check as probe1 for cbpp (nAGQ = 1 and 25), the endpoints
# with the largest differences: period2's upper endpoint (offset refits holding period2; tight bobyqa).
suppressPackageStartupMessages(library(lme4))
cb <- as.data.frame(cbpp); cb$failures <- cb$size - cb$incidence
cb$p2 <- as.numeric(cb$period == "2"); cb$p3 <- as.numeric(cb$period == "3"); cb$p4 <- as.numeric(cb$period == "4")
ctl <- glmerControl(optimizer="bobyqa", optCtrl=list(rhoend=1e-12, maxfun=1e5))
for (k in list(list(n=1L, R=-0.40770958696200466, js=-0.40777952916236127), list(n=25L, R=-0.40661082080007730, js=-0.40661072049720154),
               list(n=5L, R=-0.4066534966789651, js=-0.4066534565134946))) {
  fit <- glmer(cbind(incidence, failures) ~ p2 + p3 + p4 + (1 | herd), data=cb, family=binomial(), nAGQ=k$n, control=ctl)
  dmin <- -2 * as.numeric(logLik(fit))
  z <- function(b) { d <- cb; d$off <- b * d$p2
    f <- glmer(cbind(incidence, failures) ~ p3 + p4 + (1 | herd), data=d, offset=off, family=binomial(), nAGQ=k$n, control=ctl)
    sign(b - fixef(fit)[2]) * sqrt(-2 * as.numeric(logLik(f)) - dmin) }
  cat(sprintf("nAGQ %d period2 upper: zeta(R) %.9f  zeta(rStats.js) %.9f (target 1.959963985)\n", k$n, z(k$R), z(k$js)))
}
