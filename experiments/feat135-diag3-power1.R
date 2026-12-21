# 1.35.0 diag3: public outputs of epiR's epi.sssimpleestb/c and epi.sscompb/c, powerSurvEpi's interaction,
# stratified and pilot-data functions, and exact2x2's powerPaired2x2 over n (for a sample-size search)
suppressPackageStartupMessages({ library(epiR); library(powerSurvEpi); library(exact2x2); library(survival); library(jsonlite) })
tryv <- function(expr) tryCatch(expr, error = function(e) paste("ERROR", conditionMessage(e)), warning = function(w) paste("WARNING", conditionMessage(w)))
out <- list()
# A. epiR
out$simpleb <- list(
  tryv(epi.sssimpleestb(N = NA, Py = 0.15, epsilon = 0.20, error = "relative", se = 1, sp = 1, nfractional = FALSE, conf.level = 0.95)),
  tryv(epi.sssimpleestb(N = NA, Py = 0.15, epsilon = 0.20, error = "relative", se = 1, sp = 1, nfractional = TRUE, conf.level = 0.95)),
  tryv(epi.sssimpleestb(N = NA, Py = 0.15, epsilon = 0.03, error = "absolute", se = 1, sp = 1, nfractional = TRUE, conf.level = 0.95)),
  tryv(epi.sssimpleestb(N = NA, Py = 0.15, epsilon = 0.20, error = "relative", se = 0.94, sp = 0.88, nfractional = TRUE, conf.level = 0.95)),
  tryv(epi.sssimpleestb(N = 1000, Py = 0.15, epsilon = 0.20, error = "relative", se = 0.94, sp = 0.88, nfractional = TRUE, conf.level = 0.95)),
  tryv(epi.sssimpleestb(N = 1000, Py = 0.3, epsilon = 0.05, error = "absolute", se = 0.9, sp = 0.95, nfractional = FALSE, conf.level = 0.9)),
  tryv(epi.sssimpleestb(N = NA, Py = 0.5, epsilon = 0.1, error = "relative", se = 0.8, sp = 0.99, nfractional = TRUE, conf.level = 0.99)))
out$simplec <- list(
  tryv(epi.sssimpleestc(N = 20, xbar = 75, sigma = 15, epsilon = 0.20, error = "relative", nfractional = FALSE, conf.level = 0.95)),
  tryv(epi.sssimpleestc(N = 20, xbar = 75, sigma = 15, epsilon = 0.20, error = "relative", nfractional = TRUE, conf.level = 0.95)),
  tryv(epi.sssimpleestc(N = 278, xbar = 200, sigma = 30, epsilon = 10, error = "absolute", nfractional = TRUE, conf.level = 0.95)),
  tryv(epi.sssimpleestc(N = NA, xbar = 200, sigma = 30, epsilon = 10, error = "absolute", nfractional = TRUE, conf.level = 0.95)),
  tryv(epi.sssimpleestc(N = NA, xbar = 200, sigma = 30, epsilon = 0.05, error = "relative", nfractional = FALSE, conf.level = 0.9)))
out$compb <- list(
  tryv(epi.sscompb(N = NA, treat = 0.30, control = 0.32, n = NA, power = 0.90, r = 1, design = 1, sided.test = 1, nfractional = FALSE, conf.level = 0.95)),
  tryv(epi.sscompb(N = NA, treat = 0.30, control = 0.32, n = NA, power = 0.90, r = 1, design = 1, sided.test = 1, nfractional = TRUE, conf.level = 0.95)),
  tryv(epi.sscompb(N = NA, treat = 0.30, control = 0.40, n = NA, power = 0.80, r = 2, design = 1.5, sided.test = 2, nfractional = TRUE, conf.level = 0.95)),
  tryv(epi.sscompb(N = NA, treat = 0.30, control = 0.40, n = NA, power = 0.80, r = 2, design = 1.5, sided.test = 2, nfractional = FALSE, conf.level = 0.95)),
  tryv(epi.sscompb(N = 2000, treat = 0.30, control = 0.40, n = NA, power = 0.80, r = 0.5, design = 1, sided.test = 2, nfractional = TRUE, conf.level = 0.9)),
  tryv(epi.sscompb(N = NA, treat = 0.30, control = 0.40, n = 400, power = NA, r = 1, design = 1, sided.test = 2, nfractional = FALSE, conf.level = 0.95)),
  tryv(epi.sscompb(N = NA, treat = 0.30, control = 0.40, n = 400, power = NA, r = 2, design = 1.5, sided.test = 1, nfractional = FALSE, conf.level = 0.95)),
  tryv(epi.sscompb(N = 3000, treat = 0.30, control = 0.40, n = 400, power = NA, r = 1, design = 1, sided.test = 2, nfractional = FALSE, conf.level = 0.95)),
  tryv(epi.sscompb(N = NA, treat = NA, control = 0.32, n = 2000, power = 0.90, r = 1, design = 1, sided.test = 1, nfractional = FALSE, conf.level = 0.95)),
  tryv(epi.sscompb(N = NA, treat = NA, control = 0.32, n = 2000, power = 0.90, r = 2, design = 1, sided.test = 2, nfractional = FALSE, conf.level = 0.95)))
out$compc <- list(
  tryv(epi.sscompc(N = NA, treat = 5.0, control = 4.5, sigma = 1.4, n = NA, power = 0.95, r = 1, design = 1, sided.test = 1, nfractional = FALSE, conf.level = 0.95)),
  tryv(epi.sscompc(N = NA, treat = 5.0, control = 4.5, sigma = 1.4, n = NA, power = 0.95, r = 1, design = 1, sided.test = 1, nfractional = TRUE, conf.level = 0.95)),
  tryv(epi.sscompc(N = NA, treat = 8, control = 4, sigma = 4, n = NA, power = 0.90, r = 4, design = 1, sided.test = 2, nfractional = FALSE, conf.level = 0.95)),
  tryv(epi.sscompc(N = NA, treat = 8, control = 4, sigma = 4, n = NA, power = 0.90, r = 4, design = 1, sided.test = 2, nfractional = TRUE, conf.level = 0.95)),
  tryv(epi.sscompc(N = 500, treat = 8, control = 4, sigma = 4, n = NA, power = 0.90, r = 0.5, design = 2, sided.test = 2, nfractional = TRUE, conf.level = 0.9)),
  tryv(epi.sscompc(N = NA, treat = 5.0, control = 4.5, sigma = 1.4, n = 200, power = NA, r = 1, design = 1, sided.test = 1, nfractional = FALSE, conf.level = 0.95)),
  tryv(epi.sscompc(N = NA, treat = 5.0, control = 4.5, sigma = 1.4, n = 200, power = NA, r = 3, design = 2, sided.test = 2, nfractional = FALSE, conf.level = 0.95)),
  tryv(epi.sscompc(N = NA, treat = NA, control = 4.5, sigma = 1.4, n = 200, power = 0.9, r = 1, design = 1, sided.test = 2, nfractional = FALSE, conf.level = 0.95)))
# B. interaction
out$int <- list(
  p0 = tryv(powerEpiInt.default0(n = 184, theta = 3, p = 0.61, psi = 139 / 184, G = 4.79177, rho2 = 0.015^2, alpha = 0.05)),
  p1 = tryv(powerEpiInt.default1(n = 184, theta = 3, psi = 139 / 184, p00 = 50 / 184, p01 = 21 / 184, p10 = 78 / 184, p11 = 35 / 184, alpha = 0.05)),
  p2 = tryv(powerEpiInt2(n = 184, theta = 3, psi = 139 / 184, mya = 50, myb = 21, myc = 78, myd = 35, alpha = 0.05)),
  s0 = tryv(ssizeEpiInt.default0(power = 0.8227, theta = 3, p = 0.61, psi = 139 / 184, G = 4.79177, rho2 = 0.015^2, alpha = 0.05)),
  s1 = tryv(ssizeEpiInt.default1(power = 0.8227, theta = 3, psi = 139 / 184, p00 = 50 / 184, p01 = 21 / 184, p10 = 78 / 184, p11 = 35 / 184, alpha = 0.05)),
  s2 = tryv(ssizeEpiInt2(power = 0.8227, theta = 3, psi = 139 / 184, mya = 50, myb = 21, myc = 78, myd = 35, alpha = 0.05)),
  p0b = tryv(powerEpiInt.default0(n = 300, theta = 0.5, p = 0.3, psi = 0.4, G = 4, rho2 = 0.1, alpha = 0.01)),
  s0b = tryv(ssizeEpiInt.default0(power = 0.9, theta = 0.5, p = 0.3, psi = 0.4, G = 4, rho2 = 0.1, alpha = 0.01)),
  p2b = tryv(powerEpiInt2(n = 500, theta = 2, psi = 0.3, mya = 10, myb = 40, myc = 30, myd = 20, alpha = 0.05)),
  s2b = tryv(ssizeEpiInt2(power = 0.8, theta = 2, psi = 0.3, mya = 10, myb = 40, myc = 30, myd = 20, alpha = 0.05)),
  s1b = tryv(ssizeEpiInt.default1(power = 0.8, theta = 2, psi = 0.3, p00 = 0.1, p01 = 0.4, p10 = 0.3, p11 = 0.2, alpha = 0.05)))
# C. stratify
out$strat <- list(
  p = tryv(power.stratify(n = 146, timeUnit = 1.25, gVec = c(0.5, 0.5), PVec = c(0.5, 0.5), HR = 1 / 1.91, lambda0Vec = c(2.303, 1.139), alpha = 0.05, verbose = FALSE)),
  s = tryv(ssize.stratify(power = 0.9, timeUnit = 1.25, gVec = c(0.5, 0.5), PVec = c(0.5, 0.5), HR = 1 / 1.91, lambda0Vec = c(2.303, 1.139), alpha = 0.05, verbose = FALSE)),
  p3 = tryv(power.stratify(n = 300, timeUnit = 3, gVec = c(0.2, 0.3, 0.5), PVec = c(0.5, 0.4, 0.6), HR = 0.7, lambda0Vec = c(0.3, 0.5, 0.2), alpha = 0.05, verbose = FALSE)),
  s3 = tryv(ssize.stratify(power = 0.8, timeUnit = 3, gVec = c(0.2, 0.3, 0.5), PVec = c(0.5, 0.4, 0.6), HR = 0.7, lambda0Vec = c(0.3, 0.5, 0.2), alpha = 0.05, verbose = FALSE)),
  s3a = tryv(ssize.stratify(power = 0.8, timeUnit = 3, gVec = c(0.2, 0.3, 0.5), PVec = c(0.5, 0.4, 0.6), HR = 0.7, lambda0Vec = c(0.3, 0.5, 0.2), alpha = 0.01, verbose = FALSE)),
  p1 = tryv(power.stratify(n = 50, timeUnit = 2, gVec = 1, PVec = 0.5, HR = 2, lambda0Vec = 0.5, alpha = 0.05, verbose = FALSE)),
  p4 = tryv(power.stratify(n = 5000, timeUnit = 2, gVec = 1, PVec = 0.5, HR = 2, lambda0Vec = 0.5, alpha = 0.05, verbose = FALSE)))
# D. pilot
data(Oph)
out$oph <- Oph
out$pilotCT <- list(p = tryv(powerCT(formula = Surv(times, status) ~ group, dat = Oph, nE = 200, nC = 200, RR = 0.7, alpha = 0.05)),
                    s = tryv(ssizeCT(formula = Surv(times, status) ~ group, dat = Oph, power = 0.8, k = 1, RR = 0.7, alpha = 0.05)),
                    s2 = tryv(ssizeCT(formula = Surv(times, status) ~ group, dat = Oph, power = 0.9, k = 2, RR = 1.5, alpha = 0.01)))
X1 <- c(rep(1, 39), rep(0, 61)); set.seed(123456); X2 <- sample(c(0, 1), 100, replace = TRUE)
failureFlag <- sample(c(0, 1), 100, prob = c(0.5, 0.5), replace = TRUE)
X2c <- round(rnorm(100) + X1, 2)
out$pilotEpi <- list(X1 = X1, X2 = X2, X2c = X2c, failureFlag = failureFlag,
  p = tryv(powerEpi(X1 = X1, X2 = X2, failureFlag = failureFlag, n = 139, theta = 2, alpha = 0.05)),
  s = tryv(ssizeEpi(X1 = X1, X2 = X2, failureFlag = failureFlag, power = 0.8, theta = 2, alpha = 0.05)),
  d = tryv(numDEpi(X1 = X1, X2 = X2, failureFlag = failureFlag, power = 0.8, theta = 2, alpha = 0.05)),
  pc = tryv(powerEpi(X1 = X1, X2 = X2c, failureFlag = failureFlag, n = 139, theta = 2, alpha = 0.05)),
  sc = tryv(ssizeEpi(X1 = X1, X2 = X2c, failureFlag = failureFlag, power = 0.8, theta = 2, alpha = 0.05)),
  dc = tryv(numDEpi(X1 = X1, X2 = X2c, failureFlag = failureFlag, power = 0.8, theta = 2, alpha = 0.05)))
# E. McNemar power over n: in feat135-diag3-mcnemar1.R (this script's first run, with it, was stopped after 6 minutes)
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", force = TRUE))
