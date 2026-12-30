# given#2400022419 and given#2400025328: coxph with one far value of x1
library(survival)
T <- function(n, e) { cat("\n###", n, "\n"); tryCatch(print(e, digits = 10), error = function(e) cat("ERROR", conditionMessage(e), "\n")) }
efron <- function(eta, w) { v <- 0; for (t in sort(unique(d$time[d$status == 1]))) { D <- d$time == t & d$status == 1; r <- d$time >= t; a <- sum(w[r] * exp(eta[r])); b <- sum(w[D] * exp(eta[D])); m <- sum(D); v <- v + sum(w[D] * eta[D]) - mean(w[D]) * sum(log(a - (seq_len(m) - 1) / m * b)) }; v }
d <- data.frame(
  x1 = c(36.6, 37.2, 36.2, 36.8, 37.9, 37, 37.3, 35.8, 37.3, 36.3, 37.4, 37.1, 37, 36.2, 37.6, 36.1, 37, 36.5, 36.8, 36.2, 36.8, 36.2, 3679.9999999999995, 37.2, 37.2, 36.8, 36.3, 36.9, 37.1, 36.5),
  x2 = c(-0.17, 0.67, -2.02, -1.69, 0.77, 0.52, 1.26, -1.16, -0.88, 0.05, 0.59, 0.73, -0.29, -0.27, -0.34, -0.81, 0.18, 1.5, -1.32, -0.69, 0.86, -0.62, 0.48, 0.23, 0.67, -1.35, -2.05, 0.45, -0.37, 1.24),
  g = c("<10", "<10", "<10", "<10", "<10", "<10", "<10", "<10", "<10", "10-19", "10-19", "10-19", "10-19", "10-19", "10-19", "10-19", "10-19", ">=30", ">=30", ">=30", ">=30", ">=30", "20-29", "20-29", "20-29", "20-29", "20-29", "20-29", "20-29", "20-29"),
  h = c("a-b", "a", "a-b", "a-b", "a", "a", "a-b", "a-b", "a-b", "a", "a-b", "a", "a-b", "a-b", "a", "a", "a", "a-b", "a", "a-b", "a-b", "a", "a-b", "a", "a", "a", "a", "a-b", "a", "a"),
  id = c("s10", "s10", "s10", "s11", "s11", "s11", "s12", "s12", "s12", "s13", "s13", "s13", "s14", "s14", "s14", "s15", "s15", "s15", "s16", "s16", "s16", "s17", "s17", "s17", "s18", "s18", "s18", "s19", "s19", "s19"),
  o = c(0.25, -0.79, 0.49, -0.46, -0.4, -0.57, -0.15, -0.37, -0.49, 0.66, -1.33, 0.78, 0.34, -0.4, -0.05, -0.41, 0.98, 0.27, 0.24, -0.13, 0.28, 0.37, -0.22, -0.43, 0.46, -0.05, 1.03, -0.51, 0.37, 0.44),
  w = c(3, 1, 3, 3, 2, 2, 3, 3, 2, 1, 2, 1, 1, 3, 3, 3, 3, 2, 1, 2, 2, 3, 3, 3, 3, 2, 2, 3, 3, 1),
  status = c(0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0),
  time = c(4, 55, 8, 27, 18, 7, 39, 50, 15, 36, 14, 7, 6, 4, 14, 35, 43, 4, 34, 7, 4, 13, 2, 35, 15, 61, 42, 3, 11, 6))
T("coxph (x1 at 3680 among 36 to 38)", coef(coxph(Surv(time, status) ~ x1 + g + cluster(id), d, weights = w)))
z <- d$x1 - 37; G <- model.matrix(~ g, d)[, -1]; f <- function(q) { v <- -efron(c(z * q[1] + G %*% q[-1]), d$w); if (is.finite(v)) v else 1e10 }
b <- nlminb(c(0, 0, 0, 0), f, control = list(rel.tol = 1e-15, x.tol = 1e-13, eval.max = 9000, iter.max = 5000)); T("the partial likelihood written out: loglik, estimates", c(-b$objective, b$par)); T("columns", colnames(G))
d <- data.frame(
  x1 = c(570000000000, 1270000000000, 1000000000000, 570000000000, 510000000000, 1330000000000, 870000000000, 540000000000, 790000000000, 800000000000, 830000000000, 860000000000, 880000000000, 940000000000, 1050000000000, 450000000000, 900000000000, 720000000000, 490000000000, 660000000000, 390000000000, 10000800000000000, 810000000000, 590000000000),
  x2 = c(76, 106, 138, 121, 98, 124, 117, 109, 89, 121, 128, 135, 114, 122, 133, 112, 145, 122, 122, 105, 100, 122, 94, 127),
  g = c("low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "control", "low", "low"),
  h = c("low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control"),
  id = c("s10", "s10", "s10", "s10", "s11", "s11", "s11", "s11", "s12", "s12", "s12", "s12", "s13", "s13", "s13", "s13", "s14", "s14", "s14", "s14", "s15", "s15", "s15", "s15"),
  o = c(0.28, 0.34, 0.49, 0.4, 0.59, 0.2, 0.45, -0.69, 0.04, 0.2, -0.33, 0.57, -0.03, -0.45, -0.61, -0.05, 0.69, -0.31, -0.31, 0.37, -0.09, -1.31, 0.54, -0.06),
  w = c(3, 1, 2, 1, 3, 2, 2, 1, 1, 1, 3, 2, 2, 3, 2, 2, 1, 1, 1, 2, 2, 3, 1, 1),
  status = c(1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0),
  time = c(7, 3, 11, 7, 8, 40, 12, 25, 9, 8, 13, 39, 1, 22, 4, 45, 42, 61, 15, 10, 32, 17, 25, 57))
T("coxph (x1 near 1e12, one at 4.5e14 or so)", coxph(Surv(time, status) ~ x1 + g + cluster(id), d, weights = w)$coefficients)
T("largest x1", sort(d$x1, decreasing = TRUE)[1:3]); z <- (d$x1 - 9e11) / 1e12; low <- as.numeric(d$g == "low")

T("the row of the group control", d[d$g == "control", c("x1", "time", "status")])
# that row is the only one of its group and censored: its hazard goes to 0 with the coefficient of glow, and x1 is
# estimated from the other rows
d <- d[d$g == "low", ]; v <- (d$x1 - 9e11) / 1e12; o <- optimize(function(p) efron(v * p, d$w), c(-3, 3), maximum = TRUE, tol = 1e-12)
T("written out without that row: loglik, x1", c(o$objective, o$maximum / 1e12))
T("coxph without that row", coxph(Surv(time, status) ~ I(x1 / 1e12) + cluster(id), d, weights = w)[c("coefficients", "loglik")])
