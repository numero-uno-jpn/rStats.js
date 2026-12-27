y <- c(5.6,5.7,10.4,7.1,9.8,9.1,6.3,5,3.1,3.2,5.5,6.9,8.8,3.4,5.1,7.7,8.7,7.6,9,7.5,5.8,7.3,6.4,9.2,11.8,10.2)
for (m in c(20,50,100,200,1000)) { f <- arima(y, order=c(2,0,2), method="CSS", optim.control=list(maxit=m)); cat(m, f$code, format(c(coef(f), f$sigma2), digits=9), "\n") }
print(f$var.coef)
for (s in 1:4) { st <- list(c(.1,.1,.1,.1,7),c(-.5,.1,1,.3,7),c(.5,-.3,-.2,.1,7),c(-.68,.12,1.7,.53,7.97))[[s]]; f <- tryCatch(arima(y, order=c(2,0,2), method="CSS", init=st, optim.control=list(maxit=2000)), error=function(e) NULL); if (!is.null(f)) cat("init", s, f$code, format(c(coef(f), f$sigma2), digits=9), "\n") }
