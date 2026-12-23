suppressMessages(library(survival))
set.seed(2)
n <- 30
d <- data.frame(time=round(rexp(n)*10,3), status=rbinom(n,1,.8), x=round(rnorm(n),3), id=seq_len(n))
d$w <- 1 + .5*(seq_len(n) %% 3)
print(d)
tt <- function(x, t, ...) x*log(t+1)
for (f in list(coxph(Surv(time,status) ~ x + tt(x), d, tt=tt), coxph(Surv(time,status) ~ x + tt(x), d, tt=tt, weights=w))) {
  print(coef(f), digits=10); print(sqrt(diag(f$var)), digits=10); print(f$n); print(f$nevent)
  s <- summary(f); print(s$rsq); print(s$robscore); print(f$loglik, digits=10)
}
r <- try(coxph(Surv(time,status) ~ x + tt(x), d, tt=tt, robust=TRUE)); if (!inherits(r,"try-error")) print(sqrt(diag(r$var)), digits=10)
r <- try(coxph(Surv(time,status) ~ x + tt(x) + cluster(id), d, tt=tt, weights=w)); if (!inherits(r,"try-error")) print(sqrt(diag(r$var)), digits=10)
