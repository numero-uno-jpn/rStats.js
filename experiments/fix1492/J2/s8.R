library(survival)
d <- data.frame(t=c(2,5,3,9,4,12,7,8), s=c(1,1,0,1,0,1,1,1), x=c(0,1,0,2,0,3,1,0), w=c(1,2,3,1,2,1,4,1))
f <- survreg(Surv(t,s)~x, d, weights=w)
print(residuals(f, type="deviance", weighted=TRUE) / residuals(f, type="deviance"), digits=10)
