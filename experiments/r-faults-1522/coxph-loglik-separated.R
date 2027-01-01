# The log partial likelihood that coxph reports on separated data (R 4.6.2, survival 3.8-12)
library(survival)
options(digits = 10)
d <- data.frame(
  x1 = c(15.6, 24.8, 18.9, 28.8, 20.4, 28.5, 23.3, 22.9, 24.3, 32.5, 26.8, 25.2),
  g = c("low", "low", "low", "high", "high", "high", "control", "control", "mid", "mid", "mid", "mid"),
  status = c(1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 1, 1),
  time = c(39.9, 5.8, 0.4, 177.7, 111.3, 17.3, 101.9, 0.1, 272.2, 94.3, 33.1, 352.9))
nd <- data.frame(
  x1 = c(23.1, 26.45),
  g = c("mid", "mid"))
X <- function(b) drop(model.matrix(~ x1 + g + g:x1, d)[, -1] %*% b)
# Efron log partial likelihood, the largest linear predictor of each risk set taken out (no tied events here)
stopifnot(!anyDuplicated(d$time[d$status == 1]))
ll <- function(b) { eta <- X(b); sum(vapply(which(d$status == 1), function(i) { r <- eta[d$time >= d$time[i]]; m <- max(r); eta[i] - m - log(sum(exp(r - m))) }, 0)) }
for (k in c(1, 5, 8, 10, 12, 15, 20, 40)) { f <- suppressWarnings(coxph(Surv(time, status) ~ x1 + g + g:x1, data = d, control = coxph.control(iter.max = k))); cat("iter.max", k, ": coxph", f$loglik[2], ", the formula at its coefficients", ll(coef(f)), ", largest |x beta|", max(abs(X(coef(f)))), "\n") }
fit <- coxph(Surv(time, status) ~ x1 + g + g:x1, data = d)
print(fit)
