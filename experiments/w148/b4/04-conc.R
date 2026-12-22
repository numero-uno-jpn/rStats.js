suppressPackageStartupMessages(library(survival))
# tiny hand-made data: ties in time, ties in x, censoring
d <- data.frame(t = c(1,2,2,3,3,4,5,6), s = c(1,1,0,1,1,0,1,1), x = c(5,3,3,4,6,2,2,1))
for (rev in c(FALSE, TRUE)) {
  cc <- concordance(Surv(t, s) ~ x, data = d, reverse = rev)
  cat("reverse", rev, "\n"); print(cc$count); print(cc$concordance); print(cc$var); print(cc$cvar)
  print(names(cc))
}
set.seed(3); d$w <- c(1,2,1,3,1,2,1,2)
cw <- concordance(Surv(t, s) ~ x, data = d, weights = w); print(cw$count); print(cw$concordance); print(cw$var)
d$g <- c(1,1,1,1,2,2,2,2)
cs <- concordance(Surv(t, s) ~ x + strata(g), data = d); print(cs$count); print(cs$concordance); print(cs$var)
lu <- na.omit(lung[1:60, c("time","status","age","sex")]); lu$time <- round(lu$time/20)
f <- coxph(Surv(time, status) ~ age + sex, data = lu)
cf <- concordance(f); print(cf$count); print(cf$concordance); print(cf$var); print(f$concordance)
cg <- concordance(Surv(time, status) ~ age, data = lu); print(cg$count); print(cg$var)
c1 <- concordance(Surv(time, status) ~ age, data = lu, ymin = 3, ymax = 12); print(cg$concordance); print(c1$concordance)
c2 <- concordance(Surv(time, status) ~ age, data = lu, timewt = "S"); print(c2$concordance); print(c2$var)
