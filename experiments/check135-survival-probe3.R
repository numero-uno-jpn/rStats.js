# 1.35.0 fuzz135-survival, probe 3 (experiments/check135-survival-log.md): designed inputs for three findings of the
# first comparison. (a) survreg with a location-scale distribution on the same data in units 1e-6 .. 1e6: the
# coefficients and the scale divided by the unit. (b) coxph with a constant covariate x2 beside x1, once with x1 mixed
# (the fit converges) and once with x1 ordering the events (it runs out of iterations): the coefficients and the
# degrees of freedom of the likelihood ratio test. (c) counting-process coxph with x1 ordering the events: R's warning.
# Public calls only.
suppressPackageStartupMessages({ library(jsonlite); library(survival) })
num <- function(v) I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", sprintf("%.17g", v))))
run <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "fzerr")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  if (inherits(v, "fzerr")) list(error = v[[1]], warnings = I(unique(w))) else list(value = v, warnings = I(unique(w)))
}
out <- list()
base <- data.frame(t = c(1.2, 2.3, 2.9, 4.1, 5.5, 5.9, 7.4, 8.8), s = rep(1, 8), x = c(0, 1, 0, 1, 0, 1, 0, 1))
a <- list()
for (k in c(1e-6, 1e-5, 1, 1e4, 2e4, 3e4, 1e5, 1e6)) for (dist in c("gaussian", "logistic")) {
  d <- base; d$t <- d$t * k
  a[[paste(dist, k)]] <- run({ f <- survreg(Surv(t, s) ~ x, data = d, dist = dist)
    list(unit = num(k), coef = num(coef(f) / k), scale = num(f$scale / k), loglik = num(f$loglik), iter = f$iter) })
}
out$survreg_units <- a
cx <- function(f) list(coef = num(coef(f)), loglik = num(f$loglik), df = num(summary(f)$logtest[2]), iter = f$iter)
d1 <- data.frame(t = c(1, 2, 3, 4, 5, 6), s = c(1, 1, 0, 1, 1, 0), x1 = c(0.5, -0.2, 1.1, 0.3, -0.7, 0.9), x2 = rep(1, 6))
d2 <- d1; d2$x1 <- c(6, 5, 4, 3, 2, 1)
out$coxph_constant <- list(converged = run(cx(coxph(Surv(t, s) ~ x1 + x2, data = d1))),
  diverging = run(cx(coxph(Surv(t, s) ~ x1 + x2, data = d2))))
d3 <- data.frame(start = c(0, 0, 0, 0, 0, 0, 2, 3), t = c(2, 3, 4, 5, 6, 7, 8, 9), s = c(1, 1, 1, 0, 1, 0, 1, 1),
  x1 = c(8, 7, 6, 5, 4, 3, 2, 1))
out$counting_monotone <- run({ f <- coxph(Surv(start, t, s) ~ x1, data = d3); list(coef = num(coef(f)), iter = f$iter) })
d4 <- d3; d4$start <- -1
out$right_monotone <- run({ f <- coxph(Surv(t, s) ~ x1, data = d4); list(coef = num(coef(f)), iter = f$iter) })
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
