# method CSS with a missing value in a seasonally differenced series: which differences are used
y <- c(5,9,2,7,6,11,3,9,8,NA,5,10,8,14,6,13,11,15,9,14,12,18,10,16)
f <- arima(y, order=c(0,0,0), seasonal=list(order=c(0,1,0), period=4), method="CSS")
print(f$sigma2, digits=10); print(f$residuals); print(f$nobs)
e <- (y - c(rep(NA,4), y[1:20])); print(mean(e^2, na.rm=TRUE), digits=10)
g <- arima(y, order=c(0,0,0), seasonal=list(order=c(1,0,0), period=4), method="CSS", include.mean=FALSE)
print(g$coef, digits=10); print(g$sigma2, digits=10); print(g$residuals)
s1 <- function(b) { e <- y[5:24] - b*y[1:20]; mean(e^2, na.rm=TRUE) }; print(optimize(s1, c(-2,2), tol=1e-10))
# a series beside a unit root
y60 <- c(49.198,48.379,46.591,44.355,42.462,40.173,36.232,30.835,25.336,20.081,16.845,13.607,10.686,10.506,8.966,6.916,6.249,5.802,5.555,3.546,0.981,-2.6,-7.339,-8.968,-8.867,-8.047,-7.173,-6.951,-6.75,-6.498,-5.671,-5.455,-5.391,-6.561,-7.155,-7.677,-8.251,-7.608,-5.909,-2.786,0.226,1.936,5.202,9.238,13.588,18.295,24.832,32.057,40.045,48.54,57.213,65.386,74.907,85.336,96.636,106.17,114.745,121.395,129.068,136.416)
for (m in c("ML","CSS-ML")) { f <- arima(y60, order=c(1,1,0), method=m); cat(m, format(f$coef, digits=12), f$loglik, f$nobs, sqrt(diag(f$var.coef)), "\n") }
d1 <- arima(diff(y60), order=c(1,0,0), include.mean=FALSE, method="ML"); cat("differences", format(d1$coef, digits=12), d1$loglik, "\n")
# loess: a cluster of doses 1e-6 wide, and two clusters 300 widths apart
x <- c(1+(0:9)*1e-7, 2+(0:9)*1e-7, 3+(0:9)*1e-7); yy <- 20+3*round(x)+c(.3,-.2,.1,-.4,.25,-.05,.2,-.3,.15,-.1)
for (s in c("interpolate","direct")) print(predict(loess(yy~x, span=.4, degree=1, control=loess.control(surface=s)), data.frame(x=c(1.2,1.5,1.8,2.5))))
x[1:10] <- 0.3; x[2*(1:5)] <- 0.1+0.2; x[11:20] <- .4; x[21:30] <- .5; yy <- 20+30*x+c(.3,-.2,.1,-.4,.25,-.05,.2,-.3,.15,-.1)
print(predict(loess(yy~x, span=.4, degree=1), data.frame(x=c(.32,.35,.38,.45))))
