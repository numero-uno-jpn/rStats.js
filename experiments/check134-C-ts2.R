# check134-C-ts2.R: follow-up of check134-C-ts (1.34.0, group C). The values behind the warnings found there: the KPSS
# test on a constant and on a line (its "essentially perfect fit" warning instead of the p-value's), adf.test on a line,
# when arima warns that fixed AR parameters turn transform.pars off (CSS, seasonal AR, transform.pars = FALSE), when ets
# warns about a frequency above 24 (by model), and what ets's "missing value deleted" warning counts.
library(jsonlite)
suppressPackageStartupMessages({ library(forecast); library(tseries) })
out <- list(R = R.version.string, forecast = as.character(packageVersion("forecast")), tseries = as.character(packageVersion("tseries")))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers(expr, warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
                error = function(e) list(error = conditionMessage(e)))
  if (!is.list(r)) r <- list(value = r)
  r$warnings <- I(unique(w))
  r
}
ht <- function(t) list(statistic = unname(t$statistic), p = t$p.value, parameter = unname(t$parameter))
line <- 1:60 + 0
res <- list()
res$kpss_const <- grab(ht(kpss.test(rep(3, 40))))
res$kpssT_const <- grab(ht(kpss.test(rep(3, 40), null = "Trend")))
res$kpss_const0 <- grab(ht(kpss.test(rep(0, 40))))
res$kpssT_line <- grab(ht(kpss.test(line, null = "Trend")))
res$kpssT_line_noise <- grab(ht(kpss.test(line + 1e-9 * sin(1:60), null = "Trend")))
res$kpssT_line_noise2 <- grab(ht(kpss.test(line + 1e-6 * sin(1:60), null = "Trend")))
res$kpss_line <- grab(ht(kpss.test(line)))
res$adf_line <- grab(ht(adf.test(line)))
res$adf_const <- grab(ht(adf.test(rep(3, 40))))
lh0 <- as.numeric(lh)
res$arima_fixed_css <- grab(coef(arima(lh0, order = c(1, 0, 1), fixed = c(0.5, NA, NA), method = "CSS")))
res$arima_fixed_ml <- grab(coef(arima(lh0, order = c(1, 0, 1), fixed = c(0.5, NA, NA), method = "ML")))
res$arima_fixed_ma <- grab(coef(arima(lh0, order = c(1, 0, 1), fixed = c(NA, 0.2, NA))))
res$arima_fixed_mean <- grab(coef(arima(lh0, order = c(1, 0, 1), fixed = c(NA, NA, 2.4))))
res$arima_fixed_sar <- grab(coef(arima(ts(lh0, frequency = 4), order = c(1, 0, 0), seasonal = c(1, 0, 0), fixed = c(NA, 0.1, NA))))
y52 <- ts(as.numeric(USAccDeaths)[1:70], frequency = 52)
for (m in c("ZZZ", "ANN", "AAN", "ZZN", "ANA")) res[[paste("ets52", m, sep = "_")]] <- grab(ets(y52, model = m)$method)
res$ets52_hw <- grab(as.numeric(hw(y52)$mean[1]))
res$ets25 <- grab(ets(ts(as.numeric(USAccDeaths)[1:70], frequency = 25))$method)
res$ets24 <- grab(ets(ts(as.numeric(USAccDeaths)[1:70], frequency = 24))$method)
w <- as.numeric(LakeHuron)
f <- function(x) { e <- ets(ts(x)); list(method = e$method, n = length(e$x), nobs = e$nobs, loglik = e$loglik) }
res$ets_na1 <- grab(f(replace(w, 10, NA)))
res$ets_na2 <- grab(f(replace(w, c(10, 30), NA)))
res$ets_na_start <- grab(f(replace(w, 1, NA)))
res$ets_na_end <- grab(f(replace(w, 98, NA)))
res$ets_na_two_end <- grab(f(replace(w, c(97, 98), NA)))
res$ets_na_three <- grab(f(replace(w, c(10, 30, 50), NA)))
res$ets_na_ANN <- grab(list(method = ets(ts(replace(w, c(10, 30), NA)), model = "ANN")$method))
out$res <- res
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
