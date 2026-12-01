# 1.33.0 experiment 3b: designed probes after experiment 3: (1) backSpline's rule (the coefficients' structure: the
# value, slope and curvature of the inverse at the knots against the spline's own values), (2) interpSpline with
# `period`, (3) the smallest n of periodicSpline, (4) the B-spline representation's knots and coefficients against a
# direct solve (natural conditions: second derivative zero at both ends).
suppressPackageStartupMessages(library(jsonlite))
library(splines)
cv <- function(x) {
  if (identical(sort(names(x)), c("x", "y")) && !is.data.frame(x)) return(list(x = as.vector(x$x), y = as.vector(x$y)))
  if (is.list(x)) return(lapply(x, cv))
  if (is.null(x)) return(NULL)
  if (is.matrix(x)) return(list(dim = dim(x), values = as.vector(x)))
  as.vector(x)
}
run <- function(expr) tryCatch(expr, error = function(e) list(error = conditionMessage(e)))
out <- list(version = R.version.string)
# (1) backSpline
x1 <- c(1, 2, 3, 4, 5, 6)
lin <- backSpline(interpSpline(x1, 2 * x1 + 1))
out$back_linear <- list(knots = lin$knots, coef = cv(lin$coefficients))
cub <- backSpline(interpSpline(x1, x1^3))
out$back_cubic <- list(knots = cub$knots, coef = cv(cub$coefficients))
ex <- backSpline(interpSpline(x1, exp(x1 / 3)))
out$back_exp <- list(knots = ex$knots, coef = cv(ex$coefficients))
ip <- interpSpline(x1, exp(x1 / 3))
pp <- polySpline(ip)
out$back_exp_forward <- cv(pp$coefficients)
# derivatives of the inverse at the knots, from the forward spline: 1 / f', -f'' / f'^3
fd1 <- predict(ip, x1, deriv = 1)$y
fd2 <- predict(ip, x1, deriv = 2)$y
fd3 <- predict(ip, x1, deriv = 3)$y
out$fwd_d1 <- fd1; out$fwd_d2 <- fd2; out$fwd_d3 <- fd3
out$cand_c1 <- 1 / fd1
out$cand_c2 <- -fd2 / (2 * fd1^3)
out$cand_c3 <- (2 * fd2^2 - fd1 * fd3) / (6 * fd1^5)
# predictions of the inverse at the knots and between
yy <- c(exp(1 / 3), 1.5, 2, 3, 4, exp(2))
out$back_exp_pred <- cv(predict(ex, yy))
out$back_exp_true <- log(yy) * 3
# second derivative / third derivative of the inverse at several points
out$back_exp_pred_d1 <- cv(predict(ex, yy, deriv = 1))
out$back_exp_pred_d2 <- cv(predict(ex, yy, deriv = 2))
out$back_exp_pred_d3 <- cv(predict(ex, yy, deriv = 3))
# a decreasing spline and unequal spacing
x2 <- c(1, 1.5, 3, 4.2, 7)
y2 <- c(0.5, 1.7, 2.0, 4.4, 9.1)
b2 <- backSpline(interpSpline(x2, y2))
out$back_unequal <- list(knots = b2$knots, coef = cv(b2$coefficients))
i2 <- interpSpline(x2, y2)
out$fwd2_d1 <- predict(i2, x2, deriv = 1)$y
out$fwd2_d2 <- predict(i2, x2, deriv = 2)$y
out$fwd2_d3 <- predict(i2, x2, deriv = 3)$y
out$fwd2_poly <- cv(polySpline(i2)$coefficients)
# (2) interpSpline with period against periodicSpline and the natural spline
xp <- c(1, 2, 4, 5, 7)
yp <- c(1, 3, 2, 6, 1)
a <- interpSpline(xp, yp, period = 6.5)
b <- periodicSpline(xp, yp, period = 6.5)
n <- interpSpline(xp, yp)
out$ip_period_class <- class(a)
out$ip_period_names <- names(a)
out$ip_natural_class <- class(n)
out$ip_period_pred <- cv(predict(a, c(0.5, 3, 8, 12)))
out$ps_period_pred <- cv(predict(b, c(0.5, 3, 8, 12)))
out$ip_natural_pred <- cv(predict(n, c(0.5, 3, 8, 12)))
out$ip_period_na_period <- run(class(interpSpline(xp, yp, period = NA)))
out$ip_period_bspline <- run(class(interpSpline(xp, yp, period = 6.5, bSpline = TRUE)))
# (3) smallest n of periodicSpline, default ord 4
for (m in 2:8) {
  xs <- seq(0, 5, length.out = m + 1)[1:m]
  r <- run(periodicSpline(xs, sin(xs), period = 6))
  out[[paste0("ps_n", m)]] <- if (!is.null(r$error)) r$error else list(class = class(r), ncoef = length(r$coefficients), knots = r$knots)
}
for (m in 2:5) {
  xs <- seq(0, 5, length.out = m + 1)[1:m]
  r <- run(periodicSpline(xs, sin(xs), period = 6, ord = 2L))
  out[[paste0("ps_ord2_n", m)]] <- if (!is.null(r$error)) r$error else list(class = class(r), ncoef = length(r$coefficients), knots = r$knots)
}
# the endpoint: x spans exactly one period / more
out$ps_exact_period <- run(class(periodicSpline(c(0, 1, 2, 3, 6), c(1, 2, 3, 4, 5), period = 6)))
out$ps_less_than_period <- run(class(periodicSpline(c(0, 1, 2, 3, 5.99), c(1, 2, 3, 4, 5), period = 6)))
# interpSpline: the B-spline knots and coefficients against a direct solve (natural end conditions)
xi <- c(1, 2, 4, 5, 7, 8, 10)
yi <- c(1, 3, 2, 6, 5, 8, 9)
ib <- interpSpline(xi, yi, bSpline = TRUE)
kn <- ib$knots
des <- splineDesign(kn, xi, 4)
d2 <- splineDesign(kn, c(xi[1], xi[7]), 4, derivs = c(2, 2), outer.ok = TRUE)
sol <- solve(rbind(des, d2), c(yi, 0, 0))
out$ib_coef <- ib$coefficients
out$ib_direct <- as.vector(sol)
out$ib_knots_cand <- c(2 * xi[1] - xi[4:2], xi, 2 * xi[7] - xi[6:4])
out$ib_knots <- kn
# the bSpline for n = 4 and n = 5
for (m in 4:5) { i <- interpSpline(xi[1:m], yi[1:m], bSpline = TRUE); out[[paste0("ib_n", m)]] <- list(knots = i$knots, coef = i$coefficients) }
# spline with an Inf, large scale and shift in x
out$ip_shift <- run(cv(predict(interpSpline(xi + 1e6, yi), c(1e6 + 3, 1e6 + 4.5))))
out$ip_shift_ref <- cv(predict(interpSpline(xi, yi), c(3, 4.5)))
out$ip_scale <- run(cv(predict(interpSpline(xi * 1e3, yi), c(3e3, 4.5e3))))
out$ip_scale_small <- run(cv(predict(interpSpline(xi / 1e3, yi), c(3e-3, 4.5e-3))))
out$ip_scale_big <- run(cv(predict(interpSpline(xi * 1e5, yi), c(3e5, 4.5e5))))
out$ip_y_scale <- run(cv(predict(interpSpline(xi, yi * 1e10), c(3, 4.5))))
# predict outside the range for each representation: natural extrapolation (linear)
out$ip_extrap <- cv(predict(ip, c(-5, 0, 7, 8)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
