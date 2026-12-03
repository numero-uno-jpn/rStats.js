source("/oracle/_htest.R")
suppressPackageStartupMessages({ library(powerSurvEpi); library(survival) })

# powerSurvEpi's interaction, stratified and pilot-data functions (fixture powerSurvEpi2; 1.35.0,
# oracle/samplesize-behaviour.md section "1.35.0: powerSurvEpi's interaction, stratified and pilot-data forms";
# experiments/feat135-diag3-power1.R). Every case has a field `fn` naming the R function.
#   powerEpiInt.default0 / ssizeEpiInt.default0: n or power, theta, p, psi, G, rho2, alpha -> power or n
#   powerEpiInt.default1 / ssizeEpiInt.default1: n or power, theta, psi, p00, p01, p10, p11, alpha
#   powerEpiInt2 / ssizeEpiInt2: n or power, theta, psi, mya, myb, myc, myd, alpha -> power or n, p, q, p0, p1, rho2, G
#   power.stratify / ssize.stratify: n or power, timeUnit, gVec, PVec, HR, lambda0Vec, alpha -> power (R's optim, a
#     point of the plateau where ceiling(n(power)) = n) or n
#   powerCT / ssizeCT (pilot): time, status, group ("C"/"E"), nE, nC or power, k, RR, alpha -> mat.lambda (rows),
#     mat.event (rows), pC, pE, power or ssize
#   powerEpi / ssizeEpi / numDEpi (pilot): X1, X2, failureFlag, n or power, theta, alpha -> power/n/D, p, rho2, psi

cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
add(fn = "powerEpiInt.default0", n = 184, theta = 3, p = 0.61, psi = 139 / 184, G = 4.79177, rho2 = 0.015^2, alpha = 0.05)
add(fn = "powerEpiInt.default0", n = 300, theta = 0.5, p = 0.3, psi = 0.4, G = 4, rho2 = 0.1, alpha = 0.01)
add(fn = "powerEpiInt.default0", n = 50, theta = 1.2, p = 0.5, psi = 0.9, G = 6, rho2 = 0, alpha = 0.1)
add(fn = "ssizeEpiInt.default0", power = 0.8227, theta = 3, p = 0.61, psi = 139 / 184, G = 4.79177, rho2 = 0.015^2, alpha = 0.05)
add(fn = "ssizeEpiInt.default0", power = 0.9, theta = 0.5, p = 0.3, psi = 0.4, G = 4, rho2 = 0.1, alpha = 0.01)
add(fn = "powerEpiInt.default1", n = 184, theta = 3, psi = 139 / 184, p00 = 50 / 184, p01 = 21 / 184, p10 = 78 / 184, p11 = 35 / 184, alpha = 0.05)
add(fn = "powerEpiInt.default1", n = 1000, theta = 0.7, psi = 0.2, p00 = 0.4, p01 = 0.1, p10 = 0.3, p11 = 0.2, alpha = 0.05)
add(fn = "ssizeEpiInt.default1", power = 0.8227, theta = 3, psi = 139 / 184, p00 = 50 / 184, p01 = 21 / 184, p10 = 78 / 184, p11 = 35 / 184, alpha = 0.05)
add(fn = "ssizeEpiInt.default1", power = 0.8, theta = 2, psi = 0.3, p00 = 0.1, p01 = 0.4, p10 = 0.3, p11 = 0.2, alpha = 0.05)
add(fn = "powerEpiInt2", n = 184, theta = 3, psi = 139 / 184, mya = 50, myb = 21, myc = 78, myd = 35, alpha = 0.05)
add(fn = "powerEpiInt2", n = 500, theta = 2, psi = 0.3, mya = 10, myb = 40, myc = 30, myd = 20, alpha = 0.05)
add(fn = "ssizeEpiInt2", power = 0.8227, theta = 3, psi = 139 / 184, mya = 50, myb = 21, myc = 78, myd = 35, alpha = 0.05)
add(fn = "ssizeEpiInt2", power = 0.8, theta = 2, psi = 0.3, mya = 10, myb = 40, myc = 30, myd = 20, alpha = 0.05)
add(fn = "ssizeEpiInt2", power = 0.95, theta = 0.4, psi = 0.6, mya = 25, myb = 25, myc = 25, myd = 25, alpha = 0.01)
add(fn = "ssize.stratify", power = 0.9, timeUnit = 1.25, gVec = I(c(0.5, 0.5)), PVec = I(c(0.5, 0.5)), HR = 1 / 1.91, lambda0Vec = I(c(2.303, 1.139)), alpha = 0.05)
add(fn = "ssize.stratify", power = 0.8, timeUnit = 3, gVec = I(c(0.2, 0.3, 0.5)), PVec = I(c(0.5, 0.4, 0.6)), HR = 0.7, lambda0Vec = I(c(0.3, 0.5, 0.2)), alpha = 0.05)
add(fn = "ssize.stratify", power = 0.8, timeUnit = 3, gVec = I(c(0.2, 0.3, 0.5)), PVec = I(c(0.5, 0.4, 0.6)), HR = 0.7, lambda0Vec = I(c(0.3, 0.5, 0.2)), alpha = 0.01)
add(fn = "ssize.stratify", power = 0.85, timeUnit = 2, gVec = I(1), PVec = I(0.3), HR = 2, lambda0Vec = I(0.1), alpha = 0.05)
add(fn = "power.stratify", n = 146, timeUnit = 1.25, gVec = I(c(0.5, 0.5)), PVec = I(c(0.5, 0.5)), HR = 1 / 1.91, lambda0Vec = I(c(2.303, 1.139)), alpha = 0.05)
add(fn = "power.stratify", n = 300, timeUnit = 3, gVec = I(c(0.2, 0.3, 0.5)), PVec = I(c(0.5, 0.4, 0.6)), HR = 0.7, lambda0Vec = I(c(0.3, 0.5, 0.2)), alpha = 0.05)
add(fn = "power.stratify", n = 50, timeUnit = 2, gVec = I(1), PVec = I(0.5), HR = 2, lambda0Vec = I(0.5), alpha = 0.05)
add(fn = "power.stratify", n = 5000, timeUnit = 2, gVec = I(1), PVec = I(0.5), HR = 2, lambda0Vec = I(0.5), alpha = 0.05)
data(Oph)
add(fn = "powerCT", time = I(Oph$times), status = I(Oph$status), group = I(as.character(Oph$group)), nE = 200, nC = 200, RR = 0.7, alpha = 0.05)
add(fn = "ssizeCT", time = I(Oph$times), status = I(Oph$status), group = I(as.character(Oph$group)), power = 0.8, k = 1, RR = 0.7, alpha = 0.05)
add(fn = "ssizeCT", time = I(Oph$times), status = I(Oph$status), group = I(as.character(Oph$group)), power = 0.9, k = 2, RR = 1.5, alpha = 0.01)
set.seed(352)
tm <- round(rexp(60, 0.3), 1) + 0.1; st <- rbinom(60, 1, 0.6); gr <- rep(c("C", "E"), 30)
add(fn = "powerCT", time = I(tm), status = I(st), group = I(gr), nE = 150, nC = 100, RR = 0.6, alpha = 0.05)
add(fn = "ssizeCT", time = I(tm), status = I(st), group = I(gr), power = 0.85, k = 0.5, RR = 0.6, alpha = 0.05)
tm2 <- c(1, 1, 2, 2, 2, 3, 4, 4, 5, 6, 1, 2, 3, 4, 5); st2 <- c(1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0)
gr2 <- c(rep("C", 10), rep("E", 5))
add(fn = "powerCT", time = I(tm2), status = I(st2), group = I(gr2), nE = 80, nC = 120, RR = 2, alpha = 0.1)
X1 <- c(rep(1, 39), rep(0, 61)); set.seed(123456); X2 <- sample(c(0, 1), 100, replace = TRUE)
ff <- sample(c(0, 1), 100, prob = c(0.5, 0.5), replace = TRUE)
X2c <- round(rnorm(100) + X1, 2)
for (x2 in list(X2, X2c)) {
  add(fn = "powerEpi", X1 = I(X1), X2 = I(x2), failureFlag = I(ff), n = 139, theta = 2, alpha = 0.05)
  add(fn = "ssizeEpi", X1 = I(X1), X2 = I(x2), failureFlag = I(ff), power = 0.8, theta = 2, alpha = 0.05)
  add(fn = "numDEpi", X1 = I(X1), X2 = I(x2), power = 0.8, theta = 2, alpha = 0.05)
}
add(fn = "ssizeEpi", X1 = I(rep(c(0, 1), 20)), X2 = I(rep(c(0, 0, 1, 1), 10)), failureFlag = I(rep(c(1, 0, 0, 1, 1), 8)), power = 0.9, theta = 0.5, alpha = 0.01)

strip <- function(a) { a$fn <- NULL; lapply(a, function(v) if (inherits(v, "AsIs")) unclass(v) else v) }
write_htest_fixture("powerSurvEpi2", cases, function(a) {
  f <- a$fn; b <- strip(a)
  num_list <- function(r) lapply(r, function(v) if (is.matrix(v)) lapply(seq_len(nrow(v)), function(i) I(num2str(v[i, ]))) else if (is.list(v)) NULL else num_or_vec(v))
  if (f %in% c("powerCT", "ssizeCT")) {
    dat <- data.frame(times = b$time, status = b$status, group = factor(b$group, levels = c("C", "E")))
    r <- if (f == "powerCT") powerCT(Surv(times, status) ~ group, dat = dat, nE = b$nE, nC = b$nC, RR = b$RR, alpha = b$alpha)
         else ssizeCT(Surv(times, status) ~ group, dat = dat, power = b$power, k = b$k, RR = b$RR, alpha = b$alpha)
    return(Filter(Negate(is.null), num_list(r)))
  }
  if (f == "power.stratify") {
    r <- NULL; invisible(capture.output(r <- call_with(power.stratify, c(b, list(verbose = FALSE)))))
    return(list(power = num2str(r$power), optimValue = num2str(r$res.optim$value)))
  }
  if (f == "ssize.stratify") { r <- NULL; invisible(capture.output(r <- call_with(ssize.stratify, c(b, list(verbose = FALSE))))); return(list(n = num2str(r))) }
  fun <- switch(f, powerEpiInt.default0 = powerEpiInt.default0, ssizeEpiInt.default0 = ssizeEpiInt.default0,
    powerEpiInt.default1 = powerEpiInt.default1, ssizeEpiInt.default1 = ssizeEpiInt.default1, powerEpiInt2 = powerEpiInt2,
    ssizeEpiInt2 = ssizeEpiInt2, powerEpi = powerEpi, ssizeEpi = ssizeEpi, numDEpi = numDEpi)
  r <- call_with(fun, b)
  if (is.list(r)) Filter(Negate(is.null), num_list(r)) else list(value = num2str(r))
})
