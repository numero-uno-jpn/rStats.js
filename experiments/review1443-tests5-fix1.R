# 1.44.3 tests5 fixes (X1-X8): R's public outputs for the cases fixed
suppressMessages({library(pwr); library(epiR); library(clinfun); library(WebPower)})
tr <- function(label, expr) { r <- tryCatch(withCallingHandlers(expr, warning=function(w){cat(label, "WARN", conditionMessage(w), "\n"); invokeRestart("muffleWarning")}), error=function(e) paste("ERR", conditionMessage(e))); cat(label, ":", if (is.list(r)) paste(names(r)[sapply(r, function(v) is.numeric(v) && length(v) == 1)], signif(unlist(r[sapply(r, function(v) is.numeric(v) && length(v) == 1)]), 10), collapse=" ") else r, "\n") }
# X1
tr("X1 anova n? f0", pwr.anova.test(k=3, f=0, power=0.05))
tr("X1 anova k? f0", pwr.anova.test(n=10, f=0, power=0.05))
tr("X1 f2 v? f2 0", pwr.f2.test(u=3, f2=0, power=0.05))
tr("X1 f2 u? f2 0", pwr.f2.test(v=50, f2=0, power=0.05))
tr("X1 f2 u? f2 0 v 20", pwr.f2.test(v=20, f2=0, power=0.05))
tr("X1 f2 u? f2 0 power .06", pwr.f2.test(v=50, f2=0, power=0.06))
# X2
tr("X2 rmanova n? .04", wp.rmanova(ng=2, nm=3, f=0.3, power=0.04))
tr("X2 rmanova n? .05", wp.rmanova(ng=2, nm=3, f=0.3, power=0.05))
tr("X2 rmanova n? .0501", wp.rmanova(ng=2, nm=3, f=0.3, power=0.0501))
# X3
tr("X3 ninfb n=200", epi.ssninfb(treat=0.3, control=0.5, delta=0.1, n=200, r=1, power=NA, nfractional=FALSE, alpha=0.05))
tr("X3 ninfc n=100", epi.ssninfc(treat=3, control=5, sigma=2, delta=1, n=100, r=1, power=NA, nfractional=FALSE, alpha=0.05))
tr("X3 ninfb n=NA", epi.ssninfb(treat=0.3, control=0.5, delta=0.1, n=NA, r=1, power=0.8, nfractional=FALSE, alpha=0.05))
# X4
tr("X4 t sig?", power.t.test(n=20, delta=1, power=0.99999, sig.level=NULL))
tr("X4 prop sig? high", power.prop.test(n=20, p1=0.5, p2=0.75, power=0.999, sig.level=NULL))
tr("X4 anova sig? high", power.anova.test(groups=3, n=5, between.var=1, within.var=3, power=0.999, sig.level=NULL))
# X7
tr("X7 gs power .01", gsdesign.normal(c(0.5, 1), 1, power=0.01))
tr("X7 gs power .025", gsdesign.normal(c(0.5, 1), 1, power=0.025))
tr("X7 gs power .02 one", gsdesign.normal(c(0.5, 1), 1, power=0.02, alternative="one.sided"))
tr("X7 gs power .03", gsdesign.normal(c(0.5, 1), 1, power=0.03))
# X8
tr("X8 ninfb sided 7", epi.ssninfb(treat=0.5, control=0.5, delta=0.1, n=NA, r=1, power=0.8, nfractional=FALSE, alpha=0.05, sided.test=7))
tr("X8 equb sided 7", epi.ssequb(treat=0.5, control=0.5, delta=0.1, n=NA, r=1, power=0.8, type="equivalence", nfractional=FALSE, alpha=0.05, sided.test=7))
tr("X8 supb sided 7", epi.sssupb(treat=0.5, control=0.3, delta=0.05, n=NA, r=1, power=0.8, nfractional=FALSE, alpha=0.05, sided.test=7))
tr("X8 supb nfrac", epi.sssupb(treat=0.5, control=0.3, delta=0.05, n=NA, r=1, power=0.8, nfractional=TRUE, alpha=0.05))
