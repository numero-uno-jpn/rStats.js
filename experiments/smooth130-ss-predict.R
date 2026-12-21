# 1.30.0 experiment 16: predict.smooth.spline (deriv 0-3, inside and outside the data range) against a candidate built from
# the returned knots and coefficients (splineDesign derivatives; linear beyond the boundary knots); the methods fitted(),
# residuals(), hatvalues-like lev, and the print-level components
suppressPackageStartupMessages(library(jsonlite))
suppressPackageStartupMessages(library(splines))
num <- function(x) unname(as.vector(x))
out <- list()
set.seed(5)
x30 <- sort(round(runif(30, 0, 10), 3)); y30 <- sin(x30) + rnorm(30, sd = 0.3)
f <- smooth.spline(x30, y30, df = 7)
xg <- c(seq(-2, 12, by = 0.37), x30[c(1, 5, 30)], range(x30) + c(-1e-9, 1e-9))
cand_pred <- function(f, xnew, deriv) {
  kn <- f$fit$knot; nk <- f$fit$nk; cf <- f$fit$coef
  xs <- (xnew - f$fit$min) / f$fit$range
  res <- numeric(length(xs))
  inside <- xs >= 0 & xs <= 1
  if (any(inside)) res[inside] <- as.vector(splineDesign(kn, xs[inside], ord = 4, derivs = rep(deriv, sum(inside)), outer.ok = TRUE) %*% cf)
  if (any(!inside)) {
    for (i in which(!inside)) {
      b <- if (xs[i] < 0) 0 else 1
      v0 <- as.vector(splineDesign(kn, b, ord = 4, derivs = 0, outer.ok = TRUE) %*% cf)
      v1 <- as.vector(splineDesign(kn, b, ord = 4, derivs = 1, outer.ok = TRUE) %*% cf)
      res[i] <- if (deriv == 0) v0 + v1 * (xs[i] - b) else if (deriv == 1) v1 else 0
    }
  }
  res / f$fit$range^deriv
}
for (dv in 0:3) {
  p <- predict(f, xg, deriv = dv)
  out[[paste0("pred_deriv", dv)]] <- list(x = num(p$x), y = num(p$y), cand = cand_pred(f, xg, dv), maxdiff = max(abs(p$y - cand_pred(f, xg, dv))))
}
out$pred_default_x <- { p <- predict(f); list(x = num(p$x)[1:5], y = num(p$y)[1:5], n = length(p$x)) }
out$pred_deriv4 <- tryCatch(num(predict(f, c(1, 2), deriv = 4)$y), error = function(e) conditionMessage(e))
out$pred_deriv_neg <- tryCatch(num(predict(f, c(1, 2), deriv = -1)$y), error = function(e) conditionMessage(e))
out$pred_na <- tryCatch(num(predict(f, c(1, NA, 3))$y), error = function(e) conditionMessage(e))
out$pred_inf <- tryCatch(num(predict(f, c(1, Inf, -Inf))$y), error = function(e) conditionMessage(e))
out$pred_empty <- tryCatch(num(predict(f, numeric(0))$y), error = function(e) conditionMessage(e))
out$pred_atx <- list(a = num(predict(f, f$x)$y), b = num(f$y))
out$fitted_resid <- list(fitted = num(fitted(f))[1:5], resid = num(residuals(f))[1:5], y_minus = num(y30 - fitted(f))[1:5])
# the fit at a degree of freedom, with tied x: fitted() and residuals() are on the original data
fc <- smooth.spline(cars[[1]], cars[[2]], df = 5)
out$cars_fitted <- list(fitted = num(fitted(fc))[1:8], resid = num(residuals(fc))[1:8], f_y = num(fc$y)[1:3], n = length(fitted(fc)))
fk <- smooth.spline(cars[[1]], cars[[2]], df = 5, keep.data = FALSE)
out$keep_data_false <- list(fitted = tryCatch(num(fitted(fk))[1:3], error = function(e) conditionMessage(e)),
  residuals = tryCatch(num(residuals(fk))[1:3], error = function(e) conditionMessage(e)), names = names(fk))
fs <- smooth.spline(cars[[1]], cars[[2]], df = 5, keep.stuff = TRUE)
out$keep_stuff <- list(names = names(fs), auxLen = length(fs$auxMat))
out$names_all <- names(fc)
out$fit_names <- names(fc$fit)
out$class <- class(fc)
out$iparms_names <- names(fc$iparms)
# x as a list / matrix / y missing
out$xlist <- list(df = smooth.spline(list(x = x30, y = y30), df = 7)$df, df2 = smooth.spline(cbind(x30, y30), df = 7)$df)
out$y_missing <- { g <- smooth.spline(y30, df = 7); list(x = num(g$x)[1:4], df = g$df) }
# predictions with linear extrapolation of the fit at the ends (value, slope at the boundary)
b0 <- predict(f, range(x30), deriv = 0)$y; b1 <- predict(f, range(x30), deriv = 1)$y
out$boundary <- list(v = num(b0), s = num(b1), outside = num(predict(f, range(x30) + c(-2, 3))$y), manual = c(b0[1] - 2 * b1[1], b0[2] + 3 * b1[2]))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
