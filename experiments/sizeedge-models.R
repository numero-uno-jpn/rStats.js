# sizeedge-models: sizes where R (or rStats.js internally) changes its way, at n - 1, n and n + 1 (the edge check A-1
# after 1.40.2: experiments/edgeall-log.md): smooth.spline's number of knots (.nknots.smspl: all values below 50, then
# rules at 200, 800 and 3200), forecast's auto.arima (approximation above 150 values), coxme with 49 to 52 groups (its
# sparse default above 50) and 399 to 401 groups (rStats.js's exact Newton steps up to 400 random effects), MASS's rlm (rStats.js's candidate
# budget for the S start falls below 10000 above n p = 500). Each record: the function, its input (the data in full),
# its options and R's answer. Public calls only. Written for rStats.js (no ported code).
suppressPackageStartupMessages({ library(jsonlite); library(forecast); library(coxme); library(MASS) })
num <- function(v) I(ifelse(is.na(v), "NA", sprintf("%.17g", as.numeric(v))))
out <- list()
add <- function(fn, input, opts, expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  r <- if (inherits(v, "err")) list(error = v[[1]]) else v
  r$warnings <- I(unique(w))
  out[[length(out) + 1]] <<- list(fn = fn, input = input, opts = opts, r = r)
}

set.seed(1402)
# smooth.spline: x distinct, y a curve with noise
for (n in c(49, 50, 51, 199, 200, 201, 799, 800, 801, 3199, 3200, 3201)) {
  x <- sort(runif(n, 0, 10)); y <- sin(x) + rnorm(n, 0, 0.3)
  add("smooth.spline", list(x = num(x), y = num(y)), list(), {
    f <- smooth.spline(x, y)
    # R's search for spar stops at its tolerance (1e-4 by default): the same fit searched to 1e-12, and both criteria
    g <- smooth.spline(x, y, control.spar = list(tol = 1e-12))
    list(df = num(f$df), lambda = num(f$lambda), nk = num(f$fit$nk), y = num(f$y), crit = num(f$cv.crit),
      tight = list(df = num(g$df), lambda = num(g$lambda), y = num(g$y), crit = num(g$cv.crit)))
  })
}
# auto.arima: an AR(1) series of 150 and 151 values (frequency 1)
for (n in c(149, 150, 151)) {
  y <- as.numeric(arima.sim(list(ar = 0.6), n)) + 5
  add("auto.arima", list(y = num(y)), list(), {
    f <- auto.arima(y)
    list(arma = num(f$arma), coef = num(f$coef), coefNames = I(names(f$coef)), aic = num(f$aic), aicc = num(f$aicc))
  })
}
# coxme: one random intercept with 49 to 52 groups (coxme's sparse default c(50, .02)) and 399 to 401 groups of 2
for (m in c(49, 50, 51, 52, 399, 400, 401)) {
  g <- rep(seq_len(m), each = 2)
  b <- rnorm(m, 0, 0.5)[g]
  x <- rnorm(2 * m)
  time <- round(rexp(2 * m, exp(0.5 * x + b)), 4) + 0.001
  status <- as.integer(runif(2 * m) < 0.8)
  add("coxme", list(time = num(time), status = num(status), x = num(x), g = num(g)), list(formula = "Surv(time, status) ~ x + (1 | g)"), {
    f <- coxme(Surv(time, status) ~ x + (1 | g), data = data.frame(time, status, x, g))
    # with the sparse approximation (50 groups or more) R's inner Newton steps stop before the maximum of the penalized
    # partial likelihood (relative change 1e-8) and its outer search at reltol 1e-5 (experiments/edgeall-coxme-probe2):
    # the same fit taken to 1e-14 and 1e-12
    h <- coxme(Surv(time, status) ~ x + (1 | g), data = data.frame(time, status, x, g),
      control = coxme.control(eps = 1e-14, toler.chol = 1e-15, iter.max = 200, optpar = list(method = "BFGS", control = list(reltol = 1e-12))))
    list(coef = num(fixef(f)), theta = num(unlist(VarCorr(f))), loglik = num(f$loglik),
      tight = list(coef = num(fixef(h)), theta = num(unlist(VarCorr(h))), loglik = num(h$loglik)))
  })
}
# rlm (MM): n 249, 250, 251 with an intercept and one slope (n p = 498, 500, 502)
for (n in c(249, 250, 251)) {
  x <- rnorm(n); y <- 1 + 2 * x + rt(n, 2)
  add("rlm", list(x = num(x), y = num(y)), list(method = "MM"), {
    set.seed(1)
    f <- rlm(y ~ x, method = "MM")
    # MASS stops at a change of the residuals of 1e-4 (D1293): the same fit taken to 1e-12
    set.seed(1)
    g <- rlm(y ~ x, method = "MM", acc = 1e-12, maxit = 500)
    list(coef = num(coef(f)), s = num(f$s), tight = list(coef = num(coef(g)), s = num(g$s)))
  })
}
cat(toJSON(list(R = R.version.string, cases = out), auto_unbox = TRUE, digits = NA, null = "null", na = "string"), "\n")
