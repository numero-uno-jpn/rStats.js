library(survival)
x1 <- c(1000004.14,1000004.89,1000005.87,1000004.57,1000005.87,1000006.46,1000004.35,1000005.67,1000006.57,1000004.84,1000004.83,1000004.3,1000004.13,1000004.05,1000006.69,1000003.31,1000006.78,1000003.2,1000004.38,1000004.73,1000002.44,1000005.35,1000005.08,1000006)
d <- data.frame(x1, g=c("unknown","unknown","no","other","other","other","other","other","other","other","other","other","other","other","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes"), time=c(4.9,1.9,.45,13,6.6,4.6,.48,2.3,.76,12,3.4,9.8,10,6.1,4.5,2.4,3.2,3.4,2.3,2.6,3.1,1.3,7.5,3.3), status=c(1,0,1,1,1,0,0,0,1,0,1,1,0,1,1,1,1,0,1,1,1,1,1,1))
d$z <- (x1-1000005)*(x1+1000005)/1e6
print(cox.zph(coxph(Surv(time,status) ~ g + I(x1^2), d))$table, digits=10); print(cox.zph(coxph(Surv(time,status) ~ g + z, d))$table, digits=10)
c <- data.frame(x1=c(44.5,52.3,49.2,64.6,58,51.9,49.5), g=c("C","B","A","B","C","B","A"), status=c(1,1,1,1,0,1,1), time=c(42,80,240,130,97,120,130))
f <- coxph(Surv(time,status) ~ poly(x1,2) + g, c); print(f); print(summary(survfit(f, newdata=data.frame(x1=51,g="C"))))
