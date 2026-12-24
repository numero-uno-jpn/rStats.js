suppressMessages(library(survival))
time <- c(1,2,2,2,3,4,4,5,6,6,7,8); status <- c(1,1,1,0,1,1,0,1,1,1,0,1); w <- c(2,1,3,1,1,2,1,1,1,2,1,1)
for (ct in 1:2) {
  f <- survfit(Surv(time,status) ~ 1, weights=w, robust=TRUE, ctype=ct)
  cat("ctype", ct, "logse", f$logse, "\n")
  print(cbind(surv=f$surv, std.err=f$std.err, std.chaz=f$std.chaz, lower=f$lower, upper=f$upper), digits=8)
}
