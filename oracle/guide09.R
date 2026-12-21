# oracle-platform: amd64
# The R results of the analysis guide's ninth chapter, "Optimisation and likelihood" (docs/guide/09-optimisation.md
# and docs/ja/guide/09-optimisation.md, 1.31.0), for test/fixtures/guide09.json: every number the chapter shows, which
# test/guide09.test.ts compares with rStats.js (the data are R's precip and Puromycin, and the examples of the help
# pages of constrOptim and stats4::mle).
library(jsonlite); suppressPackageStartupMessages(library(stats4))
out <- list(R = R.version.string, arch = R.version$arch)
m <- function(x) unname(as.vector(x))
# 1. a gamma distribution by maximum likelihood: nlm on the log scale, nlminb with bounds
pr <- as.vector(precip)
out$precip <- pr
nll <- function(p) -sum(dgamma(pr, shape = p[1], rate = p[2], log = TRUE))
nllLog <- function(q) nll(exp(q))
n1 <- nlm(nllLog, c(0, 0), hessian = TRUE)
out$nlm <- list(est = n1$estimate, min = n1$minimum, code = n1$code, hess = m(n1$hessian))
n2 <- nlminb(c(1, 1), nll, lower = c(1e-8, 1e-8))
out$nlminb <- list(par = n2$par, obj = n2$objective, conv = n2$convergence, msg = n2$message)
# 2. a quadratic programme with linear constraints (constrOptim's help)
fQP <- function(b) -sum(c(0, 5, 0) * b) + 0.5 * sum(b * b)
gQP <- function(b) -c(0, 5, 0) + b
Amat <- matrix(c(-4, -3, 0, 2, 1, 0, 0, -2, 1), 3, 3)
bvec <- c(-8, 2, 0)
co <- constrOptim(c(2, -1, -1), fQP, gQP, ui = t(Amat), ci = bvec)
out$constr <- list(par = co$par, value = co$value, outer = co$outer.iterations, barrier = co$barrier.value)
# 3. stats4::mle (its help's example)
x <- 0:10; y <- c(26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8)
LL <- function(ymax = 15, xhalf = 6) -sum(dpois(y, lambda = ymax / (1 + x / xhalf), log = TRUE))
fit <- mle(LL)
s <- summary(fit)
out$mle <- list(coef = m(coef(fit)), se = m(s@coef[, 2]), m2logL = s@m2logL, AIC = AIC(fit), logLik = as.numeric(logLik(fit)))
ci <- confint(fit)
out$mleCi <- m(ci)
# 4. self-starting models
pt <- Puromycin[Puromycin$state == "treated", ]
out$puro <- list(conc = pt$conc, rate = pt$rate)
gi <- getInitial(rate ~ SSmicmen(conc, Vm, K), data = pt)
out$getInitial <- as.list(gi)
fm <- nls(rate ~ SSmicmen(conc, Vm, K), data = pt)
out$nls <- list(coef = m(coef(fm)), se = m(summary(fm)$coefficients[, 2]), sigma = summary(fm)$sigma)
out$ssmicmen <- SSmicmen(c(0.02, 0.1, 1), 212.7, 0.0641)
# 5. polyroot: the AR(2) characteristic polynomial 1 - 1.5 z + 0.75 z^2
r <- polyroot(c(1, -1.5, 0.75))
out$polyroot <- list(re = Re(r), im = Im(r), mod = Mod(r))
writeLines(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/guide09.json")
