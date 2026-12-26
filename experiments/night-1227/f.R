suppressMessages({library(cmprsk); library(survival); library(coxme)})
time <- 1:8; st <- c(0,1,2,1,1,2,1,0); z <- c(3,1,4,1,5,9,2,6)
sh <- function(n, e) { r <- tryCatch(e, error = function(e) conditionMessage(e)); cat(n, ":", format(unlist(r), digits = 8), "\n") }
f <- function(x) { v <- crr(time, st, as.matrix(x)); list(v$coef, sqrt(diag(v$var)), v$converged) }
for (k in c(.7, .5, 1)) sh(paste("crr constant", k), f(rep(k, 8)))
for (k in c(.7, .5, .3)) sh(paste("crr early", k), f(c(.1, rep(k, 7))))
sh("crr early + z", f(cbind(c(.1, rep(.7, 7)), z))); sh("crr collinear", f(cbind(z, 2 * z)))
d <- data.frame(t = c(3,5,7,2,9,4,6,8,1,10,11,12), e = c(1,1,0,1,1,1,1,0,1,1,1,1), s = rep(1:3, each = 4), g = rep(c("a","b"), 6), z = c(3,1,4,1,5,9,2,6,5,3,5,8), k = .7)
d$z2 <- 2 * d$z
g <- function(m) { v <- coxme(m, d); list(fixef(v), sqrt(diag(as.matrix(vcov(v))))) }
sh("coxme collinear", g(Surv(t, e) ~ z + z2 + (1 | g))); sh("coxme constant", g(Surv(t, e) ~ k + (1 | g))); sh("coxme constant + z", g(Surv(t, e) ~ k + z + (1 | g)))
sh("coxme s silent", g(Surv(t, e) ~ s + strata(s) + (1 | g))); sh("coxme s silent + z", g(Surv(t, e) ~ s + z + strata(s) + (1 | g)))
