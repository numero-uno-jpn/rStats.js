# 1.35.0 mixed (experiments/feat135-mixed-log.md): which endpoints of the nAGQ = 3 profile solve zeta = +-1.959964,
# R's confint ones or rStats.js's? Independent check by refits with the fixed effect held by an offset (public glmer
# only; glmer(devFunOnly = TRUE) is refused by scripts/r-experiment-check.mjs). The optimiser's tolerance is tightened.
suppressPackageStartupMessages(library(lme4))
set.seed(1351)
pois <- data.frame(g=rep(paste0("g", 1:8), each=6), x=round(rep(seq(-1, 1, length.out=6), 8), 3))
u <- rnorm(8, 0, 0.6)
pois$y <- rpois(48, exp(0.4 + 0.5 * pois$x + u[as.integer(factor(pois$g))]))
bern <- data.frame(g=rep(paste0("h", 1:15), each=5), x=round(rnorm(75), 3))
v <- rnorm(15, 0, 1.2)
bern$y <- rbinom(75, 1, plogis(-0.3 + 0.8 * bern$x + v[as.integer(factor(bern$g))]))
ctl <- glmerControl(optimizer="bobyqa", optCtrl=list(rhoend=1e-12, maxfun=1e5))
fit <- glmer(y ~ x + (1 | g), data=bern, family=binomial(), nAGQ=3L, control=ctl)
dmin <- -2 * as.numeric(logLik(fit))
cat(sprintf("tight fit: D %.12f theta %.10f beta %s\n", dmin, getME(fit, "theta"), paste(sprintf("%.10f", fixef(fit)), collapse=" ")))
zx <- function(b) { d <- bern; d$off <- b * d$x
  f <- glmer(y ~ 1 + (1 | g), data=d, offset=off, family=binomial(), nAGQ=3L, control=ctl)
  sign(b - fixef(fit)[2]) * sqrt(-2 * as.numeric(logLik(f)) - dmin) }
zi <- function(b) { d <- bern; d$off <- rep(b, nrow(d))
  f <- glmer(y ~ 0 + x + (1 | g), data=d, offset=off, family=binomial(), nAGQ=3L, control=ctl)
  sign(b - fixef(fit)[1]) * sqrt(-2 * as.numeric(logLik(f)) - dmin) }
for (p in list(list(f=zi, nm="(Intercept)", R=c(-3.7965144223719895, 0.37680294986830426), js=c(-3.7965301428353424, 0.37681230933701754)),
               list(f=zx, nm="x", R=c(0.945094215619171, 3.9461020455878275), js=c(0.9451109956728154, 3.946139521455735))))
  for (side in 1:2) cat(sprintf("%s side %d: zeta(R) %.9f  zeta(rStats.js) %.9f\n", p$nm, side, p$f(p$R[side]), p$f(p$js[side])))
