# 1.35.1 P3b (p3g): R's values for the regression tests of the fixes of polr, clm and loglin found on the covering arrays
# (experiments/fuzz1351-regression-ordinal.R, -loglin.R): which columns polr and clm keep when x1 is nearly constant
# (BUG-reg-8, experiments/check1351-p3b-rankprobe{1,2,3}.txt), clm's fitted values and predictions with a weight of 0,
# predict.clm's warnings, loglin with a missing count. Public calls only.
suppressPackageStartupMessages({ library(MASS); library(ordinal); library(jsonlite) })
num <- function(v) sprintf("%.17g", v)
set.seed(1)
n <- 40
x <- round(rnorm(n), 3)
z <- round(rnorm(n), 3)
g <- sample(c("a", "b", "c"), n, TRUE)
y <- as.character(cut(1.2 * x + c(a = 0, b = 0.8, c = -0.6)[g] + rlogis(n), c(-Inf, -1.2, 0, 1.2, Inf), labels = c("y1", "y2", "y3", "y4")))
d <- data.frame(y = factor(y), g = factor(g), x1 = x)
p0 <- polr(y ~ x1 + g, data = d, Hess = TRUE, control = list(maxit = 10000, reltol = 1e-16))
pfit <- function(v) { dd <- d; dd$x1 <- v; polr(y ~ x1 + g, data = dd, control = list(maxit = 10000, reltol = 1e-16)) }
p8 <- pfit(1e8 + x)
p12 <- suppressWarnings(pfit(1e12 + x))
c0 <- clm(y ~ x1 + g, data = d)
cfit <- function(v) { dd <- d; dd$x1 <- v; clm(y ~ x1 + g, data = dd) }
c5 <- suppressWarnings(cfit(1e5 + x))
c8 <- cfit(1e8 + x)
cg <- clm(y ~ g, data = d)
wd <- data.frame(y = factor(c("a", "b", "c", "a", "b", "c", "a", "c", "b", "c", "a", "b")), x = c(-0.897, 0.185, 1.588, -1.13, -0.08, 0.132, 0.708, -0.24, 1.984, -0.139, 0.418, 0.982),
  w = c(1, 2, 0, 1, 3, 1, 2, 0, 1, 1, 2, 1))
cw <- clm(y ~ x, data = wd, weights = w)
pw <- predict(cw)
wcls <- character(0)
pc <- withCallingHandlers(predict(c8, newdata = d[1:3, c("g", "x1")], type = "class", se.fit = TRUE),
  warning = function(cw) { wcls <<- c(wcls, conditionMessage(cw)); invokeRestart("muffleWarning") })
wprob <- character(0)
pp <- withCallingHandlers(predict(c8, newdata = d[1:3, c("g", "x1")]),
  warning = function(cw) { wprob <<- c(wprob, conditionMessage(cw)); invokeRestart("muffleWarning") })
# predict.clm's cumulative probabilities with intervals (Wald on the probability scale) and nominal_test / scale_test of
# a term whose column is aliased (x1 constant; refits at the top level, so that their update finds the data); a scale
# formula with contrasts for g, which is in the location formula only (no warning)
pcum <- predict(c0, newdata = d[1:4, c("g", "x1")], type = "cum.prob", interval = TRUE, level = 0.9)
dc <- d; dc$x1 <- 3
cc <- clm(y ~ x1 + g, data = dc)
nt <- nominal_test(cc)
st <- scale_test(cc)
wsc <- character(0)
csc <- withCallingHandlers(clm(y ~ x1 + g, scale = ~ x1, data = d, contrasts = list(g = "contr.sum")),
  warning = function(cw) { wsc <<- c(wsc, conditionMessage(cw)); invokeRestart("muffleWarning") })
out <- list(
  data = list(y = y, g = g, x = num(x)),
  polr0 = list(coefficients = num(unname(coef(p0))), zeta = num(unname(p0$zeta)), deviance = num(p0$deviance)),
  polr8 = list(names = names(coef(p8)), deviance = num(p8$deviance)),
  polr12 = list(names = names(coef(p12))),
  clm0 = list(coefficients = num(unname(coef(c0))), logLik = num(as.numeric(logLik(c0)))),
  clm5 = list(names = names(coef(c5)), coefficients = num(unname(coef(c5))), logLik = num(as.numeric(logLik(c5)))),
  clm8 = list(names = names(coef(c8)), coefficients = num(unname(coef(c8))), logLik = num(as.numeric(logLik(c8))), logLikG = num(as.numeric(logLik(cg)))),
  weights0 = list(data = list(y = as.character(wd$y), x = num(wd$x), w = num(wd$w)), fitted = num(unname(fitted(cw))), predict = num(unname(pw$fit))),
  warnings = list(class = wcls, prob = wprob, classFit = as.character(pc$fit)),
  cumprob = list(cprob1 = num(as.vector(t(pcum$cprob1))), lwr1 = num(as.vector(t(pcum$lwr1))), upr1 = num(as.vector(t(pcum$upr1))), lwr2 = num(as.vector(t(pcum$lwr2)))),
  tests = list(nominal = num(as.vector(t(as.matrix(nt)))), scale = num(as.vector(t(as.matrix(st)))), rows = rownames(nt)),
  scaleContrasts = list(warnings = wsc, logLik = num(as.numeric(logLik(csc)))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
