# 1.35.1 P2f (group fcutil): designed inputs for the kinds of the first comparison of
# experiments/fuzz1351-timeseries-fcutil.R (public calls only): InvBoxCox's missing values, the forecasts of a series
# ending in a missing value, h below 1 and fractional, snaive and seasonaldummy at frequencies below 1 and starts of 0,
# fourier's h of 0, accuracy's columns, BoxCox.lambda of short series, CV of few observations, tsCV's h, the calendar
# functions in early years
show <- function(label, expr) {
  w <- character(0)
  r <- withCallingHandlers(
    tryCatch(paste(format(expr, digits = 15), collapse = " "), error = function(e) paste("error:", conditionMessage(e))),
    warning = function(cond) { w <<- c(w, conditionMessage(cond)); invokeRestart("muffleWarning") })
  cat(label, ":", r, if (length(w) > 0) paste("[warnings:", paste(unique(w), collapse = " | "), "]") else "", "\n")
}
z <- c(-3, -2, -1.5, -1, -0.5, 0, 0.5, 1, 2, 3)
for (lam in c(-1, -0.5, 0.5, 1, 1.5, 2)) {
  show(paste("InvBoxCox lambda", lam), forecast::InvBoxCox(z, lam))
  show(paste("InvBoxCox lambda", lam, "biasadj fvar 0.5"), forecast::InvBoxCox(z, lam, biasadj = TRUE, fvar = 0.5))
}
show("InvBoxCox lambda 0 biasadj fvar 0.5", forecast::InvBoxCox(z, 0, biasadj = TRUE, fvar = 0.5))
show("InvBoxCox lambda 0.5 biasadj no fvar", forecast::InvBoxCox(z, 0.5, biasadj = TRUE))
show("InvBoxCox lambda 0.5 biasadj FALSE fvar", forecast::InvBoxCox(z, 0.5, biasadj = FALSE, fvar = 0.5))

f <- forecast::naive(c(1, 2, NA), h = 2)
show("naive 1 2 NA mean", f$mean); show("naive 1 2 NA lower", f$lower)
f <- forecast::rwf(c(1, 3, NA), drift = TRUE, h = 2)
show("rwf drift 1 3 NA mean", f$mean); show("rwf drift 1 3 NA lower", f$lower)
f <- forecast::rwf(c(1, 3, 4, NA, NA), drift = TRUE, h = 2)
show("rwf drift 1 3 4 NA NA mean", f$mean); show("rwf drift 1 3 4 NA NA lower", f$lower)
f <- forecast::rwf(c(1, 3, 4, NA, NA), h = 2)
show("rwf 1 3 4 NA NA mean", f$mean); show("rwf 1 3 4 NA NA lower", f$lower)
f <- forecast::snaive(ts(c(1, 2, 3, 4, 5, NA, 7, NA), frequency = 4), h = 6)
show("snaive m 4 NA at 6 and 8 mean", f$mean); show("snaive m 4 NA at 6 and 8 lower", f$lower)
for (h in c(-1, 0, 0.5, 1.5, 2.5)) {
  show(paste("naive h", h, "mean"), forecast::naive(c(1, 2, 4), h = h)$mean)
  show(paste("meanf h", h, "mean"), forecast::meanf(c(1, 2, 4), h = h)$mean)
  show(paste("rwf drift h", h, "lower"), forecast::rwf(c(1, 2, 4), drift = TRUE, h = h)$lower)
  show(paste("snaive m 2 h", h, "mean"), forecast::snaive(ts(c(1, 2, 4, 5), frequency = 2), h = h)$mean)
  show(paste("tsCV rw h", h), forecast::tsCV(c(1, 2, 4, 5), function(x, h) forecast::rwf(x, h = h), h = h))
}
for (fr in c(0.5, 1.5, 2.5)) {
  f <- forecast::snaive(ts(c(1, 2, 4, 5, 3, 6), frequency = fr))
  show(paste("snaive frequency", fr, "mean"), f$mean); show(paste("snaive frequency", fr, "lower"), f$lower)
}
show("snaive vector mean", forecast::snaive(c(1, 2, 4, 5))$mean)

show("seasonaldummy m 4 start c(1, 0) n 5", forecast::seasonaldummy(ts(1:5, frequency = 4, start = c(1, 0))))
show("seasonaldummy m 4 start c(1, 0) tsp", tsp(ts(1:5, frequency = 4, start = c(1, 0))))
show("seasonaldummy m 12 start c(1, 3) n 1", forecast::seasonaldummy(ts(1, frequency = 12, start = c(1, 3))))
show("seasonaldummy m 12 start c(1, 3) n 1 dim", dim(forecast::seasonaldummy(ts(1, frequency = 12, start = c(1, 3)))))
show("seasonaldummy m 12 n 2 dim", dim(forecast::seasonaldummy(ts(1:2, frequency = 12))))
show("seasonaldummy m 4 n 1 h 2", forecast::seasonaldummy(ts(1, frequency = 4), h = 2))
show("seasonaldummy m 4 n 5 h 0", forecast::seasonaldummy(ts(1:5, frequency = 4), h = 0))
show("seasonaldummy m 4 n 5 h 0.5", forecast::seasonaldummy(ts(1:5, frequency = 4), h = 0.5))
show("seasonaldummy m 4 n 5 h 1.5", forecast::seasonaldummy(ts(1:5, frequency = 4), h = 1.5))
show("seasonaldummy m 2.5 n 5", forecast::seasonaldummy(ts(1:5, frequency = 2.5)))
show("seasonaldummy m 0.5 n 5", forecast::seasonaldummy(ts(1:5, frequency = 0.5)))
show("fourier m 12 n 5 K 2 h 0 dim", dim(forecast::fourier(ts(1:5, frequency = 12), K = 2, h = 0)))
show("fourier m 12 n 5 K 2 h 0", forecast::fourier(ts(1:5, frequency = 12), K = 2, h = 0))
show("fourier m 12 n 5 K 2 h 1", forecast::fourier(ts(1:5, frequency = 12), K = 2, h = 1))
show("fourier m 12 n 5 K 2 h 0.5", forecast::fourier(ts(1:5, frequency = 12), K = 2, h = 0.5))
show("fourier m 12 n 5 K 2 h 1.5 dim", dim(forecast::fourier(ts(1:5, frequency = 12), K = 2, h = 1.5)))
show("fourier m 12 n 5 K 2 h -1 dim", dim(forecast::fourier(ts(1:5, frequency = 12), K = 2, h = -1)))
show("fourier m 12 n 5 K 1.5 dim", dim(forecast::fourier(ts(1:5, frequency = 12), K = 1.5)))
show("fourier m 12 n 5 K 0.5", forecast::fourier(ts(1:5, frequency = 12), K = 0.5))
show("fourier m 12 n 5 K -1", forecast::fourier(ts(1:5, frequency = 12), K = -1))
show("fourier m 1 n 5 K 1", forecast::fourier(ts(1:5), K = 1))
show("fourier m 2.5 n 5 K 1", forecast::fourier(ts(1:5, frequency = 2.5), K = 1))

set.seed(1351301)
y <- round(20 + rnorm(13), 3)
tr <- y[1:8]; te <- y[9:13]
fc <- forecast::meanf(tr, h = 5)
show("accuracy numeric test colnames", colnames(forecast::accuracy(fc, te)))
show("accuracy numeric test", forecast::accuracy(fc, te))
show("accuracy ts test colnames", colnames(forecast::accuracy(fc, ts(te, start = 9))))
show("accuracy ts test", forecast::accuracy(fc, ts(te, start = 9)))
show("accuracy no test colnames", colnames(forecast::accuracy(fc)))
for (fr in c(0.5, 1, 1.5, 2, 2.5)) {
  fcm <- forecast::meanf(ts(tr, frequency = fr), h = 5)
  show(paste("accuracy frequency", fr, "MASE"), forecast::accuracy(fcm)[, "MASE"])
}
show("mean abs diff lag 1", mean(abs(diff(tr))))
show("mean abs diff lag 2", mean(abs(diff(tr, lag = 2))))

show("BoxCox.lambda NA x 4 lower -1", forecast::BoxCox.lambda(c(NA, NA, NA, NA), lower = -1))
show("BoxCox.lambda NA x 4 loglik", forecast::BoxCox.lambda(c(NA, NA, NA, NA), method = "loglik"))
show("BoxCox.lambda NA x 2", forecast::BoxCox.lambda(c(NA, NA)))
show("BoxCox.lambda 3 NA NA", forecast::BoxCox.lambda(c(3, NA, NA)))
show("BoxCox.lambda 3 NA NA 5", forecast::BoxCox.lambda(c(3, NA, NA, 5)))
show("BoxCox.lambda 3 NA 4 5", forecast::BoxCox.lambda(c(3, NA, 4, 5)))
show("BoxCox.lambda m 4 n 8", forecast::BoxCox.lambda(ts(c(3, 4, 2, 5, 3, 6, 2, 7), frequency = 4)))
show("BoxCox.lambda m 4 n 9", forecast::BoxCox.lambda(ts(c(3, 4, 2, 5, 3, 6, 2, 7, 4), frequency = 4)))
show("BoxCox.lambda m 0.5 n 3", forecast::BoxCox.lambda(ts(c(3, 4, 2), frequency = 0.5)))
show("BoxCox.lambda m 0.5 n 6", forecast::BoxCox.lambda(ts(c(3, 4, 2, 5, 3, 6), frequency = 0.5)))
show("BoxCox.lambda m 0.5 n 6 loglik", forecast::BoxCox.lambda(ts(c(3, 4, 2, 5, 3, 6), frequency = 0.5), method = "loglik"))
show("BoxCox.lambda lower 0.5 upper -1", forecast::BoxCox.lambda(c(3, 4, 2, 5, 3, 6, 2, 7), lower = 0.5, upper = -1))
show("BoxCox.lambda lower 1 upper 1", forecast::BoxCox.lambda(c(3, 4, 2, 5, 3, 6, 2, 7), lower = 1, upper = 1))
show("BoxCox.lambda loglik lower 1 upper 1", forecast::BoxCox.lambda(c(3, 4, 2, 5, 3, 6, 2, 7), method = "loglik", lower = 1, upper = 1))
show("BoxCox.lambda loglik lower 2 upper 0.5", forecast::BoxCox.lambda(c(3, 4, 2, 5, 3, 6, 2, 7), method = "loglik", lower = 2, upper = 0.5))

X1 <- matrix(c(-1.133, 1.004), 1, 2)
show("CV n 1 p 2", forecast::CV(stats::lm(c(5) ~ X1)))
X2 <- matrix(c(-1.133, 1.004, 0.3, 0.7), 2, 2)
show("CV n 2 p 2", forecast::CV(stats::lm(c(5, 6) ~ X2)))
X3 <- matrix(c(-1.133, 1.004, 0.3, 0.7, 0.2, -0.4), 3, 2)
show("CV n 3 p 2", forecast::CV(stats::lm(c(5, 6, 4) ~ X3)))
X4 <- matrix(c(-1.133, 1.004, 0.3, 0.7, 0.2, -0.4, 1.1, 0.5), 4, 2)
show("CV n 4 p 2", forecast::CV(stats::lm(c(5, 6, 4, 7) ~ X4)))
X5 <- matrix(c(-1.133, 1.004, 0.3, 0.7, 0.2), 5, 1)
show("CV n 5 p 1 constant y", forecast::CV(stats::lm(c(5, 5, 5, 5, 5) ~ X5)))
show("CV n 5 p 1 y 1 NA", forecast::CV(stats::lm(c(5, NA, 4, 7, 6) ~ X5)))

for (yr in c(1, 2, 99, 100, 999, 1000, 1899, 1900)) {
  show(paste("easter year", yr), forecast::easter(ts(1:4, start = c(yr, 3), frequency = 12)))
  show(paste("bizdays year", yr), forecast::bizdays(ts(1:4, start = c(yr, 3), frequency = 12)))
  show(paste("monthdays year", yr), forecast::monthdays(ts(1:4, start = c(yr, 1), frequency = 12)))
}
