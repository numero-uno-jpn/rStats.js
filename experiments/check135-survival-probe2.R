# 1.35.0 fuzz135-survival, probe 2 (experiments/check135-survival-log.md): coxph fits of the experiment that ran out of
# iterations (monotone likelihood) refitted with iter.max = 1..20 and 40: the coefficients and the log likelihood at
# each, to see from which iteration rStats.js and R part (cluster() left out: it changes only the variance). The data are those of the cases (copied in). Public calls only.
suppressPackageStartupMessages({ library(jsonlite); library(survival) })
num <- function(v) I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", sprintf("%.17g", v))))
res <- list()
d <- data.frame(t = c(2.6619999999999999, 2.2999999999999998),
  s = c(1, 1),
  x1 = c(-0.00086399999999999997, 0.0020720000000000001),
  x2 = c(1, 0),
  f = c("b", "a"),
  g = c("a", "a"),
  st = c("b", "a"),
  cl = c("c1", "c2"),
  w = c(0.40000000000000002, 1.77), stringsAsFactors = FALSE)
fm <- Surv(t, s) ~ x1 + x2
res[["682"]] <- lapply(c(1:20, 40), function(m) {
  fit <- suppressWarnings(coxph(fm, data = d, ties = "breslow", iter.max = m))
  list(iter.max = m, coef = num(coef(fit)), loglik = num(fit$loglik[2]), iter = fit$iter)
})
d <- data.frame(t = c(6.859, 20.927, 390.75999999999999),
  s = c(1, 1, 1),
  x1 = c(0.000328, -0.0013680000000000001, -0.001799),
  x2 = c(0, 1, 0),
  f = c("b", "b", "a"),
  g = c("d", "c", "a"),
  st = c("b", "a", "a"),
  cl = c("c1", "c1", "c1"),
  w = c(0.23999999999999999, 0.70999999999999996, 0.93999999999999995), stringsAsFactors = FALSE)
fm <- Surv(t, s) ~ x1 + x2 + f + strata(st)
res[["608"]] <- lapply(c(1:20, 40), function(m) {
  fit <- suppressWarnings(coxph(fm, data = d, ties = "efron", iter.max = m))
  list(iter.max = m, coef = num(coef(fit)), loglik = num(fit$loglik[2]), iter = fit$iter)
})
d <- data.frame(t = c(2, 3, 13, 5, 1),
  s = c(0, 0, 0, 0, 1),
  x1 = c(0.0011220000000000002, 0.00074200000000000004, -0.00090300000000000005, -0.00029599999999999998, 0.00083199999999999995),
  x2 = c(0, 0, 0, 1, 1),
  f = c("a", "a", "c", "b", "a"),
  g = c("d", "c", "b", "b", "b"),
  st = c("b", "a", "b", "b", "b"),
  cl = c("c1", "c2", "c2", "c2", "c2"),
  w = c(0.72999999999999998, 1.79, 1.6200000000000001, 0.73999999999999999, 1.3400000000000001), stringsAsFactors = FALSE)
fm <- Surv(t, s) ~ x1 + x2 + f
res[["964"]] <- lapply(c(1:20, 40), function(m) {
  fit <- suppressWarnings(coxph(fm, data = d, ties = "breslow", iter.max = m))
  list(iter.max = m, coef = num(coef(fit)), loglik = num(fit$loglik[2]), iter = fit$iter)
})
d <- data.frame(start = c(0, 0, 0, 0, 1.98),
  t = c(7.4330000000000007, 1.2949999999999999, 15.349, 10.485999999999999, 7.9359999999999999),
  s = c(0, 0, 1, 1, 0),
  x1 = c(-163, -988, -1335, 24, 685),
  x2 = c(1, 1, 1, 1, 0),
  f = c("a", "a", "a", "b", "c"),
  g = c("d", "d", "b", "a", "c"),
  st = c("a", "a", "b", "a", "b"),
  w = c(1.27, 1.01, 0.26000000000000001, 1.1799999999999999, 0.81999999999999995),
  id = c("i1", "i2", "i3", "i4", "i5"), stringsAsFactors = FALSE)
fm <- Surv(start, t, s) ~ x1 + f
res[["1011"]] <- lapply(c(1:20, 40), function(m) {
  fit <- suppressWarnings(coxph(fm, data = d, ties = "breslow", iter.max = m))
  list(iter.max = m, coef = num(coef(fit)), loglik = num(fit$loglik[2]), iter = fit$iter)
})
d <- data.frame(t = c(2.37e-05, 2.8000000000000003e-06, 0.00042230000000000007),
  s = c(1, 1, 0),
  x1 = c(-355, 1232, 357),
  x2 = c(0, 1, 0),
  f = c("a", "c", "c"),
  g = c("a", "a", "a"),
  st = c("b", "b", "b"),
  cl = c("c2", "c1", "c1"),
  w = c(3, 3, 1), stringsAsFactors = FALSE)
fm <- Surv(t, s) ~ x1 + x2 + f
res[["594"]] <- lapply(c(1:20, 40), function(m) {
  fit <- suppressWarnings(coxph(fm, data = d, ties = "breslow", iter.max = m))
  list(iter.max = m, coef = num(coef(fit)), loglik = num(fit$loglik[2]), iter = fit$iter)
})
d <- data.frame(t = c(1, 1, 21, 1, 1, 3, 3, 1, 6, 1, 20, 5, 9, 1, 1, 36, 1, 1, 2, 1),
  s = c(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0),
  x1 = c(0.00018900000000000001, -0.001219, -0.0015629999999999999, 0.000843, 0.00049200000000000003, 0.00066600000000000003, 0.00035, 0.00050000000000000001, 2.1000000000000002e-05, -0.0013280000000000002, -0.00107, -0.001031, -0.0029250000000000001, -0.00083099999999999992, 0.00036600000000000001, -0.0013720000000000002, 0.00098400000000000007, 0.00017000000000000001, -0.000299, 0.00097400000000000004),
  x2 = c(0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1),
  f = c("a", "b", "b", "a", "c", "b", "b", "b", "b", "c", "b", "c", "c", "c", "b", "c", "b", "a", "c", "a"),
  g = c("a", "d", "d", "c", "a", "b", "d", "b", "d", "d", "c", "a", "c", "a", "a", "a", "b", "a", "b", "a"),
  st = c("a", "b", "a", "b", "a", "a", "b", "b", "a", "b", "b", "a", "b", "b", "a", "a", "b", "b", "a", "a"),
  cl = c("c2", "c2", "c5", "c3", "c5", "c1", "c1", "c2", "c4", "c1", "c6", "c3", "c3", "c3", "c3", "c5", "c2", "c5", "c6", "c6"),
  w = c(3, 3, 1, 3, 3, 2, 2, 1, 2, 3, 2, 3, 2, 3, 1, 3, 3, 2, 2, 1), stringsAsFactors = FALSE)
fm <- Surv(t, s) ~ x1 + f
res[["699"]] <- lapply(c(1:20, 40), function(m) {
  fit <- suppressWarnings(coxph(fm, data = d, ties = "efron", iter.max = m))
  list(iter.max = m, coef = num(coef(fit)), loglik = num(fit$loglik[2]), iter = fit$iter)
})
d <- data.frame(t = c(3.9750000000000001, 4.444, 4.1260000000000003),
  s = c(1, 1, 1),
  x1 = c(2.2450000000000001, 1.4930000000000001, 0.88900000000000001),
  x2 = c(0, 0, 1),
  f = c("b", "a", "b"),
  g = c("c", "c", "c"),
  st = c("a", "a", "a"),
  cl = c("c2", "c1", "c2"),
  w = c(1.4199999999999999, 1.8799999999999999, 2.1499999999999999), stringsAsFactors = FALSE)
fm <- Surv(t, s) ~ x1 + x2 + f + strata(st)
res[["734"]] <- lapply(c(1:20, 40), function(m) {
  fit <- suppressWarnings(coxph(fm, data = d, ties = "breslow", iter.max = m))
  list(iter.max = m, coef = num(coef(fit)), loglik = num(fit$loglik[2]), iter = fit$iter)
})
d <- data.frame(t = c(1, 5, 5, 7, 3),
  s = c(0, 1, 1, 1, 0),
  x1 = c(0.000495, 0.00055800000000000001, 0.00015699999999999999, 0.00038500000000000003, -0.00012300000000000001),
  x2 = c(1, 0, 1, 0, 0),
  f = c("b", "a", "a", "a", "a"),
  g = c("b", "b", "a", "a", "c"),
  st = c("a", "a", "b", "b", "b"),
  cl = c("c1", "c2", "c2", "c2", "c1"),
  w = c(3, 1, 1, 3, 1), stringsAsFactors = FALSE)
fm <- Surv(t, s) ~ x1 + x2 + strata(st)
res[["912"]] <- lapply(c(1:20, 40), function(m) {
  fit <- suppressWarnings(coxph(fm, data = d, ties = "efron", iter.max = m))
  list(iter.max = m, coef = num(coef(fit)), loglik = num(fit$loglik[2]), iter = fit$iter)
})
d <- data.frame(t = c(3, 16, 2, 1, 2, 10, 1, 2),
  s = c(0, 0, 0, 0, 0, 0, 0, 0),
  x1 = c(-0.66700000000000004, -1.0469999999999999, -0.63900000000000001, -1.2290000000000001, 1.198, -0.65000000000000002, -0.26800000000000002, -0.029999999999999999),
  x2 = c(1, 0, 1, 1, 1, 0, 0, 1),
  f = c("a", "a", "b", "b", "b", "b", "b", "b"),
  g = c("d", "b", "c", "b", "a", "a", "d", "c"),
  st = c("b", "b", "b", "a", "b", "a", "a", "a"),
  cl = c("c2", "c2", "c1", "c1", "c1", "c2", "c2", "c1"),
  w = c(0.39000000000000001, 2.3999999999999999, 1.1599999999999999, 1.02, 1.8400000000000001, 2.1499999999999999, 0.88, 0.48999999999999999), stringsAsFactors = FALSE)
fm <- Surv(t, s) ~ x1
res[["866"]] <- lapply(c(1:20, 40), function(m) {
  fit <- suppressWarnings(coxph(fm, data = d, ties = "breslow", iter.max = m))
  list(iter.max = m, coef = num(coef(fit)), loglik = num(fit$loglik[2]), iter = fit$iter)
})
cat(toJSON(res, auto_unbox = TRUE, digits = NA))
