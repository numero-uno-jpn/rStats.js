# 1.35.1 P2k probe 2 (UNRESOLVED-ts-8): forecast's auto.arima "subscript out of bounds" (fuzz1351-timeseries-fcarima:
# every such case had nmodels 0 or 2 with the stepwise search, but not every case with them failed) and "No suitable
# ARIMA model found" (short series with regressors, or seasonal differences of a trend regressor). A: nmodels 0 to 6
# on a seasonal series (40 values, frequency 4), the same values non-seasonal, with max.p 0, max.q 0 or max.order 0,
# and their first 4 or 5 values (frequency 1 and 0.5). B: 5 to 8 values with two regressors (a trend and a fixed
# sample) under each ic. C: a trend regressor with d 2 or D 1 and 2. Each line: the label, then the model (arma), the
# coefficient names, the criterion values (aic, aicc, bic), or R's error.
x <- c(21.172, 22.517, 20.106, 18.873, 21.649, 22.778, 19.761, 18.299, 21.026, 23.006, 20.468, 18.652, 20.437, 22.381,
  19.918, 17.716, 20.884, 22.663, 20.231, 18.988, 21.592, 23.389, 20.879, 19.204, 21.453, 22.512, 19.738, 18.477, 20.703,
  22.893, 20.615, 18.882, 21.299, 23.172, 20.152, 18.517, 20.926, 22.718, 20.433, 19.011)
u <- c(0.31, -1.2, 0.84, 0.05, -0.47, 1.36, -0.92, 0.18, 0.63, -0.29)
show <- function(label, y, args) {
  r <- tryCatch(suppressWarnings({
    f <- do.call(forecast::auto.arima, c(list(y), args))
    paste("arma", paste(f$arma, collapse = " "), "coef", paste(names(f$coef), collapse = " "), "ic", signif(f$aic, 8), signif(f$aicc, 8), signif(f$bic, 8))
  }), error = function(e) paste("error:", conditionMessage(e)))
  cat(label, ":", r, "\n")
}
series <- list(S = ts(x, frequency = 4), N = ts(x), N4 = ts(x[1:4]), N5 = ts(x[1:5]), H4 = ts(x[1:4], frequency = 0.5),
  H40 = ts(x, frequency = 0.5))
for (s in names(series)) for (nm in 0:6) {
  show(paste("A", s, "nmodels", nm), series[[s]], list(nmodels = nm))
  if (s == "N") {
    show(paste("A N max.p 0 nmodels", nm), series[[s]], list(nmodels = nm, max.p = 0))
    show(paste("A N max.q 0 nmodels", nm), series[[s]], list(nmodels = nm, max.q = 0))
    show(paste("A N max.order 0 nmodels", nm), series[[s]], list(nmodels = nm, max.order = 0))
    show(paste("A N start.p 0 start.q 0 nmodels", nm), series[[s]], list(nmodels = nm, start.p = 0, start.q = 0))
    show(paste("A N allowmean FALSE nmodels", nm), series[[s]], list(nmodels = nm, allowmean = FALSE))
  }
}
for (n in 5:8) for (ic in c("aicc", "aic", "bic")) {
  xr <- cbind(xreg1 = seq_len(n) / n, xreg2 = u[seq_len(n)])
  show(paste("B n", n, "ic", ic, "xreg 2"), ts(x[seq_len(n)]), list(ic = ic, xreg = xr))
  show(paste("B n", n, "ic", ic, "xreg 1"), ts(x[seq_len(n)]), list(ic = ic, xreg = xr[, 1, drop = FALSE]))
  show(paste("B n", n, "ic", ic, "no xreg"), ts(x[seq_len(n)]), list(ic = ic))
}
tr <- cbind(xreg = seq_len(40) / 40)
for (dd in list(c(2, 0), c(0, 1), c(0, 2), c(1, 1))) {
  show(paste("C S d", dd[1], "D", dd[2], "xreg trend"), series$S, list(d = dd[1], D = dd[2], xreg = tr))
  show(paste("C S d", dd[1], "D", dd[2], "no xreg"), series$S, list(d = dd[1], D = dd[2]))
}
