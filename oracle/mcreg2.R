# oracle-platform: amd64
# oracle-memory: 1g
source("/oracle/_htest.R")

# Method comparison regression, the rest of mcr::mcreg's methods (fixture mcreg2, 1.35.0): LinReg, WLinReg, PaBaLarge,
# PBequi and TS. See oracle/methodcomparison-behaviour.md, section 2.8 (1.35.0), and experiments/feat135-diag2-log.md.
# Written from mcr's help pages and its output only (no R or package code was read).
#
# Arguments and expected values as in oracle/mcreg.R (x, y, methodReg, methodCi, methodBootstrapCi, alpha,
# slopeMeasure, nsamples, nnested, rngSeed, naRm, NBins; para, xmean, B0jack/B1jack, B0/B1/sigmaB0/sigmaB1/glob.sigma/
# nsamples, cusum for PaBaLarge with methodCi "analytical"), with R's warnings. Errors as {"error": message}.
# The random cases run on x86_64 R (the resamples are R's sample(1:n, n, replace = TRUE) from set.seed(rngSeed)).

suppressPackageStartupMessages(library(mcr))

set.seed(20261203)
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)

data(creatinine, package = "mcr")
cr <- na.omit(creatinine)
cx <- cr[, 1]; cy <- cr[, 2]
s8x <- c(1, 2, 3, 4, 5, 6, 7, 8); s8y <- c(1.1, 2.3, 2.9, 4.2, 4.8, 6.3, 6.8, 8.4)
s7x <- c(1, 2, 3, 4, 5, 6, 7); s7y <- c(1.2, 1.9, 3.2, 3.8, 5.1, 6.4, 6.6)
r20x <- round(exp(rnorm(20, 2, 0.6)), 1); r20y <- round(r20x * exp(rnorm(20, 0.05, 0.08)) + rnorm(20, 0, 0.3), 1)
r50x <- round(runif(50, 1, 100), 1); r50y <- round(1.05 * r50x - 0.5 + rnorm(50, 0, 2 + 0.03 * r50x), 1)
r50y <- pmax(r50y, 0.1)
sets <- list(creat = list(cx, cy), s8 = list(s8x, s8y), s7 = list(s7x, s7y), r20 = list(r20x, r20y),
             r50 = list(r50x, r50y))
designed <- list(
  ties = list(c(1, 2, 2, 3, 4, 4, 5, 6, 7, 8), c(1.1, 1.9, 2.4, 3.2, 3.9, 4.4, 5.3, 5.8, 7.4, 7.9)),
  neg = list(c(1, 2, 3, 4, 5, 6, 7, 8), c(8.2, 7.1, 6.3, 4.8, 4.1, 3.2, 1.7, 1.1)),
  even = list(c(1, 2, 3, 4, 5), c(1.2, 1.8, 3.3, 3.9, 5.2)),
  dup = list(c(1, 2, 2, 3, 4, 5, 5, 6), c(1, 2.1, 2.1, 2.8, 4.2, 5.1, 4.9, 6.3)),
  n3 = list(c(1, 2, 3), c(1.1, 2.3, 2.9)),
  n4 = list(c(0, 2, 3, 4), c(0, 2, 3, 5)),
  n5 = list(c(1, 2, 3, 4, 5), c(1.1, 2.3, 2.9, 4.2, 4.8)),
  zero = list(c(0, 1, 2, 3, 4), c(0.1, 1.2, 1.8, 3.1, 4.3)),
  slope1 = list(c(1, 2, 3, 4, 5, 6), c(1, 2, 3, 4, 5, 6.5)),
  minus1 = list(c(1, 2, 3, 4, 5, 6, 7), c(2, 1, 3.5, 3, 5.4, 6.1, 6.9)),
  near = list(c(1, 1 + 1e-13, 2, 3, 4, 5), c(1, 2, 2.1, 3, 4, 5.2)),
  near2 = list(c(1, 1 + 1e-11, 2, 3, 4, 5), c(1, 2, 2.1, 3, 4, 5.2)),
  vert = list(c(1, 1, 2, 3, 4, 5, 6), c(1, 3, 2.2, 2.9, 4.1, 5, 6.2)),
  tau0 = list(c(1, 2, 3, 4), c(2, 1, 4, 3)),
  int = list(c(2, 4, 4, 6, 7, 9, 10, 12, 15, 15), c(3, 4, 5, 6, 8, 9, 11, 12, 14, 16)))
negative <- list(c(-1, 1, 2, 3, 4), c(-0.9, 1.2, 1.8, 3.1, 4.3))

# Ordinary and weighted least squares (weights 1/x^2), analytical
for (m in c("LinReg", "WLinReg")) {
  for (s in c(sets, designed[c("ties", "neg", "even", "dup", "n3", "n4", "slope1", "int")]))
    add(x = s[[1]], y = s[[2]], methodReg = m, methodCi = "analytical")
  add(x = negative[[1]], y = negative[[2]], methodReg = m, methodCi = "analytical")
  add(x = s7x, y = s7y, methodReg = m, methodCi = "analytical", alpha = 0.1)
  add(x = c(1, 2, 3, 4, 5), y = c(2, 4, 6, 8, 10), methodReg = m, methodCi = "analytical")   # exact line
  add(x = r20x, y = r20y, methodReg = m, methodCi = "jackknife")
  for (bci in c("quantile", "Student", "BCa", "tBoot"))
    add(x = r20x, y = r20y, methodReg = m, methodCi = "bootstrap", methodBootstrapCi = bci, nsamples = 99, rngSeed = 7)
  add(x = r20x, y = r20y, methodReg = m, methodCi = "nestedbootstrap", methodBootstrapCi = "tBoot", nsamples = 20,
      nnested = 5, rngSeed = 11)
  add(x = c(1, 2, 3, 4), y = c(1.1, 2.3, 2.9, 4.2), methodReg = m, methodCi = "bootstrap", nsamples = 40, rngSeed = 3)
}
add(x = designed$zero[[1]], y = designed$zero[[2]], methodReg = "WLinReg", methodCi = "analytical")
add(x = c(1, 2, 3, 4, 5), y = c(0, 1.2, 1.8, 3.1, 4.3), methodReg = "WLinReg", methodCi = "analytical")
add(x = designed$zero[[1]], y = designed$zero[[2]], methodReg = "LinReg", methodCi = "analytical")
# Passing-Bablok for large data (binned)
for (s in c(sets, designed, list(negative = negative))) add(x = s[[1]], y = s[[2]], methodReg = "PaBaLarge", methodCi = "analytical")
for (s in designed[c("even", "ties", "minus1", "int")])
  add(x = s[[1]], y = s[[2]], methodReg = "PaBaLarge", methodCi = "analytical", slopeMeasure = "tangent")
for (nb in c(10, 100, 1000, 1e4, 1e7))
  add(x = designed$ties[[1]], y = designed$ties[[2]], methodReg = "PaBaLarge", methodCi = "analytical", NBins = nb)
add(x = r50x, y = r50y, methodReg = "PaBaLarge", methodCi = "analytical", NBins = 1e8)
add(x = r50x, y = r50y, methodReg = "PaBaLarge", methodCi = "analytical", NBins = 1e9)
for (a in c(0.1, 0.01, 0.5)) add(x = r50x, y = r50y, methodReg = "PaBaLarge", methodCi = "analytical", alpha = a)
add(x = r20x, y = r20y, methodReg = "PaBaLarge", methodCi = "jackknife")
for (bci in c("quantile", "Student", "BCa"))
  add(x = r20x, y = r20y, methodReg = "PaBaLarge", methodCi = "bootstrap", methodBootstrapCi = bci, nsamples = 99, rngSeed = 5)
add(x = r20x, y = r20y, methodReg = "PaBaLarge", methodCi = "nestedbootstrap", methodBootstrapCi = "tBoot", nsamples = 20,
    nnested = 5, rngSeed = 6)
# Equivariant Passing-Bablok and Theil-Sen: resampling intervals (rStats.js has no analytical one)
for (m in c("PBequi", "TS")) {
  for (s in c(sets, designed, list(negative = negative))) add(x = s[[1]], y = s[[2]], methodReg = m, methodCi = "jackknife")
  for (s in designed[c("even", "ties", "neg", "int")])
    add(x = s[[1]], y = s[[2]], methodReg = m, methodCi = "jackknife", slopeMeasure = "tangent")
  for (bci in c("quantile", "Student", "BCa"))
    add(x = r20x, y = r20y, methodReg = m, methodCi = "bootstrap", methodBootstrapCi = bci, nsamples = 99, rngSeed = 5)
  add(x = s8x, y = s8y, methodReg = m, methodCi = "nestedbootstrap", methodBootstrapCi = "quantile", nsamples = 20,
      nnested = 5, rngSeed = 6)
  add(x = r20x, y = r20y, methodReg = m, methodCi = "analytical")                # mcr's analytical interval
  add(x = c(1, 2, 3, 4), y = c(1.1, 2.3, 2.9, 4.2), methodReg = m, methodCi = "bootstrap", nsamples = 40, rngSeed = 3)
}
# argument checks and missing values
add(x = c(1, 2, NA, 4, 5, 6), y = c(1, 2, 3, 5, NA, 6.2), methodReg = "LinReg", methodCi = "analytical", naRm = TRUE)
add(x = c(1, 2, NA, 4, 5, 6), y = c(1, 2, 3, 5, NA, 6.2), methodReg = "TS", methodCi = "jackknife", naRm = TRUE)
add(x = c(1, 1, 1, 1), y = c(1, 2, 3, 5), methodReg = "LinReg", methodCi = "analytical")
add(x = c(1, 2, 3, 4), y = c(2, 2, 2, 2), methodReg = "TS", methodCi = "jackknife")
add(x = c(1, 2), y = c(1, 2), methodReg = "LinReg", methodCi = "analytical")
add(x = s7x, y = s7y, methodReg = "Lin", methodCi = "ana")
add(x = s7x, y = s7y, methodReg = "PBe", methodCi = "jack")
add(x = s7x, y = s7y, methodReg = "PaBaL", methodCi = "ana")

run_mcreg <- function(a) {
  args <- list(x = a$x, y = a$y, method.reg = a$methodReg, method.ci = a$methodCi,
               method.bootstrap.ci = a$methodBootstrapCi, alpha = a$alpha, slope.measure = a$slopeMeasure,
               nsamples = a$nsamples, nnested = a$nnested, rng.seed = a$rngSeed, na.rm = a$naRm, NBins = a$NBins)
  r <- NULL
  invisible(capture.output(r <- call_with(mcreg, args)))
  r
}

para_json <- function(p) list(Intercept = I(num2str(unname(p["Intercept", ]))), Slope = I(num2str(unname(p["Slope", ]))))

write_htest_fixture("mcreg2", cases, function(a) {
  r <- run_mcreg(a)
  out <- list(para = para_json(r@para))
  if (.hasSlot(r, "xmean")) out$xmean <- num2str(r@xmean)
  if (.hasSlot(r, "B0jack")) { out$B0jack <- I(num2str(r@B0jack)); out$B1jack <- I(num2str(r@B1jack)) }
  if (.hasSlot(r, "B0")) {
    out$B0 <- I(num2str(r@B0)); out$B1 <- I(num2str(r@B1))
    out$sigmaB0 <- I(num2str(r@sigmaB0)); out$sigmaB1 <- I(num2str(r@sigmaB1))
    out$glob.sigma <- I(num2str(r@glob.sigma)); out$nsamples <- num2str(r@nsamples)
  }
  if (r@regmeth == "PaBaLarge" && r@cimeth == "analytical") {
    cs <- calcCUSUM(r)
    out$cusum <- list(nPos = num2str(cs$nPos), nNeg = num2str(cs$nNeg), cusum = I(num2str(cs$cusum)),
                      max.cusum = num2str(cs$max.cusum))
  }
  out
}, warnings = TRUE)
