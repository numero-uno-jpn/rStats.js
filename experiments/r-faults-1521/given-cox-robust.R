library(survival)
d <- data.frame(
  x1 = c(1.95, 9.93, 9.18, 18.7, 23.2, 149, 1.57, 9.85, 57.1, 65.1, 6.52, 13.4, 29.5, 13.2, 21.7, 3.29, 1.86, 10.2, 5.09, 17.5, 20.3, 16.2, 15.1, 33.8, 12, 1.74),
  x2 = c(37.6, 36.6, 37.5, 37, 36.9, 36.8, 37.7, 37.5, 37, 36.5, 36.9, 37.2, 36.5, 36.8, 36.5, 36.3, 36.4, 36.3, 37.9, 37, 36.2, 37.3, 36.7, 37.2, 37.2, 36.5),
  g = c("control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low"),
  h = c("B", "B", "B", "B", "A", "B", "A", "B", "B", "A", "A", "A", "B", "B", "A", "A", "B", "B", "B", "A", "B", "B", "A", "A", "B", "A"),
  id = c("s10", "s10", "s10", "s10", "s11", "s11", "s11", "s11", "s12", "s12", "s12", "s12", "s13", "s13", "s13", "s14", "s14", "s14", "s14", "s15", "s15", "s15", "s15", "s16", "s16", "s16"),
  o = c(0.67, 0.43, -0.32, -0.27, -0.28, -0.73, 0.07, -0.67, 0.9, -0.57, -0.63, -0.28, 0.68, -0.17, -0.15, 0.16, -0.38, 0.52, 0.7, -0.39, 0.25, 0.19, 0.08, 0.5, -0.67, -0.27),
  w = c(2.4, 4.12, 0.916, 0.044, 0.259, 0.0534, 2.25, 0.627, 0.19, 5.67, 0.0644, 0.536, 2.12, 2.04, 22, 0.117, 0.958, 0.201, 11.6, 0.229, 0.152, 0.105, 1.47, 0.00347, 4.65, 0.0276),
  status = c(1, 1, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1),
  time = c(3, 7, 5, 26, 87, 110, 6, 14, 11, 34, 18, 1, 64, 43, 4, 6, 1, 24, 3, 1, 12, 4, 4, 3, 11, 5))
P <- function(n, e) { cat("--", n, "\n"); tryCatch(print(suppressWarnings(e), digits = 11), error = function(e) cat("ERR", substr(conditionMessage(e), 1, 100), "\n")) }
P("as given", coef(summary(fit <- coxph(Surv(time, status) ~ x1 + g + cluster(id), data = d, weights = w)))); d$z <- d$x1 / sd(d$x1); f <- coxph(Surv(time, status) ~ z + g + cluster(id), data = d, weights = w, control = coxph.control(eps = 1e-14, iter.max = 200)); P("scaled", coef(summary(f))); P("ll", f$loglik); P("sd", sd(d$x1)); u <- residuals(f, "score", weighted = TRUE); V <- f$naive.var; u <- rowsum(u, d$id); P("sandwich by hand", sqrt(diag(V %*% t(u) %*% u %*% V))); dd <- residuals(f, "dfbeta", weighted = TRUE); P("dfbeta", sqrt(diag(crossprod(rowsum(dd, d$id)))))
for (m in c("breslow")) { f <- coxph(Surv(time, status) ~ z + g + cluster(id), data = d, weights = w, ties = m); P(m, coef(summary(f))) }
