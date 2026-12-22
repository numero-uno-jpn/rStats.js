suppressPackageStartupMessages(library(survival))
lu <- na.omit(lung[1:100, c("time","status","age","sex","inst")])
set.seed(5); lu$w <- round(runif(nrow(lu), .5, 2.5), 2)
show <- function(fit, cl) {
  b <- fit$var
  d <- residuals(fit, type = "dfbeta", weighted = TRUE)
  r <- rowsum(d, cl); cand <- t(r) %*% r
  cat("max diff var vs cand:", max(abs(fit$var - cand)), " naive.var present:", !is.null(fit$naive.var), "\n")
  print(fit$var); print(summary(fit)$table); cat("robust:", fit$robust, "\n")
  print(fit$loglik); print(fit$score)
}
f1 <- survreg(Surv(time, status) ~ age + sex + cluster(inst), data = lu); show(f1, lu$inst)
f2 <- survreg(Surv(time, status) ~ age + sex, data = lu, robust = TRUE); show(f2, seq_len(nrow(lu)))
f3 <- survreg(Surv(time, status) ~ age + sex, data = lu, weights = w); cat("weights only: robust =", f3$robust, " naive:", !is.null(f3$naive.var), "\n")
f4 <- survreg(Surv(time, status) ~ age + sex, data = lu, weights = w, robust = TRUE); show(f4, seq_len(nrow(lu)))
f5 <- survreg(Surv(time, status) ~ age + strata(sex) + cluster(inst), data = lu, dist = "lognormal"); show(f5, lu$inst)
f6 <- survreg(Surv(time, status) ~ age + cluster(inst), data = lu, scale = 1, dist = "exponential"); show(f6, lu$inst)
