# wp.correlation, power.exact2x2 (powerPaired2x2), epiR sample sizes, pROC's kappa: outputs of public calls
suppressPackageStartupMessages({library(WebPower); library(exact2x2); library(epiR); library(pROC)})
show <- function(label, e) { v <- tryCatch(e, error = function(err) conditionMessage(err), warning = function(w) paste("warning", conditionMessage(w))); cat(label, ":", format(unlist(v), digits = 7), "\n") }
show("wp r=-0.5 rho0=0.3", wp.correlation(n = 100, r = -0.5, rho0 = 0.3)[c("r", "power")])
show("wp r=0.5 rho0=0.3", wp.correlation(n = 100, r = 0.5, rho0 = 0.3)[c("r", "power")])
show("wp solve n r=-0.2", wp.correlation(r = -0.2, rho0 = 0.3, power = 0.8)[c("n")])
show("wp solve r", wp.correlation(n = 100, rho0 = 0.3, power = 0.8)[c("r")])
show("wp solve r rho0=-0.3", wp.correlation(n = 100, rho0 = -0.3, power = 0.8)[c("r")])
show("paired null5", powerPaired2x2(0.4, 0.2, 100, nullOddsRatio = 5)$power)
show("paired null5 one", powerPaired2x2(0.4, 0.2, 100, nullOddsRatio = 5, alternative = "one.sided")$power)
show("paired null5 strict", powerPaired2x2(0.4, 0.2, 100, nullOddsRatio = 5, strict = TRUE)$power)
show("paired null.2", powerPaired2x2(0.4, 0.2, 100, nullOddsRatio = 0.2)$power)
for (s in c(1, 2)) {
  show(paste("supb .5 .6 solve sides", s), epi.sssupb(treat = 0.5, control = 0.6, delta = 0, n = NA, power = 0.8, sided.test = s)[c("n.total", "power")])
  show(paste("supb .3 .7 n sides", s), epi.sssupb(treat = 0.3, control = 0.7, delta = 0.05, n = 200, power = NA, sided.test = s)[c("n.total", "power")])
  show(paste("supb .65 .6 n sides", s), epi.sssupb(treat = 0.65, control = 0.6, delta = 0.05, n = 200, power = NA, sided.test = s)[c("n.total", "power")])
}
show("supc 3 7 n", epi.sssupc(treat = 3, control = 7, sigma = 2, delta = 0.5, n = 200, power = NA)[c("n.total", "power")])
show("equb .3 .6 solve", epi.ssequb(treat = 0.3, control = 0.6, delta = 0.1, n = NA, power = 0.8)[c("n.total", "power")])
show("equb .3 .6 n", epi.ssequb(treat = 0.3, control = 0.6, delta = 0.1, n = 556, power = NA)[c("n.total", "power")])
r1 <- roc(c(0,0,0,0,0,0,1,1,1,1,1,1), c(1,2,3,4,6,5,3.5,5,7,8,9,10), quiet = TRUE)
r2 <- roc(c(0,0,0,0,0,0,1,1,1,1,1,1), c(3,2,4,1,5,8,4.5,6,9,7,10,2.5), quiet = TRUE)
for (k in c(1, 4)) show(paste("pROC kappa", k), power.roc.test(r1, r2, power = 0.9, kappa = k)[c("ncases", "ncontrols")])
