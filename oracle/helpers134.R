# The exported helpers that had no comparison with R until 1.34.0, against the public functions they stand for
# (experiments/check134-B-helpers1.R and experiments/check134-B-log.md section 3), for test/fixtures/helpers134.json:
#   genqInterval            metafor 5.2.1: confint(rma(yi, vi, weights = a, method = "GENQ")), the tau^2 row
#   heterogeneityIntervals  meta 8.5.0: metagen(level.hetstat = level): Q, k, H, lower.H, upper.H, I2, lower.I2, upper.I2
#   shewhartRules           qcc 2.7: shewhart.rules(object, limits, run.length) of qcc objects
#   easterSunday            forecast 9.0.2: easter() of a monthly series (the shares of Good Friday .. Easter Monday
#                           in March and April, which give the date near the end of March and the month elsewhere)
#   kpssStatistic, kpssPValue  tseries 0.10.63: kpss.test's statistic, parameter (the lag) and p.value
#   minRootModulus          stats: min(Mod(polyroot(c(1, coefficients))))
#   ocsbCritical            forecast 9.0.2: ocsb.test(ts(x, frequency = m))$critical
#   nknotsSmspl             stats: .nknots.smspl(n)
#   SSasymp ... SSweibull   stats: the self-start models' values and "gradient" attributes (the parameters given as
#                           names of objects, which is when R attaches the gradient)
source("/oracle/_common.R")
# (1.48.0 A1: forecast 9.1.0 gives the same easter() and ocsb.test() values, compared on x86_64 R, so the fixture
# stays on arm64 R with forecast 9.0.2: experiments/w148/a1/log.md)
suppressPackageStartupMessages({ library(metafor); library(meta); library(qcc); library(forecast); library(tseries); library(jsonlite) })

s17 <- function(x) num2str(x)
# vectors stay arrays in the JSON also with one element
v17 <- function(x) I(num2str(x))
cases <- list()

# genqInterval: (y, v, a, level)
genq <- function(y, v, a, level) {
  fit <- rma(y, v, weights = a, method = "GENQ")
  ci <- suppressWarnings(confint(fit, level = level))
  list(y = v17(y), v = v17(v), a = v17(a), level = s17(level), tau2 = s17(fit$tau2),
    ci = v17(unname(ci$random["tau^2", c("ci.lb", "ci.ub")])))
}
y6 <- c(0.1, 0.5, -0.2, 0.8, 0.3, 0.05); v6 <- c(0.04, 0.09, 0.05, 0.12, 0.03, 0.06)
cases$genqInterval <- list(
  genq(y6, v6, c(1, 2, 1, 0.5, 3, 1), 0.95),
  genq(y6, v6, 1 / v6, 0.95),
  genq(y6, v6, rep(1, 6), 0.9),
  genq(c(0.1, 0.12, 0.09, 0.11), c(0.04, 0.05, 0.03, 0.06), c(1, 1, 2, 1), 0.95),
  genq(c(-1, 0.2, 1.5), c(0.02, 0.03, 0.01), c(2, 1, 1), 0.95),
  genq(c(0.3, 1.2, -0.8, 2.1, 0.4, -0.2, 0.9, 1.6), c(0.1, 0.2, 0.15, 0.3, 0.05, 0.08, 0.12, 0.25), 1 / sqrt(c(0.1, 0.2, 0.15, 0.3, 0.05, 0.08, 0.12, 0.25)), 0.99)
)

# heterogeneityIntervals: metagen's fields
het <- function(TE, seTE, level) {
  m <- metagen(TE = TE, seTE = seTE, level.hetstat = level)
  list(TE = v17(TE), seTE = v17(seTE), level = s17(level), Q = s17(m$Q), k = s17(m$k), H = s17(m$H),
    lH = s17(m$lower.H), uH = s17(m$upper.H), I2 = s17(m$I2), lI2 = s17(m$lower.I2), uI2 = s17(m$upper.I2))
}
cases$heterogeneityIntervals <- list(
  het(y6, sqrt(v6), 0.95),
  het(c(0.3, 1.2, -0.8, 2.1, 0.4, -0.2, 0.9, 1.6), sqrt(c(0.1, 0.2, 0.15, 0.3, 0.05, 0.08, 0.12, 0.25)), 0.95),
  het(c(0.1, 0.12, 0.09, 0.11), sqrt(c(0.04, 0.05, 0.03, 0.06)), 0.95),
  het(c(-1, 0.2, 1.5), sqrt(c(0.02, 0.03, 0.01)), 0.9),
  het(c(0.1, 0.9), c(0.1, 0.2), 0.95),
  het(c(0.3, 0.1), c(0.1, 0.2), 0.95),
  het(c(0.1, 0.9, 0.3), c(0.3, 0.2, 0.25), 0.95),
  het(c(0.5, 0.1, -0.3, 0.8, 0.2, 0.6, -0.1, 0.4, 0.9, 0.0, 0.3, 0.7), rep(0.1, 12), 0.8),
  # (1.34.0) two studies with Q below, at and above k = 2 (experiments/check134-fix-log.md, 1b)
  het(c(0, 1), c(1, 1), 0.95), het(c(0, 1.5), c(1, 0.5), 0.95), het(c(0, 2), c(1, 1), 0.95),
  het(c(0, 2.0001), c(1, 1), 0.95), het(c(0, 2.1), c(1, 1), 0.95), het(c(0, 3), c(1, 1), 0.8),
  het(c(0, 10), c(1, 1), 0.99)
)

# shewhartRules: the chart's statistics, center and limits from qcc, and shewhart.rules with the given limits and
# run length
rules <- function(q, limits = q$limits, run.length = 7) {
  r <- shewhart.rules(q, limits = limits, run.length = run.length)
  list(statistics = v17(q$statistics), center = v17(q$center), lcl = v17(limits[, 1]), ucl = v17(limits[, 2]),
    runLength = run.length, beyondLimits = I(as.numeric(r$beyond.limits)), violatingRuns = I(as.numeric(r$violating.runs)))
}
set.seed(1); x1 <- c(rnorm(20), 3.5, rnorm(9, 1))
q1 <- qcc(x1, type = "xbar.one", plot = FALSE)
set.seed(3); d2 <- c(5, 8, 3, 9, 12, 4, 7, 6, 10, 5, 2, 11, 8, 9, 3); n2 <- c(50, 60, 40, 70, 80, 45, 60, 55, 75, 50, 40, 90, 60, 70, 40)
q2 <- qcc(d2, sizes = n2, type = "p", plot = FALSE)
x3 <- c(1, 2, 3, 2, 1, 2, 3, 4, 5, 4, 5, 6, 5, 4, 3, 2, 1, 0, -1, 0, -1, -2, -1, 0)
q3 <- qcc(x3, type = "xbar.one", plot = FALSE)
# (1.34.0) runs above, below and above the center again, and one point beyond the limits
x4 <- c(5, rep(6, 7), 5, rep(4, 8), 5, rep(6, 7), 20, 5)
q4 <- qcc(x4, type = "xbar.one", center = 5, std.dev = 2, plot = FALSE)
cases$shewhartRules <- list(
  rules(q1), rules(q1, run.length = 3), rules(q1, limits = matrix(c(-1, 1), 1, 2), run.length = 5),
  rules(q2), rules(q2, run.length = 2), rules(q3, run.length = 4), rules(q3, run.length = 1),
  rules(q3, limits = matrix(c(-0.5, 4.5), 1, 2), run.length = 6), rules(q4), rules(q4, run.length = 4)
)

# easterSunday: forecast's easter() of monthly series, with and without Easter Monday
cases$easter <- lapply(c(FALSE, TRUE), function(mon) {
  e <- easter(ts(rep(0, 12 * 400), start = c(1800, 1), frequency = 12), easter.mon = mon)
  list(startYear = 1800, years = 400, easterMon = mon, shares = v17(as.numeric(e)))
})

# kpssStatistic, kpssPValue: kpss.test on series of several kinds
kp <- function(name, x) {
  lapply(list(c("Level", TRUE), c("Trend", TRUE), c("Level", FALSE), c("Trend", FALSE)), function(o) {
    w <- character(0)
    k <- withCallingHandlers(kpss.test(x, null = o[1], lshort = as.logical(o[2])), warning = function(cnd) {
      w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
    list(name = name, x = v17(x), type = tolower(o[1]), lshort = as.logical(o[2]), statistic = s17(unname(k$statistic)),
      lag = s17(unname(k$parameter)), p = s17(k$p.value), warnings = I(w))
  })
}
set.seed(2)
cases$kpss <- c(
  kp("random walk", cumsum(rnorm(80))),
  kp("white noise", rnorm(60)),
  kp("trend", 0.1 * (1:100) + rnorm(100)),
  kp("seasonal", sin(2 * pi * (1:48) / 12) + rnorm(48, sd = 0.3)),
  kp("short", c(1.2, 0.8, 1.9, 2.4, 1.1, 3.0, 2.2, 2.8, 3.5, 3.1)),
  kp("AR(1) 0.9", as.numeric(arima.sim(list(ar = 0.9), 150)))
)

# minRootModulus: coefficient vectors c of 1 + c_1 z + ... + c_k z^k
set.seed(4)
coefs <- c(list(c(-0.5), c(0.5, 0.3), c(-0.5, 0.3), c(1.2, -0.35), c(0.1, 0, 0, 0.8), c(-1.8, 0.81), c(0, 0, 0, 0, 0, 0.5),
  c(0.3, 0, 0), c(-2.5), c(1, 1, 1, 1, 1, 1), c(1e-8, 1e-8)),
  lapply(1:8, function(k) round(runif(k, -1, 1), 3)))
cases$minRootModulus <- lapply(coefs, function(cf) {
  k <- length(cf); while (k > 0 && cf[k] == 0) k <- k - 1
  list(c = v17(cf), modulus = s17(if (k == 0) Inf else min(Mod(polyroot(c(1, cf[seq_len(k)]))))))
})
# (1.34.0) multiple and close roots (experiments/check134-fix-log.md, 1c), each with the smallest modulus of the
# multiple root it was built from ("multiple", where there is one) and, for the quadratics, the exact smallest modulus
# of the polynomial with these double coefficients ("exact", Rmpfr with 256 bits)
pmul <- function(a, b) {
  out <- numeric(length(a) + length(b) - 1)
  for (i in seq_along(a)) for (j in seq_along(b)) out[i + j - 1] <- out[i + j - 1] + a[i] * b[j]
  out
}
exact2 <- function(cf) {
  b <- Rmpfr::mpfr(cf[1], 256); a <- Rmpfr::mpfr(cf[2], 256); d <- b * b - 4 * a
  if (d < 0) return(as.numeric(sqrt(1 / a)))
  r <- c((-b - sqrt(d)) / (2 * a), (-b + sqrt(d)) / (2 * a))
  as.numeric(min(abs(r)))
}
mr <- function(p, multiple = NULL) {
  cf <- p[-1]
  out <- list(c = v17(cf), modulus = s17(min(Mod(polyroot(p)))))
  if (!is.null(multiple)) out$multiple <- s17(multiple)
  if (length(cf) == 2) out$exact <- s17(exact2(cf))
  out
}
q09 <- c(1, -1.8, 0.81); q05 <- c(1, -1, 0.25)
cases$minRootModulus <- c(cases$minRootModulus, list(
  mr(c(1, -2 / 1.1, 1 / 1.21), 1.1),
  mr(q05, 2), mr(c(1, 1.4, 0.49), 1 / 0.7), mr(c(1, -1.2, 0.36), 1 / 0.6),
  mr(pmul(q05, c(1, 0.3)), 2),
  mr(pmul(q09, c(1, -0.9)), 1 / 0.9),
  mr(pmul(q09, c(1, -0.5)), 1 / 0.9),
  mr(pmul(pmul(q09, c(1, 0.5)), c(1, -0.3, 0.6)), 1 / 0.9),
  mr(pmul(c(1, -1.2, 0.72), c(1, -1.2, 0.72)), sqrt(1 / 0.72)),
  mr(pmul(q05, q05), 2),
  mr(c(1, -(0.9 + 0.9000001), 0.9 * 0.9000001)),
  mr(c(1, -(0.9 + 0.900001), 0.9 * 0.900001)),
  mr(c(1, -(0.9 + 0.9001), 0.9 * 0.9001)),
  mr(c(1, -1.8, 0.8100001)), mr(c(1, -1.8, 0.8099999))
))

# ocsbCritical: ocsb.test's critical value by the frequency (the series only has to be long enough)
ms <- c(2:13, 24, 52, 100, 365, 399, 400, 401, 450, 500, 600, 730, 1000, 2000, 8766, 10000,
  # (1.34.0) between and beyond R's points, and non-integer frequencies (experiments/check134-fix-log.md, 1a)
  402, 499, 501, 731, 999, 1001, 1500, 3000, 5000, 8765, 8767, 20000, 50000, 2.5, 7.5, 52.18, 365.25)
cases$ocsbCritical <- lapply(ms, function(m) {
  set.seed(m)
  o <- ocsb.test(ts(rnorm(3 * m + 40), frequency = m))
  list(m = s17(m), critical = s17(o$critical))
})

# nknotsSmspl
ns <- c(1:60, 100, 199, 200, 201, 500, 799, 800, 801, 2000, 3199, 3200, 3201, 3233, 1e4, 1e5, 1e6, 1e9)
cases$nknotsSmspl <- lapply(ns, function(n) list(n = s17(n), nknots = s17(stats::.nknots.smspl(n))))

# the self-start models: values and gradients, the parameters as names of objects
ss <- function(model, input, value) {
  g <- attr(value, "gradient")
  list(model = model, input = v17(input), value = v17(as.numeric(value)),
    gradient = lapply(seq_len(nrow(g)), function(i) v17(unname(g[i, ]))), parameters = colnames(g))
}
x <- c(0, 0.5, 1, 2, 5, 10, 50)
cases$selfStart <- local({
  Asym <- 10; xmid <- 3; scal <- 1.5; A <- 2; B <- 12; R0 <- 1; lrc <- -0.5; c0 <- -1; A1 <- 3; lrc1 <- 0.2; A2 <- 0.6
  lrc2 <- -1.5; lKe <- -2.5; lKa <- 0.5; lCl <- -3; b2 <- 2; b3 <- 0.7; Drop <- 8; pwr <- 1.8; Vm <- 200; K <- 0.1
  Dose <- 4.4
  big <- c(-1e3, -50, 0, 50, 1e3)
  list(
    ss("SSlogis", x, SSlogis(x, Asym, xmid, scal)),
    ss("SSlogis", big, SSlogis(big, Asym, xmid, scal)),
    ss("SSfpl", x, SSfpl(x, A, B, xmid, scal)),
    ss("SSfpl", big, SSfpl(big, A, B, xmid, scal)),
    ss("SSmicmen", x, SSmicmen(x, Vm, K)),
    ss("SSasymp", x, SSasymp(x, Asym, R0, lrc)),
    ss("SSasympOff", x, SSasympOff(x, Asym, lrc, c0)),
    ss("SSasympOrig", x, SSasympOrig(x, Asym, lrc)),
    ss("SSbiexp", x, SSbiexp(x, A1, lrc1, A2, lrc2)),
    ss("SSfol", x, SSfol(Dose, x, lKe, lKa, lCl)),
    ss("SSgompertz", x, SSgompertz(x, Asym, b2, b3)),
    ss("SSweibull", x[-1], SSweibull(x[-1], Asym, Drop, lrc, pwr)),
    ss("SSweibull", c(0, 1e-3, 100), SSweibull(c(0, 1e-3, 100), Asym, Drop, lrc, pwr))
  )
})

fixture <- c(list("function" = "helpers134", r_version = R.version.string, arch = R.version$arch,
  generated = format(Sys.time(), "%Y-%m-%dT%H:%M:%S%z"),
  packages = lapply(c(metafor = "metafor", meta = "meta", qcc = "qcc", forecast = "forecast", tseries = "tseries"),
    function(p) as.character(packageVersion(p)))), cases)
writeLines(toJSON(fixture, auto_unbox = TRUE, null = "null", digits = NA), "/out/helpers134.json")
cat(sprintf("helpers134: %s -> /out/helpers134.json (%s)\n", paste(names(cases), lengths(cases), collapse = ", "),
  R.version.string))
