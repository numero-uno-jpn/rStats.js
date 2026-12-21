# 1.34.0 X3 (experiments/check134-X3-log.md): time series functions on degenerate data: a constant series, a series with
# one value apart, an exact linear trend, one, two and three observations, all zeros (intermittent demand). acf, pacf,
# arima, decompose, HoltWinters, ets, stl, adf/kpss/pp tests, Box.test, jarque.bera.test, naive, ses, meanf, thetaf,
# croston, ar, StructTS, tsclean, ndiffs, findfrequency, spec.pgram. Each call records R's value, its warnings, or its
# error (with a time limit of 60 s; progress on stderr). One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(forecast); library(tseries) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
cst <- rep(3, 24)
spike <- replace(rep(3, 24), 10, 5)
lin <- 1:24 + 0.5
zeros <- rep(0, 24)
series <- list(const = cst, spike = spike, linear = lin)
out <- list(version = R.version.string)
tsv <- function(t) list(statistic = unname(t$statistic), parameter = unname(t$parameter), p = unname(t$p.value))
for (nm in names(series)) {
  message(nm)
  x <- series[[nm]]
  xs <- ts(x, frequency = 4)
  out[[nm]] <- list(
    acf = run(unname(as.vector(acf(x, lag.max = 5, plot = FALSE)$acf))),
    pacf = run(unname(as.vector(pacf(x, lag.max = 5, plot = FALSE)$acf))),
    arima100 = run({ f <- arima(x, order = c(1, 0, 0)); list(coef = unname(coef(f)), sigma2 = f$sigma2, loglik = f$loglik) }),
    arima010 = run({ f <- arima(x, order = c(0, 1, 0)); list(sigma2 = f$sigma2, loglik = f$loglik) }),
    arima011 = run({ f <- arima(x, order = c(0, 1, 1)); list(coef = unname(coef(f)), sigma2 = f$sigma2, loglik = f$loglik) }),
    decompose = run({ d <- decompose(xs); list(seasonal = as.vector(d$seasonal), trend = as.vector(d$trend), figure = d$figure) }),
    decompose_mult = run({ d <- decompose(xs, type = "multiplicative"); list(figure = d$figure) }),
    hw_level = run({ h <- HoltWinters(x, beta = FALSE, gamma = FALSE); list(alpha = unname(h$alpha), SSE = h$SSE, coef = unname(h$coefficients)) }),
    hw_trend = run({ h <- HoltWinters(x, gamma = FALSE); list(alpha = unname(h$alpha), beta = unname(h$beta), SSE = h$SSE, coef = unname(h$coefficients)) }),
    hw_seasonal = run({ h <- HoltWinters(xs); list(alpha = unname(h$alpha), beta = unname(h$beta), gamma = unname(h$gamma), SSE = h$SSE) }),
    ets_ann = run({ f <- ets(x, model = "ANN"); list(par = unname(f$par), loglik = f$loglik, mse = f$mse) }),
    stl = run({ s <- stl(xs, s.window = "periodic"); list(seasonal = as.vector(s$time.series[, 1]), trend = as.vector(s$time.series[, 2])) }),
    stl_robust = run({ s <- stl(xs, s.window = 7, robust = TRUE); list(seasonal = as.vector(s$time.series[, 1]), trend = as.vector(s$time.series[, 2]), weights = s$weights) }),
    adf = run(tsv(adf.test(x))),
    kpss = run(tsv(kpss.test(x))),
    pp = run(tsv(pp.test(x))),
    box = run(tsv(Box.test(x, lag = 3, type = "Ljung-Box"))),
    jb = run(tsv(jarque.bera.test(x))),
    ses = run({ f <- ses(x, h = 2); list(mean = as.vector(f$mean), lower = as.vector(f$lower), upper = as.vector(f$upper)) }),
    thetaf = run({ f <- thetaf(x, h = 2); list(mean = as.vector(f$mean), lower = as.vector(f$lower), upper = as.vector(f$upper)) }),
    ar = run({ a <- ar(x, order.max = 3); list(order = a$order, ar = unname(a$ar), var = a$var.pred) }),
    ar_burg = run({ a <- ar(x, order.max = 3, method = "burg"); list(order = a$order, ar = unname(a$ar), var = a$var.pred) }),
    structts = run({ f <- StructTS(x, type = "level"); list(coef = unname(f$coef), loglik = f$loglik) }),
    tsclean = run(as.vector(tsclean(x))),
    ndiffs = run(ndiffs(x)),
    findfrequency = run(findfrequency(x)),
    spec = run({ s <- spec.pgram(x, taper = 0.1, plot = FALSE); list(spec = s$spec[1:4]) }))
}
message("short")
out$short <- list(
  naive1 = run({ f <- naive(5, h = 2); list(mean = as.vector(f$mean), lower = as.vector(f$lower), upper = as.vector(f$upper)) }),
  meanf1 = run({ f <- meanf(5, h = 2); list(mean = as.vector(f$mean), lower = as.vector(f$lower), upper = as.vector(f$upper)) }),
  naive2 = run({ f <- naive(c(5, 6), h = 2); list(mean = as.vector(f$mean), lower = as.vector(f$lower), upper = as.vector(f$upper)) }),
  meanf2 = run({ f <- meanf(c(5, 6), h = 2); list(mean = as.vector(f$mean), lower = as.vector(f$lower), upper = as.vector(f$upper)) }),
  ses3 = run({ f <- ses(c(5, 6, 4), h = 2); list(mean = as.vector(f$mean)) }),
  acf2 = run(unname(as.vector(acf(c(1, 2), lag.max = 1, plot = FALSE)$acf))),
  acf1 = run(unname(as.vector(acf(5, lag.max = 0, plot = FALSE)$acf))),
  arima3 = run({ f <- arima(c(1, 3, 2), order = c(1, 0, 0)); list(coef = unname(coef(f)), sigma2 = f$sigma2) }),
  box3 = run(tsv(Box.test(c(1, 3, 2), lag = 1))),
  jb3 = run(tsv(jarque.bera.test(c(1, 3, 2)))),
  croston0 = run({ f <- croston(zeros, h = 2); list(mean = as.vector(f$mean)) }),
  croston1 = run({ f <- croston(replace(zeros, 5, 2), h = 2); list(mean = as.vector(f$mean)) }),
  ar3 = run({ a <- ar(c(1, 3, 2), order.max = 1, aic = FALSE); list(order = a$order, ar = unname(a$ar), var = a$var.pred) }))
cat(toJSON(out, auto_unbox = TRUE, null = "null", digits = NA), "\n")
