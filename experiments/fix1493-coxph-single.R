library(survival)
d <- data.frame(time = c(1,2,3,4,5,6,7,8,9,10,11,12), status = c(1,1,0,1,1,0,1,1,1,0,1,1), g = c("b", rep("a", 11)), x = c(1,3,2,5,4,2,6,3,1,4,2,5))
for (ties in c("efron", "breslow")) {
m <- coxph(Surv(time, status) ~ x + g, data = d, ties = ties)
print(coef(m), digits = 12); print(m$loglik, digits = 12); print(m$iter)
for (k in c("martingale", "deviance", "schoenfeld")) { cat(k, "\n"); print(residuals(m, k), digits = 10) }
for (k in c("score", "dfbeta")) { cat(k, "\n"); print(residuals(m, k), digits = 8) }
print(m$linear.predictors, digits = 10); r <- try(cox.zph(m)); if (!inherits(r, "try-error")) print(r$table, digits = 10) }
d$t0 <- 0
m <- coxph(Surv(t0, time, status) ~ x + g, data = d); print(coef(m), digits = 12); print(m$linear.predictors, digits = 10); print(residuals(m, "martingale"), digits = 10)
m <- coxph(Surv(time, status) ~ x, data = d[-1, ]); print(coef(m), digits = 12); print(residuals(m, "martingale"), digits = 10); print(cox.zph(m)$table, digits = 10)
