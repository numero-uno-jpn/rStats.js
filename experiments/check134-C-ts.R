# check134-C-ts.R: which warnings R gives in the time series functions that rStats.js has (1.34.0, group C: warnings
# in every result). stats (arima, arima0, ar, acf, pacf, ccf, stl, decompose, HoltWinters, Box.test, StructTS, spec),
# tseries (adf.test, kpss.test, pp.test, po.test, jarque.bera.test, runs.test, terasvirta.test, white.test) and
# forecast (ets, auto.arima, forecast, ses/holt/hw, thetaf, croston, stlf, mstl, tslm, dm.test, ocsb.test, checkresiduals)
# on designed series: white-noise-like and random-walk-like series (deterministic), a constant, a line, a short
# series, a seasonal series, a series with missing values, an over-specified ARMA model.
# Output: JSON on stdout (each call's warnings, or its error). Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages({ library(forecast); library(tseries) })
out <- list(R = R.version.string, forecast = as.character(packageVersion("forecast")), tseries = as.character(packageVersion("tseries")))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ expr; list(ok = TRUE) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(unique(w))
  r
}
# deterministic series: a white-noise-like sequence (fractional parts of a quadratic), its cumulative sum, a line,
# a constant, a seasonal series, a short one, one with missing values
wn <- ((1:120) * 0.6180339887 + ((1:120)^2) * 0.0137) %% 1 - 0.5
rw <- cumsum(wn)
line <- 1:60 + 0
const <- rep(3, 40)
seas <- as.numeric(USAccDeaths)
short <- wn[1:8]
withNA <- as.numeric(LakeHuron); withNA[c(10, 30)] <- NA
out$series <- list(wn = wn, rw = rw)
S <- list(wn = wn, rw = rw, line = line, const = const, seas = seas, short = short)
res <- list()
for (nm in names(S)) {
  y <- S[[nm]]
  res[[paste("adf", nm, sep = "_")]] <- grab(adf.test(y))
  res[[paste("adfexpl", nm, sep = "_")]] <- grab(adf.test(y, alternative = "explosive"))
  res[[paste("kpss", nm, sep = "_")]] <- grab(kpss.test(y))
  res[[paste("kpssT", nm, sep = "_")]] <- grab(kpss.test(y, null = "Trend"))
  res[[paste("pp", nm, sep = "_")]] <- grab(pp.test(y))
  res[[paste("ppt", nm, sep = "_")]] <- grab(pp.test(y, type = "Z(t_alpha)"))
  res[[paste("jb", nm, sep = "_")]] <- grab(jarque.bera.test(y))
  res[[paste("ter", nm, sep = "_")]] <- grab(terasvirta.test(ts(y)))
  res[[paste("box", nm, sep = "_")]] <- grab(Box.test(y, lag = 5, type = "Ljung-Box"))
  res[[paste("acf", nm, sep = "_")]] <- grab(acf(y, plot = FALSE))
  res[[paste("pacf", nm, sep = "_")]] <- grab(pacf(y, plot = FALSE))
  res[[paste("ar", nm, sep = "_")]] <- grab(ar(y))
  res[[paste("armle", nm, sep = "_")]] <- grab(ar(y, method = "mle"))
  res[[paste("arols", nm, sep = "_")]] <- grab(ar(y, method = "ols"))
  res[[paste("arima100", nm, sep = "_")]] <- grab(arima(y, order = c(1, 0, 0)))
  res[[paste("arima212", nm, sep = "_")]] <- grab(arima(y, order = c(2, 1, 2)))
  res[[paste("arima011", nm, sep = "_")]] <- grab(arima(y, order = c(0, 1, 1)))
  res[[paste("arima0", nm, sep = "_")]] <- grab(arima0(y, order = c(1, 0, 1)))
  res[[paste("ets", nm, sep = "_")]] <- grab(ets(y))
  res[[paste("autoarima", nm, sep = "_")]] <- grab(auto.arima(y))
  res[[paste("ses", nm, sep = "_")]] <- grab(ses(y))
  res[[paste("holt", nm, sep = "_")]] <- grab(holt(y))
  res[[paste("thetaf", nm, sep = "_")]] <- grab(thetaf(y))
  res[[paste("croston", nm, sep = "_")]] <- grab(croston(y))
  res[[paste("spec", nm, sep = "_")]] <- grab(spec.pgram(y, plot = FALSE))
  res[[paste("specar", nm, sep = "_")]] <- grab(spec.ar(y, plot = FALSE))
}
res$po <- grab(po.test(cbind(rw, rw * 2 + wn)))
res$po_wn <- grab(po.test(cbind(wn, rw)))
res$runs <- grab(runs.test(factor(wn > 0)))
res$white <- grab(white.test(ts(wn)))
res$ccf <- grab(ccf(wn, rw, plot = FALSE))
for (nm in c("seas", "AirPassengers")) {
  y <- if (nm == "seas") ts(seas, frequency = 12) else AirPassengers
  res[[paste("stl", nm, sep = "_")]] <- grab(stl(y, s.window = "periodic"))
  res[[paste("stl7", nm, sep = "_")]] <- grab(stl(y, s.window = 7))
  res[[paste("decompose", nm, sep = "_")]] <- grab(decompose(y))
  res[[paste("hw", nm, sep = "_")]] <- grab(HoltWinters(y))
  res[[paste("hwmult", nm, sep = "_")]] <- grab(HoltWinters(y, seasonal = "multiplicative"))
  res[[paste("ets", nm, sep = "_")]] <- grab(ets(y))
  res[[paste("autoarima", nm, sep = "_")]] <- grab(auto.arima(y))
  res[[paste("sarima", nm, sep = "_")]] <- grab(arima(y, order = c(0, 1, 1), seasonal = c(0, 1, 1)))
  res[[paste("sarima_over", nm, sep = "_")]] <- grab(arima(y, order = c(3, 1, 3), seasonal = c(1, 1, 1)))
  res[[paste("fhw", nm, sep = "_")]] <- grab(hw(y))
  res[[paste("stlf", nm, sep = "_")]] <- grab(stlf(y))
  res[[paste("mstl", nm, sep = "_")]] <- grab(mstl(y))
  res[[paste("tslm", nm, sep = "_")]] <- grab(tslm(y ~ trend + season))
  res[[paste("ocsb", nm, sep = "_")]] <- grab(ocsb.test(y))
  res[[paste("structts", nm, sep = "_")]] <- grab(StructTS(y, type = "BSM"))
  res[[paste("checkres", nm, sep = "_")]] <- grab(capture.output(checkresiduals(ets(y), plot = FALSE)))
}
res$hw_short <- grab(HoltWinters(ts(seas[1:26], frequency = 12)))
res$hw_noseas <- grab(HoltWinters(wn, gamma = FALSE))
res$hw_exp <- grab(HoltWinters(wn, gamma = FALSE, beta = FALSE))
res$arima_na <- grab(arima(withNA, order = c(1, 0, 0)))
res$arima_na_css <- grab(arima(withNA, order = c(1, 0, 0), method = "CSS"))
res$arima_over <- grab(arima(as.numeric(LakeHuron), order = c(4, 0, 4)))
res$arima_overml <- grab(arima(as.numeric(LakeHuron), order = c(4, 0, 4), method = "ML"))
res$arima_lh_css <- grab(arima(as.numeric(lh), order = c(3, 0, 3), method = "CSS"))
res$arima_fixed <- grab(arima(as.numeric(lh), order = c(1, 0, 1), fixed = c(0.5, NA, NA), transform.pars = FALSE))
res$arima_fixed_tp <- grab(arima(as.numeric(lh), order = c(1, 0, 1), fixed = c(0.5, NA, NA)))
res$acf_na <- grab(acf(withNA, plot = FALSE, na.action = na.pass))
res$stl_short <- grab(stl(ts(seas[1:30], frequency = 12), s.window = "periodic"))
res$ets_freq52 <- grab(ets(ts(rep(seas, 1)[1:70], frequency = 52)))
res$ets_na <- grab(ets(ts(withNA)))
res$ets_mult_neg <- grab(ets(wn, model = "MNN"))
res$autoarima_na <- grab(auto.arima(ts(withNA)))
fit1 <- arima(as.numeric(lh), order = c(1, 0, 0))
res$predict_arima <- grab(predict(fit1, n.ahead = 5))
res$forecast_arima <- grab(forecast(fit1, h = 5))
res$forecast_ets <- grab(forecast(ets(as.numeric(lh)), h = 5))
res$dm <- grab(dm.test(wn[1:50], wn[51:100]))
res$dm_same <- grab(dm.test(wn[1:50], wn[1:50]))
res$tsdiag <- grab(Box.test(residuals(fit1), lag = 10, fitdf = 1))
res$cpgram <- grab(cpgram(wn))
out$res <- res
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
