# check134-final-ties.R (1.34.0 final, experiments/check134-final-log.md): ties = "ordered" in approx, spline and
# splinefun. R's help: the x values are assumed to be already ordered (and unique) and ties are not checked but kept
# if present. Found here from the output: sorted unique x (as the default), sorted x with ties (inside and at the
# ends), unsorted x, missing values, the equally spaced points without xout, the list form list("ordered", mean),
# the spline methods and derivatives.
# Output: JSON on stdout. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
run <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  if (inherits(v, "err")) list(error = v[[1]], warnings = I(w)) else list(value = lapply(v, num), warnings = I(w))
}
xy <- function(r) list(x = r$x, y = r$y)
D <- list(
  unique = list(x = c(1, 2, 4, 5), y = c(1, 3, 2, 6)),
  ties_inside = list(x = c(1, 2, 2, 3, 4), y = c(1, 5, 3, 4, 6)),
  ties_three = list(x = c(1, 2, 2, 2, 3), y = c(1, 5, 3, 9, 4)),
  ties_left = list(x = c(1, 1, 2, 3), y = c(1, 5, 3, 4)),
  ties_right = list(x = c(1, 2, 3, 3), y = c(1, 5, 3, 4)),
  unsorted = list(x = c(3, 1, 2, 5), y = c(30, 10, 20, 50)),
  unsorted_ties = list(x = c(2, 1, 2, 3), y = c(5, 1, 3, 4)),
  na = list(x = c(1, 2, NA, 3, 4), y = c(1, 5, 7, NA, 6)))
XO <- c(0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5)
res <- list(R = R.version.string)
for (nm in names(D)) {
  d <- D[[nm]]
  res$approx[[nm]] <- list(
    ordered = run(xy(approx(d$x, d$y, xout = XO, ties = "ordered"))),
    ordered_rule2 = run(xy(approx(d$x, d$y, xout = XO, ties = "ordered", rule = 2))),
    ordered_const = run(xy(approx(d$x, d$y, xout = XO, ties = "ordered", method = "constant"))),
    ordered_const_f = run(xy(approx(d$x, d$y, xout = XO, ties = "ordered", method = "constant", f = 0.5, rule = 2))),
    ordered_n = run(xy(approx(d$x, d$y, n = 5, ties = "ordered"))),
    list_mean = run(xy(approx(d$x, d$y, xout = XO, ties = list("ordered", mean)))),
    mean = run(xy(approx(d$x, d$y, xout = XO, ties = mean))))
  res$spline[[nm]] <- list(
    ordered = run(xy(spline(d$x, d$y, xout = XO, ties = "ordered"))),
    ordered_natural = run(xy(spline(d$x, d$y, xout = XO, ties = "ordered", method = "natural"))),
    ordered_n = run(xy(spline(d$x, d$y, n = 5, ties = "ordered"))),
    mean = run(xy(spline(d$x, d$y, xout = XO, ties = mean))))
  sf <- function(method, deriv = 0) {
    f <- splinefun(d$x, d$y, method = method, ties = "ordered")
    list(y = f(XO, deriv = deriv))
  }
  res$splinefun[[nm]] <- list(
    fmm = run(sf("fmm")), fmm_d1 = run(sf("fmm", 1)), natural = run(sf("natural")), periodic = run(sf("periodic")),
    monoH.FC = run(sf("monoH.FC")), hyman = run(sf("hyman")))
}
# periodic and hyman need fitting data: y equal at the ends, monotone y
res$splinefun_extra <- list(
  periodic_unique = run({ f <- splinefun(c(1, 2, 4, 5), c(1, 3, 2, 1), method = "periodic", ties = "ordered"); list(y = f(XO)) }),
  periodic_ties = run({ f <- splinefun(c(1, 2, 2, 3, 5), c(1, 3, 2, 4, 1), method = "periodic", ties = "ordered"); list(y = f(XO)) }),
  hyman_unique = run({ f <- splinefun(c(1, 2, 4, 5), c(1, 2, 3, 6), method = "hyman", ties = "ordered"); list(y = f(XO)) }),
  hyman_ties = run({ f <- splinefun(c(1, 2, 2, 3, 5), c(1, 2, 3, 4, 6), method = "hyman", ties = "ordered"); list(y = f(XO)) }),
  monoH_ties = run({ f <- splinefun(c(1, 2, 2, 3, 5), c(1, 2, 3, 4, 6), method = "monoH.FC", ties = "ordered"); list(y = f(XO)) }))
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null", force = TRUE))
