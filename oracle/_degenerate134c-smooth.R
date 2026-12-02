# 1.34.0 X3c (experiments/check134-X3c-log.md): smoothing on degenerate data: .nknots.smspl at n = 0, 1, 2;
# predict.smooth.spline of a constant fit (derivatives, extrapolation); splineDesign with repeated knots, x at the
# boundary, order 1, derivatives of order >= ord, x outside (outer.ok); bs and ns on a constant x, with knots at the
# boundary, predict outside the range; interpSpline, periodicSpline, backSpline and splineKnots on minimal data; loess
# with degree 0, a symmetric family on a constant or exactly linear response; supsmu on a constant response, five
# points with span "cv"; runmed with k = 1, all values equal, the constant end rule with n < k; isoreg on decreasing
# data, ties in x; ppr on a constant response and a constant predictor. Each call records R's value, its warnings, or
# its error (time limit 60 s; printed output to stderr). One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(splines) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v) || is.logical(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
byrow <- function(m) as.vector(t(as.matrix(m)))
xs <- c(1, 2, 3, 4, 5, 6, 7, 8)
ys <- c(2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1)
out <- list(version = R.version.string)
out$nknots <- list(n0 = run(.nknots.smspl(0)), n1 = run(.nknots.smspl(1)), n2 = run(.nknots.smspl(2)))
ss <- smooth.spline(xs, rep(3, 8), df = 3)
sl <- smooth.spline(xs, 2 * xs + 1, df = 4)
out$ssp <- list(
  const_d0 = run(predict(ss, c(0, 4.5, 9))$y),
  const_d1 = run(predict(ss, c(0, 4.5, 9), deriv = 1)$y),
  const_d2 = run(predict(ss, c(0, 4.5, 9), deriv = 2)$y),
  line_d1 = run(predict(sl, c(0, 4.5, 9), deriv = 1)$y),
  line_d3 = run(predict(sl, c(0, 4.5, 9), deriv = 3)$y),
  line_fit = run(predict(sl, c(0, 4.5, 9))$y))
kn <- c(0, 0, 0, 0, 1, 2, 3, 3, 3, 3)
out$sdesign <- list(
  boundary = run(byrow(splineDesign(kn, c(0, 3)))),
  ord1 = run(byrow(splineDesign(c(0, 1, 2, 3), c(0, 0.5, 2.5, 3), ord = 1))),
  derivs_ge_ord = run(byrow(splineDesign(kn, c(0.5, 1.5), derivs = 4))),
  outside = run(byrow(splineDesign(kn, c(-1, 1)))),
  outside_ok = run(byrow(splineDesign(kn, c(-1, 1, 4), outer.ok = TRUE))),
  repeated_inner = run(byrow(splineDesign(c(0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2), c(0.5, 1, 1.5)))),
  too_few_knots = run(byrow(splineDesign(c(0, 1, 2), 0.5))),
  all_knots_equal = run(byrow(splineDesign(c(1, 1, 1, 1, 1, 1, 1, 1), 1))))
out$basis <- list(
  bs_const = run(byrow(bs(rep(2, 5), df = 4))),
  ns_const = run(byrow(ns(rep(2, 5), df = 3))),
  bs_two_values = run(byrow(bs(c(1, 1, 1, 2, 2), df = 3))),
  bs_knot_at_boundary = run(byrow(bs(xs, knots = c(1, 4)))),
  bs_predict_outside = run(byrow(predict(bs(xs, df = 4), c(0, 4.5, 9)))),
  ns_predict_outside = run(byrow(predict(ns(xs, df = 3), c(0, 4.5, 9)))),
  bs_degree1_noknots = run(byrow(bs(xs, degree = 1))),
  ns_df1 = run(byrow(ns(xs, df = 1))))
out$isp <- list(
  periodic_three = run(predict(periodicSpline(c(0, 1, 2), c(1, 2, 1), period = 3), c(0.5, 1.5, 2.5))$y),
  periodic_const = run(predict(periodicSpline(c(0, 1, 2, 3), rep(2, 4), period = 4), c(0.5, 3.5))$y),
  backspline_line = run(predict(backSpline(interpSpline(xs, 2 * xs)), c(4, 7))$y),
  knots_two = run(splineKnots(interpSpline(c(1, 2), c(3, 4)))),
  interp_dup_x = run(predict(interpSpline(c(1, 2, 2, 3), c(1, 2, 3, 4)), 1.5)$y))
lo <- function(f) list(fitted = as.vector(fitted(f)), enp = f$enp, s = f$s)
out$loess <- list(
  degree0 = run(lo(loess(y ~ x, data.frame(x = xs, y = ys), degree = 0))),
  symmetric_const = run(lo(loess(y ~ x, data.frame(x = xs, y = rep(3, 8)), family = "symmetric"))),
  symmetric_line = run(lo(loess(y ~ x, data.frame(x = xs, y = 2 * xs + 1), family = "symmetric"))),
  symmetric_spike = run(lo(loess(y ~ x, data.frame(x = xs, y = replace(rep(3, 8), 4, 9)), family = "symmetric"))),
  exact_line = run(lo(loess(y ~ x, data.frame(x = xs, y = 2 * xs + 1)))),
  predict_outside = run(as.vector(predict(loess(y ~ x, data.frame(x = xs, y = ys)), data.frame(x = c(0, 4.5, 9))))),
  predict_se_line = run({ p <- predict(loess(y ~ x, data.frame(x = xs, y = 2 * xs + 1)), data.frame(x = c(2.5, 4.5)), se = TRUE); list(fit = as.vector(p$fit), se = as.vector(p$se.fit), df = p$df) }))
sm <- function(s) list(x = s$x, y = s$y)
out$supsmu <- list(
  const_y = run(sm(supsmu(xs, rep(3, 8)))),
  five_cv = run(sm(supsmu(xs[1:5], ys[1:5], span = "cv"))),
  line = run(sm(supsmu(xs, 2 * xs + 1))),
  ties_x = run(sm(supsmu(c(1, 1, 2, 2, 3, 3, 4, 4), ys))),
  bass10_const = run(sm(supsmu(xs, rep(3, 8), bass = 10))))
rmv <- function(r) as.vector(r)
out$runmed <- list(
  k1 = run(rmv(runmed(ys, 1))),
  equal = run(rmv(runmed(rep(3, 7), 3))),
  constant_short = run(rmv(runmed(c(1, 5, 2), 5, endrule = "constant"))),
  keep_short = run(rmv(runmed(c(1, 5, 2), 5, endrule = "keep"))),
  two_values = run(rmv(runmed(c(1, 2), 3))),
  one_value = run(rmv(runmed(4, 1))))
out$isoreg <- list(
  decreasing = run(isoreg(xs, rev(ys))$yf),
  increasing = run(isoreg(xs, ys)$yf),
  ties_x = run(isoreg(c(1, 1, 2, 2, 3), c(3, 1, 2, 0, 4))$yf),
  one = run(isoreg(1, 5)$yf),
  const = run(isoreg(rep(2, 4))$yf))
pp <- function(f) list(alpha = byrow(f$alpha), beta = f$beta, gof = f$gof, fitted = as.vector(f$fitted.values))
X2 <- cbind(sin(1:30), cos(1.7 * (1:30)))
out$ppr <- list(
  const_y = run(pp(ppr(X2, rep(3, 30), nterms = 1))),
  const_x = run(pp(ppr(cbind(X2[, 1], 2), X2[, 1]^2, nterms = 1))),
  linear_y = run(pp(ppr(X2, X2[, 1] + 2 * X2[, 2], nterms = 1))),
  five_obs = run(pp(ppr(X2[1:5, ], X2[1:5, 1] + X2[1:5, 2], nterms = 1))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA), "\n")
