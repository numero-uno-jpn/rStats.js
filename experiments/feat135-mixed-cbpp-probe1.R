# 1.35.0 mixed (experiments/feat135-mixed-log.md): the third bootstrap replicate of cbpp (seed 3) differs between lme4's
# bootMer (period4 -1.0896) and rStats.js (-1.1759). R's own response (simulate, the same stream as bootMer), refitted
# by refit() and fitted from scratch; the log-likelihoods tell which point is the maximum.
suppressPackageStartupMessages(library(lme4))
cb <- as.data.frame(cbpp); cb$herd <- as.character(cb$herd); cb$failures <- cb$size - cb$incidence
ctl <- glmerControl(optimizer="bobyqa", optCtrl=list(rhoend=1e-12, maxfun=1e5))
gm <- glmer(cbind(incidence, failures) ~ period + (1 | herd), data=cb, family=binomial(), control=ctl)
ys <- simulate(gm, nsim=10, seed=3)
y <- ys[[3]]
cat("successes by period:", tapply(y[, 1], cb$period, sum), "\n")
r1 <- refit(gm, y)
cat(sprintf("refit:   theta %.10f fixef %s logLik %.10f\n", getME(r1, "theta"), paste(sprintf("%.8f", fixef(r1)), collapse=" "), logLik(r1)))
d <- cb; d$incidence <- y[, 1]; d$failures <- y[, 2]
r2 <- glmer(cbind(incidence, failures) ~ period + (1 | herd), data=d, family=binomial(), control=ctl)
cat(sprintf("scratch: theta %.10f fixef %s logLik %.10f\n", getME(r2, "theta"), paste(sprintf("%.8f", fixef(r2)), collapse=" "), logLik(r2)))
r3 <- glmer(cbind(incidence, failures) ~ period + (1 | herd), data=d, family=binomial(), control=ctl,
            start=list(theta=0.40008438295366444, fixef=c(-1.348547359315387, -0.6669716376651768, -0.6549683060810865, -1.175872670074114)))
cat(sprintf("from rStats.js: theta %.10f fixef %s logLik %.10f\n", getME(r3, "theta"), paste(sprintf("%.8f", fixef(r3)), collapse=" "), logLik(r3)))
cat("y:", paste(y[, 1], collapse=","), "\n")
