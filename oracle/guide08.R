# oracle-platform: amd64
# The R results of the analysis guide's eighth chapter, "Smoothing" (docs/guide/08-smoothing.md and
# docs/ja/guide/08-smoothing.md, 1.30.0), for test/fixtures/guide08.json: every number the chapter shows, which
# test/guide08.test.ts compares with rStats.js (the data are R's cars and Nile).
library(jsonlite)
out <- list(R = R.version.string, arch = R.version$arch)
m <- function(x) unname(as.vector(x))
sp <- cars$speed; d <- cars$dist
out$cars <- list(speed = sp, dist = d)
# 1. loess
lo0 <- loess(dist ~ speed, cars)
out$lo0 <- list(enp = lo0$enp, s = lo0$s, fitted = m(fitted(lo0)), traceHat = lo0$trace.hat)
# rStats.js computes the statistics exactly (D0902): R with statistics = "exact"
lo <- loess(dist ~ speed, cars, control = loess.control(statistics = "exact"))
out$lo <- list(enp = lo$enp, s = lo$s, oneDelta = lo$one.delta, twoDelta = lo$two.delta, traceHat = lo$trace.hat, fitted = m(fitted(lo)))
pr <- predict(lo, data.frame(speed = c(5, 10, 15, 20, 25, 30)), se = TRUE)
out$loPred <- list(fit = m(pr$fit), se = m(pr$se.fit), scale = pr$residual.scale, df = pr$df)
lo1 <- loess(dist ~ speed, cars, degree = 1, control = loess.control(statistics = "exact"))
a <- anova(lo1, lo)
out$loAnova <- list(enp = c(lo1$enp, lo$enp), F = a[2, grep("^F", names(a))], p = a[2, grep("^Pr", names(a))], names = names(a))
lod <- loess(dist ~ speed, cars, control = loess.control(surface = "direct"))
out$loDirect <- m(predict(lod, data.frame(speed = c(30, 35))))
ls <- loess.smooth(sp, d, evaluation = 5)
out$loSmooth <- list(x = ls$x, y = ls$y)
# 2. smoothing splines
ss <- smooth.spline(sp, d)
out$ss <- list(df = ss$df, lambda = ss$lambda, spar = ss$spar, cvCrit = ss$cv.crit, x = ss$x, y = ss$y)
ss10 <- smooth.spline(sp, d, df = 10)
out$ss10 <- list(df = ss10$df, spar = ss10$spar, lambda = ss10$lambda)
out$ssPred <- m(predict(ss, c(5, 15, 25, 30))$y)
out$ssDeriv <- m(predict(ss, c(5, 15, 25), deriv = 1)$y)
# 3. robust smoothers of a series
nile <- as.vector(Nile)
out$nile <- nile
out$runmed <- runmed(nile, 7)
out$smooth <- m(smooth(nile))
out$smoothTw <- m(smooth(nile, twiceit = TRUE))
# 4. kernels, super smoother and isotonic regression
ks <- ksmooth(sp, d, "normal", bandwidth = 5, x.points = c(5, 10, 15, 20, 25))
out$ksmooth <- ks$y
# a fixed span: with tied x the default span "cv" differs from R (D0909)
su <- supsmu(sp, d, span = 0.3)
out$supsmu <- list(x = su$x, y = su$y)
ir <- isoreg(sp, d)
out$isoreg <- list(yf = ir$yf, iKnots = ir$iKnots, fitted = m(fitted(ir)))
writeLines(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/guide08.json")
