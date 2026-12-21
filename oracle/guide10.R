# oracle-platform: amd64
# The R results of the analysis guide's tenth chapter, "Spectra and state-space models" (docs/guide/10-spectra-state-space.md
# and its Japanese version, 1.32.0), for test/fixtures/guide10.json: every number the chapter shows, which
# test/guide10.test.ts compares with rStats.js (the data are R's ldeaths, lh and Nile).
library(jsonlite)
out <- list(R = R.version.string, arch = R.version$arch)
m <- function(x) unname(as.vector(x))
# 1. the periodogram and smoothed spectra of monthly deaths
ld <- as.vector(ldeaths)
out$ldeaths <- ld
sp <- spec.pgram(ldeaths, spans = c(3, 3), plot = FALSE)
out$pgram <- list(freq = m(sp$freq), spec = m(sp$spec), df = sp$df, bandwidth = sp$bandwidth, peak = sp$freq[which.max(sp$spec)])
sa <- spectrum(ldeaths, method = "ar", plot = FALSE)
out$ar <- list(order = sa$method, spec1 = m(sa$spec)[1:5], freq1 = m(sa$freq)[1:5], peak = sa$freq[which.max(sa$spec)])
raw <- spec.pgram(ldeaths, taper = 0, detrend = FALSE, plot = FALSE)
f <- fft(ld - mean(ld))
out$fftCheck <- list(raw6 = m(raw$spec)[6], fft6 = Mod(f[7])^2 / length(ld) / 12)
# 2. is a series white noise? the cumulative periodogram of lh
lhv <- as.vector(lh)
out$lh <- lhv
cp <- (function(x) { x <- x - mean(x); n <- length(x); y <- Mod(fft(spec.taper(x, 0.1)))^2 / n; y[1] <- 0
  # (1.44.4: the Nyquist ordinate left out for an even n, rStats.js's rule; R's cpgram drops the last ordinate when
  # their number is even, which for lh (n = 48) keeps the Nyquist: 25 points, m = 24, crit 0.269)
  nm <- floor(n / 2) + 1; if (n %% 2 == 0) nm <- nm - 1; yk <- y[1:nm]; list(cum = cumsum(yk) / sum(yk), mm = nm - 1) })(lhv)
crit <- 1.358 / (sqrt(cp$mm) + 0.12 + 0.11 / sqrt(cp$mm))
out$cpgram <- list(cum = cp$cum, crit = crit, dev = max(abs(cp$cum - (0:cp$mm) / cp$mm)))
# 3. ARMA tools
out$armaAcf <- m(ARMAacf(ar = c(1.5, -0.75), lag.max = 8))
out$armaPacf <- m(ARMAacf(ar = c(1.5, -0.75), lag.max = 4, pacf = TRUE))
out$armaToMa <- ARMAtoMA(ar = c(1.5, -0.75), ma = 0.4, lag.max = 6)
out$acf2AR <- m(acf2AR(ARMAacf(ar = c(1.5, -0.75), lag.max = 3))[2, ])
set.seed(123)
out$arimaSim <- m(arima.sim(list(ar = c(1.5, -0.75)), n = 6))
# 4. a local level model of the Nile
nile <- as.vector(Nile)
out$nile <- nile
fit <- StructTS(Nile, type = "level")
out$struct <- list(coef = m(fit$coef), loglik = fit$loglik, level = m(fitted(fit))[c(1, 28, 29, 100)])
sm <- tsSmooth(fit)
out$smooth <- m(sm)[c(1, 28, 29, 100)]
fc <- KalmanForecast(3, fit$model)
out$forecast <- list(pred = fc$pred, var = fc$var)
td <- Box.test(residuals(fit), lag = 10, type = "Ljung-Box")
out$box <- c(unname(td$statistic), td$p.value)
writeLines(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/guide10.json")
