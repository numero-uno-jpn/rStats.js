# 1.35.0 mixed (experiments/feat135-mixed-log.md): the same Gamma case in R: R's own simulations (seed 9, as bootMer's)
# and a fit to each; how far is R's first simulated response from rStats.js's (probe1)?
suppressPackageStartupMessages(library(lme4))
set.seed(1351)
pois <- data.frame(g=rep(paste0("g", 1:8), each=6), x=round(rep(seq(-1, 1, length.out=6), 8), 3))
u <- rnorm(8, 0, 0.6)
pois$y <- rpois(48, exp(0.4 + 0.5 * pois$x + u[as.integer(factor(pois$g))]))
bern <- data.frame(g=rep(paste0("h", 1:15), each=5), x=round(rnorm(75), 3))
v <- rnorm(15, 0, 1.2)
bern$y <- rbinom(75, 1, plogis(-0.3 + 0.8 * bern$x + v[as.integer(factor(bern$g))]))
gam <- data.frame(g=rep(paste0("k", 1:6), each=5), x=round(rnorm(30), 3))
w <- rnorm(6, 0, 0.3)
gam$y <- round(rgamma(30, shape=4, rate=4 / exp(1 + 0.3 * gam$x + w[as.integer(factor(gam$g))])), 3)
fit <- glmer(y ~ x + (1 | g), data=gam, family=Gamma())
ys <- simulate(fit, nsim=5, seed=9)
js1 <- c(1.2116769432878083,1.0422278105774265,4.158464945924174,3.993054179564698,1.087336247626499,5.313389457615775,0.9699058189513444,2.776218173181822,1.4169097392887615,3.3416665156530185,1.9509626982933925,9.49531657022463,2.015010708986473,4.340221112942463,3.2525743353360648,2.1878678784679617,1.2982359806452026,4.348368775675757,3.5498610627346965,1.8763358363384657,0.9087709322775824,2.7623012858227614,3.988983169094826,3.9457063477206398,2.7229620918749124,1.3195370316246202,3.1784921145441145,2.781003317672619,1.4689726783262747,3.0981355377964954)
cat("max rel diff of sim_1 (R vs rStats.js):", max(abs(ys[[1]] / js1 - 1)), "\n")
for (j in 1:5) {
  d <- gam; d$y <- ys[[j]]
  r <- tryCatch({ f <- glmer(y ~ x + (1 | g), data=d, family=Gamma()); sprintf("ok theta %.6g", getME(f, "theta")) }, error=function(e) conditionMessage(e))
  cat("sim", j, ":", r, "\n")
}
