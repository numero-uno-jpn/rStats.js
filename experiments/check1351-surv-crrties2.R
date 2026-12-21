# 1.35.1 P1 (third part), after check1351-surv-crrties1.R (ties without censoring: rStats.js equals R to all digits):
# censorings tied with failures. The Fine-Gray partial log-likelihood at R's coefficients with the weights
# w_j(t) = G(t) / G(T_j) for the subjects failed from cause 2 before t, G the Kaplan-Meier estimate of the censoring
# distribution, evaluated four ways: G at t or just before t (G(t-)), and G(T_j) at T_j or just before it. Public calls.
suppressPackageStartupMessages({ library(cmprsk); library(survival) })
set.seed(7)
n <- 14
ft <- c(0, 8, 8, 4, 2, 14, 4, 22, 2, 0, 4, 4, 10, 10) + 1
fs <- c(1, 2, 0, 2, 0, 2, 1, 0, 2, 1, 1, 0, 2, 1)
x <- c(1.27, 0.18, 0.75, 0.59, -0.98, -0.28, -0.87, 0.72, 0.11, -0.08, -0.42, -0.56, 1, -1.11)
f <- NULL
invisible(capture.output(f <- crr(ft, fs, cbind(x))))
b <- f$coef
cat(sprintf("R coef %.15g loglik %.15g loglik.null %.15g var %.15g\n", b, f$loglik, f$loglik.null, f$var))
km <- survfit(Surv(ft, fs == 0) ~ 1)
G <- function(t, minus) { s <- c(1, km$surv); tt <- c(-Inf, km$time); if (minus) s[max(which(tt < t))] else s[max(which(tt <= t))] }
ll <- function(b, mt, mj) {
  s <- 0
  for (t in sort(unique(ft[fs == 1]))) {
    d <- which(ft == t & fs == 1)
    w <- ifelse(ft >= t, 1, ifelse(fs == 2 & ft < t, G(t, mt) / sapply(ft, G, minus = mj), 0))
    s <- s + sum(x[d] * b) - length(d) * log(sum(w * exp(x * b)))
  }
  s
}
for (mt in c(FALSE, TRUE)) for (mj in c(FALSE, TRUE)) cat(sprintf("G(t%s)/G(T_j%s): loglik at R's coef %.15g, at 0 %.15g\n", if (mt) "-" else "", if (mj) "-" else "", ll(b, mt, mj), ll(0, mt, mj)))
