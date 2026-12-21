# oracle-platform: amd64
# oracle-memory: 1g
source("/oracle/_htest.R")

# mcr::mcreg's analytical intervals of PBequi and TS (fixture mcregEqui, 1.35.0): Dufey (2020)'s standard errors as mcr
# computes them. See oracle/methodcomparison-behaviour.md, section 2.8 ("1.35.0: mcr's analytical intervals of PBequi
# and TS") and experiments/feat135-mcrfix-log.md. Written from mcr's help pages, its output and the paper only (no R
# or package code was read).
#
# Arguments and expected values as in oracle/mcreg2.R (x, y, methodReg, methodCi, methodBootstrapCi, alpha,
# slopeMeasure, nsamples, nnested, rngSeed; para, xmean, B0/B1/sigmaB0/sigmaB1/glob.sigma/nsamples), with R's warnings.
# "known" (not an argument of mcreg) marks the cases where rStats.js differs on purpose: "tsXtie" (Theil-Sen with ties in
# x: mcr's ties follow no single rule), "rounding" (data with many tied slopes or residuals, which mcr's arithmetic
# sees only in part), "vertEnd" (an end of the slope's interval at a vertical pair: mcr takes tan(pi/2) = 1.6e16),
# "tsLarge" (mcr's quasilinear Theil-Sen misses the median; the reference is methodlarge = FALSE). Errors as
# {"error": message}.

suppressPackageStartupMessages(library(mcr))

set.seed(20261203)
cases <- list()
# "set" names the data for the known differences (see known_of below)
add <- function(..., set = NULL) {
  a <- list(...)
  k <- known_of(set, a$methodReg, a$x)
  if (is.null(a$known) && !is.null(k)) a$known <- k
  cases[[length(cases) + 1]] <<- a
}
# the cases where rStats.js differs on purpose (found with this fixture; experiments/feat135-mcrfix-log.md):
# Theil-Sen with ties in x, and data with many exact ties of slopes or residuals in decimals (or a slope SE whose end
# is a vertical pair: "near")
known_of <- function(set, m, x) {
  if (m == "TS" && any(duplicated(x))) return("tsXtie")
  if (!is.null(set) && set %in% c("ties", "creat", "r50", "n100", "n200", "dup", "minus1", "tau0")) return("rounding")
  if (!is.null(set) && set == "near") return("vertEnd")
  NULL
}

data(creatinine, package = "mcr")
cr <- na.omit(creatinine)
cx <- cr[, 1]; cy <- cr[, 2]
s8x <- c(1, 2, 3, 4, 5, 6, 7, 8); s8y <- c(1.1, 2.3, 2.9, 4.2, 4.8, 6.3, 6.8, 8.4)
s7x <- c(1, 2, 3, 4, 5, 6, 7); s7y <- c(1.2, 1.9, 3.2, 3.8, 5.1, 6.4, 6.6)
r20x <- round(exp(rnorm(20, 2, 0.6)), 1); r20y <- round(r20x * exp(rnorm(20, 0.05, 0.08)) + rnorm(20, 0, 0.3), 1)
r50x <- round(runif(50, 1, 100), 1); r50y <- round(1.05 * r50x - 0.5 + rnorm(50, 0, 2 + 0.03 * r50x), 1)
# dyadic data (exact differences): sizes with a half in the positions of the median's SE (25, 100), larger n
dy <- function(n, a = 1.2, b = 3) {
  x <- round(runif(n, 1, 60) * 8) / 8
  list(x, round((a * x + b + rnorm(n, 0, 1 + 0.05 * x)) * 8) / 8)
}
d10 <- list(c(1.2, 2.3, 3.1, 4.8, 5.0, 6.7, 7.1, 8.4, 9.9, 10.5), c(1.0, 2.6, 3.0, 5.1, 4.7, 7.2, 6.9, 8.9, 10.1, 11.3))
sets <- list(creat = list(cx, cy), s8 = list(s8x, s8y), s7 = list(s7x, s7y), r20 = list(r20x, r20y),
             r50 = list(r50x, r50y), d10 = d10, d11 = list(c(d10[[1]], 12.2), c(d10[[2]], 12.0)),
             n6 = dy(6), n9 = dy(9), n12 = dy(12), n25 = dy(25), n31 = dy(31), n100 = dy(100), n200 = dy(200, 0.8, -2),
             neg30 = dy(30, -0.7, 50))
designed <- list(
  ties = list(c(1, 2, 2, 3, 4, 4, 5, 6, 7, 8), c(1.1, 1.9, 2.4, 3.2, 3.9, 4.4, 5.3, 5.8, 7.4, 7.9)),
  ties8 = list(c(1, 2, 2, 3, 4, 4, 5, 6, 7, 8), c(1.125, 1.875, 2.375, 3.25, 3.875, 4.375, 5.25, 5.75, 7.375, 7.875)),
  neg = list(c(1, 2, 3, 4, 5, 6, 7, 8), c(8.2, 7.1, 6.3, 4.8, 4.1, 3.2, 1.7, 1.1)),
  even = list(c(1, 2, 3, 4, 5), c(1.2, 1.8, 3.3, 3.9, 5.2)),
  dup = list(c(1, 2, 2, 3, 4, 5, 5, 6), c(1, 2.1, 2.1, 2.8, 4.2, 5.1, 4.9, 6.3)),
  n3 = list(c(1, 2, 3), c(1.1, 2.3, 2.9)),
  n4 = list(c(0, 2, 3, 4), c(0, 2, 3, 5)),
  n4b = list(c(1, 2, 3, 4), c(1.1, 2.3, 2.9, 4.2)),
  n5 = list(c(1, 2, 3, 4, 5), c(1.1, 2.3, 2.9, 4.2, 4.8)),
  zero = list(c(0, 1, 2, 3, 4), c(0.1, 1.2, 1.8, 3.1, 4.3)),
  slope1 = list(c(1, 2, 3, 4, 5, 6), c(1, 2, 3, 4, 5, 6.5)),
  line = list(c(1, 2, 3, 4, 5, 6, 7, 8), c(2, 4, 6, 8, 10, 12, 14, 16)),
  minus1 = list(c(1, 2, 3, 4, 5, 6, 7), c(2, 1, 3.5, 3, 5.4, 6.1, 6.9)),
  near = list(c(1, 1 + 1e-13, 2, 3, 4, 5), c(1, 2, 2.1, 3, 4, 5.2)),
  vert = list(c(1, 1, 2, 3, 4, 5, 6), c(1, 3, 2.2, 2.9, 4.1, 5, 6.2)),
  tau0 = list(c(1, 2, 3, 4), c(2, 1, 4, 3)),
  int = list(c(2, 4, 4, 6, 7, 9, 10, 12, 15, 15), c(3, 4, 5, 6, 8, 9, 11, 12, 14, 16)),
  xtie = list(c(1, 2.5, 3.25, 4, 5.5, 6, 3.25, 8.5, 9, 10.25, 11.5, 12),
              c(1.375, 2.25, 3.875, 4.25, 5.125, 6.875, 7.5, 9.25, 9.125, 10.75, 11.875, 13.25)),
  negative = list(c(-1, 1, 2, 3, 4), c(-0.9, 1.2, 1.8, 3.1, 4.3)))

for (m in c("PBequi", "TS")) {
  for (nm in names(sets)) add(x = sets[[nm]][[1]], y = sets[[nm]][[2]], methodReg = m, methodCi = "analytical", set = nm)
  for (nm in names(designed)) add(x = designed[[nm]][[1]], y = designed[[nm]][[2]], methodReg = m, methodCi = "analytical",
                                  set = nm)
  for (nm in c("even", "ties8", "neg", "int"))
    add(x = designed[[nm]][[1]], y = designed[[nm]][[2]], methodReg = m, methodCi = "analytical", slopeMeasure = "tangent",
        set = nm)
  for (a in c(0.1, 0.01, 0.5)) add(x = r50x, y = r50y, methodReg = m, methodCi = "analytical", alpha = a, set = "r50")
  # exchanging x and y, a negative slope, other units
  add(x = r20y, y = r20x, methodReg = m, methodCi = "analytical")
  add(x = r50x, y = -r50y, methodReg = m, methodCi = "analytical", set = "r50")
  add(x = r50x / 64, y = r50y * 64, methodReg = m, methodCi = "analytical", set = "r50",
      known = if (m == "TS") "tsLarge" else NULL)
  add(x = sets$n31[[1]] + 1000, y = sets$n31[[2]], methodReg = m, methodCi = "analytical")
  # resampling with the analytical SEs: the global SE, mcr's x0 and nested bootstrap-t (glob.sigma)
  add(x = r20x, y = r20y, methodReg = m, methodCi = "bootstrap", methodBootstrapCi = "quantile", nsamples = 30, rngSeed = 9)
  add(x = r20x, y = r20y, methodReg = m, methodCi = "nestedbootstrap", methodBootstrapCi = "tBoot", nsamples = 20,
      nnested = 5, rngSeed = 6)
  add(x = s8x, y = s8y, methodReg = m, methodCi = "nestedbootstrap", methodBootstrapCi = "tBoot", nsamples = 20,
      nnested = 5, rngSeed = 6)
  add(x = r20x, y = r20y, methodReg = m, methodCi = "bootstrap", methodBootstrapCi = "tBoot", nsamples = 30, rngSeed = 9)
}
# mcr's quasilinear Theil-Sen: the slopes in the thousands (experiments/feat135-mcrfix-log.md 2)
r20b <- list(c(84.22, 85.76, 39.74, 38.67, 89.65, 64.79, 74.37, 60.93, 90.41, 30.08, 19.93, 88.76, 50.83, 87.83, 19.73,
               76.05, 72.73, 94.43, 55.22, 71.46),
             c(92180, 109240, 46900, 49610, 107790, 67690, 78910, 69340, 91010, 37630, 19320, 114430, 54880, 113760,
               22230, 77800, 82200, 106140, 51960, 88740))
add(x = r20b[[1]], y = r20b[[2]], methodReg = "TS", methodCi = "analytical", known = "tsLarge")
add(x = r20b[[1]], y = r20b[[2]], methodReg = "PBequi", methodCi = "analytical")

run_mcreg <- function(a, methodlarge = TRUE) {
  args <- list(x = a$x, y = a$y, method.reg = a$methodReg, method.ci = a$methodCi,
               method.bootstrap.ci = a$methodBootstrapCi, alpha = a$alpha, slope.measure = a$slopeMeasure,
               nsamples = a$nsamples, nnested = a$nnested, rng.seed = a$rngSeed, methodlarge = methodlarge)
  r <- NULL
  invisible(capture.output(r <- call_with(mcreg, args)))
  r
}

para_json <- function(p) list(Intercept = I(num2str(unname(p["Intercept", ]))), Slope = I(num2str(unname(p["Slope", ]))))

write_htest_fixture("mcregEqui", cases, function(a) {
  r <- run_mcreg(a)
  out <- list(para = para_json(r@para))
  if (.hasSlot(r, "xmean")) out$xmean <- num2str(r@xmean)
  if (.hasSlot(r, "B0")) {
    out$B0 <- I(num2str(r@B0)); out$B1 <- I(num2str(r@B1))
    out$sigmaB0 <- I(num2str(r@sigmaB0)); out$sigmaB1 <- I(num2str(r@sigmaB1))
    out$glob.sigma <- I(num2str(r@glob.sigma)); out$nsamples <- num2str(r@nsamples)
  }
  out
}, ref = function(a) {
  # mcr's quadratic algorithm: the median of the slopes where the quasilinear one misses it
  if (!identical(a$known, "tsLarge")) return(NULL)
  list(para = para_json(run_mcreg(a, methodlarge = FALSE)@para))
}, warnings = TRUE)
