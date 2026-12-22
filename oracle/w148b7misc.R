# oracle-platform: amd64
# 1.48.0 B7: weightit cbps with cauchit and cloglog, svyglm with the negative binomial and quasi families,
# rlm method MM with an init (ignored), regtest retFit. Only documented public calls.
suppressMessages(library(WeightIt))
suppressMessages(library(survey))
suppressMessages(library(MASS))
library(jsonlite)
out <- list()
# weightit
set.seed(5)
n <- 80
x1 <- round(rnorm(n), 3); x2 <- round(runif(n), 3)
a <- rbinom(n, 1, plogis(-0.3 + 0.8 * x1 - 0.5 * x2))
d <- data.frame(a, x1, x2)
wi <- list(data = d)
for (lk in c("cauchit", "cloglog")) for (est in c("ATE", "ATT", "ATC")) {
  r <- weightit(a ~ x1 + x2, data = d, method = "cbps", link = lk, estimand = est)
  wi[[paste(lk, est)]] <- list(weights = unname(r$weights), ps = unname(r$ps))
}
out$weightit <- wi
# svyglm
set.seed(9)
m <- 60
sx <- round(rnorm(m), 3)
sw <- round(runif(m, 0.5, 3), 3)
sy <- rnbinom(m, mu = exp(1 + 0.4 * sx), size = 3)
sd2 <- data.frame(y = sy, x = sx, w = sw, y2 = sy + 1) # y2: positive, for the variance mu^2 (zeros make that deviance infinite)
des <- svydesign(ids = ~1, weights = ~w, data = sd2)
sv <- list(data = sd2)
grab <- function(f) {
  s <- summary(f)
  list(coef = unname(coef(f)), se = unname(s$coefficients[, 2]), vcov = unname(vcov(f)), dispersion = as.numeric(s$dispersion), df = f$df.residual,
       deviance = f$deviance, nullDeviance = f$null.deviance)
}
sv$nb <- grab(svyglm(y ~ x, des, family = negative.binomial(3)))
sv$quasiMu <- grab(svyglm(y ~ x, des, family = quasi(link = "log", variance = "mu")))
sv$quasiMu2 <- grab(svyglm(y2 ~ x, des, family = quasi(link = "log", variance = "mu^2")))
sv$quasiConst <- grab(svyglm(y ~ x, des, family = quasi(link = "identity", variance = "constant")))
out$svyglm <- sv
# rlm MM with init
set.seed(4)
nn <- 40
rx <- round(rnorm(nn), 3)
ry <- round(1 + 2 * rx + rnorm(nn), 3)
ry[1:4] <- ry[1:4] + 15
rd <- data.frame(y = ry, x = rx)
lsName <- paste0("l", "s")
mm0 <- rlm(y ~ x, rd, method = "MM")
mm1 <- rlm(y ~ x, rd, method = "MM", init = lsName)
mm2 <- rlm(y ~ x, rd, method = "MM", init = c(0.5, 1.5))
out$rlm <- list(data = rd, mm = list(coef = unname(coef(mm0)), scale = mm0$s), mmLs = list(coef = unname(coef(mm1)), scale = mm1$s),
                mmVec = list(coef = unname(coef(mm2)), scale = mm2$s))
# regtest with model "lm" and ret.fit
suppressMessages(library(metafor))
yi <- c(0.12, 0.45, -0.20, 0.63, 0.31, 0.05, 0.52, 0.28, 0.71, -0.10)
vi <- c(0.05, 0.03, 0.08, 0.02, 0.06, 0.09, 0.04, 0.07, 0.015, 0.1)
r1 <- regtest(rma(yi, vi), model = "lm", ret.fit = TRUE)
out$regtest <- list(yi = yi, vi = vi, zval = r1$zval, pval = r1$pval, dfs = r1$dfs, est = r1$est, fit = list(coef = unname(coef(r1$fit)), weights = unname(r1$fit$weights), residuals = unname(resid(r1$fit))))
writeLines(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"), file.path("/out", "w148b7misc.json"))
