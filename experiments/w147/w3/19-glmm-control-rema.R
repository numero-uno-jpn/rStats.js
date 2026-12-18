# W3 batch 2: (1) UNRESOLVED-meta-3: case 395 and 580 of fuzz1351-tests-meta with R's default glm control and with the
# experiment's (glmCtrl epsilon 1e-14, maxit 200); (2) meta-2: the count in "... with NAs omitted" for two double-zero
# tables; (3) UNRESOLVED-meta-4: case 18 (REML without intercept, an outlying estimate): the restricted
# log-likelihood at R's and at rStats.js's tau2, and R's fit from other starts. Public calls only.
suppressPackageStartupMessages(library(metafor))
g <- function(x) formatC(x, digits = 12, format = "g")
fit <- function(...) withCallingHandlers(rma.glmm(...), warning = function(w) { cat("  warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") })
CTL <- list(glmerCtrl = list(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-12, maxfun = 1e5)), glmCtrl = list(epsilon = 1e-14, maxit = 200))
cat("== 1: case 395\n")
xi <- c(24, 23, 13, 5, 0, 14, 0, 31); ti <- c(941, 767, 704, 134, 688, 399, 737, 734)
m <- c(-0.16, -2.36, -2.25, -0.45, -0.77, -0.31, 0.72, -3.02)
for (ep in c(1e-8, 1e-10, 1e-12, 1e-14)) {
  r <- fit(measure = "IRLN", xi = xi, ti = ti, mods = ~ m, method = "EE", add = 1, control = list(glmCtrl = list(epsilon = ep, maxit = 200)))
  cat("epsilon", ep, ": QE.Wld", g(r$QE.Wld), "\n")
}
cat("== 1: case 580\n")
xi <- c(15, 22, 0, 39, 5, 32, 0, 4, 0, 25); ti <- c(770, 847, 999, 607, 388, 851, 757, 182, 112, 398)
m <- c(-2.01, 0.77, -1.33, 1.17, -1, -0.66, 0.43, 2.42, -0.33, -0.69)
r <- fit(measure = "IRLN", xi = xi, ti = ti, mods = ~ m, method = "EE", add = 0, to = "all")
cat("default control: QE.Wld", g(r$QE.Wld), "QE.LRT", g(r$QE.LRT), "\n")
r <- fit(measure = "IRLN", xi = xi, ti = ti, mods = ~ m, method = "EE", add = 0, to = "all", control = CTL)
cat("the experiment's control: QE.Wld", g(r$QE.Wld), "QE.LRT", g(r$QE.LRT), "\n")
r <- fit(measure = "IRLN", xi = xi, ti = ti, mods = ~ m, method = "EE", control = CTL)
cat("the experiment's control, add 1/2 only0: QE.Wld", g(r$QE.Wld), "\n")
cat("== 2: two double-zero tables, drop00\n")
r <- fit(measure = "OR", ai = c(10, 0, 5, 8, 0), bi = c(90, 100, 95, 92, 50), ci = c(12, 0, 7, 9, 0), di = c(88, 100, 93, 91, 50), method = "EE")
cat("== 3: case 18 (rma, REML, no intercept)\n")
yi <- c(0.547, 0.298, 0.16, 132.33429, 0.558, 0.174, -0.229, 0.155, 0.639, -0.372)
vi <- c(0.0773, 0.18, 0.1441, 0.0508, 0.0355, 0.1892, 0.0878, 0.0193, 0.0906, 0.0723)
x <- c(-0.11, 0.25, -0.5, -0.43, -0.14, 1, 0.4, -0.67, 0.5, -1.7)
r <- rma(yi, vi, mods = ~ 0 + x, level = 99)
cat("default: tau2", g(r$tau2), "iter", r$iter, "logLik REML", g(logLik(r)), "\n")
for (t2 in c(1716.3368947316703, 1879.6665776276088, 1500, 1800, 2000, 2500)) {
  r <- rma(yi, vi, mods = ~ 0 + x, tau2 = t2)
  cat("tau2 fixed", t2, ": REML logLik", g(logLik(r)), "\n")
}
for (st in c(1, 100, 1879, 5000)) {
  r <- tryCatch(rma(yi, vi, mods = ~ 0 + x, control = list(tau2.init = st, maxiter = 1000, threshold = 1e-12)), error = function(e) e)
  if (inherits(r, "error")) cat("init", st, ": error", conditionMessage(r), "\n") else cat("init", st, ": tau2", g(r$tau2), "iter", r$iter, "logLik", g(logLik(r)), "\n")
}
r <- rma(yi, vi, mods = ~ 0 + x, control = list(optimizer = "optim", optmethod = "BFGS"))
cat("optim BFGS: tau2", g(r$tau2), "logLik", g(logLik(r)), "\n")
r <- rma(yi, vi, mods = ~ 0 + x, method = "ML")
cat("ML: tau2", g(r$tau2), "\n")
