d <- data.frame(x=c(9.1,.6,1.7,6.2,1.4,9,1.8,1.4,6.2,6.4,8.2,5,5.8,8.8,8.7,4.1,2.7,7.4,8.7,5.6), y=c(32.8,2.4,4.7,7.5,4.5,8,4.7,4.1,7.6,7.7,7.9,6.9,7.4,8.5,8.1,6.6,5.7,7.6,8.2,7.2))
f <- nls(y ~ a*x/(b+x), d, start=list(a=10,b=2)); print(coef(f), digits=12); print(deviance(f), digits=14); print(f$convInfo$finIter); print(f$convInfo$finTol)
d <- data.frame(x=c(8.9,8.9,8.9,8,9.8,8.5,7.2,9.2), y=c(32.75,8.152,8.071,7.823,8.331,8.224,7.564,8.165))
f <- nls(y ~ a*x/(b+x), d, start=list(a=7,b=2.8)); print(coef(f), digits=12); print(deviance(f), digits=14); print(f$convInfo$finIter); print(f$convInfo$finTol)
