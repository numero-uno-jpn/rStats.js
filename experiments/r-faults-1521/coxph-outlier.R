# coxph with one covariate value far from the others (10242 among 1 to 25): survival stops below the maximum, and with a
# tight tolerance reports a log-likelihood above the maximum. The partial likelihood by its formula (Efron) beside it.
suppressMessages(library(survival))
d <- data.frame(
  x1 = c(9.01, 2.44, 9.65, 8.98, 1.16, 1.91, 12.2, 1.42, 5.02, 10.9, 1.86, 10242, 2.18, 12.7, 18.3, 25.8, 10.3, 8.2, 12.8, 8.93, 17.3, 1.53, 21.6, 4.58, 2.27, 2.35, 37.9, 1.17, 0.996, 5.45, 15.1, 19.2, 79.6, 8.24),
  time = c(1.56, 1.1, 3.3, 3, 4.59, 3.9, 13, 4.93, 2.12, 4.27, 2.1, 47.1, 5.1, 5.12, 11, 2.9, 2.99, 8.22, 9.75, 2.5, 6.9, 0.52, 6.8, 4.4, 3.2, 7, 16, 9.7, 4.88, 3.8, 3.9, 9.59, 7.35, 7.3),
  status = c(1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1))
d <- d[complete.cases(d), ]
x <- d$x1; time <- d$time; status <- d$status
ll <- function(b) { s <- 0; for (u in unique(time[status == 1])) { R <- b * x[time >= u]; D <- b * x[time == u & status == 1]; m <- max(R); k <- seq_along(D) - 1; s <- s + sum(D - m) - sum(log(sum(exp(R - m)) - k / length(D) * sum(exp(D - m)))) }; s }
f <- coxph(Surv(time, status) ~ x1, data = d)
cat("R b", format(coef(f), digits = 9), " ll", format(f$loglik[2], digits = 10), " by the formula at that b", format(ll(coef(f)), digits = 10), "iter", f$iter, "\n")
g <- coxph(Surv(time, status) ~ x1, data = d, control = coxph.control(iter.max = 500, eps = 1e-14))
cat("R tight b", format(coef(g), digits = 9), " ll", format(g$loglik[2], digits = 10), " by the formula at that b", format(ll(coef(g)), digits = 10), "iter", g$iter, "\n")
o <- optimize(ll, c(-0.3, 0), maximum = TRUE, tol = 1e-12)
cat("maximum of the formula: b", format(o$maximum, digits = 9), " ll", format(o$objective, digits = 10), "\n")
