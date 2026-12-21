# 1.30.0 experiment 15: smooth.spline's knots (which unique x are inner knots when all.knots = FALSE), the number of knots
# .nknots.smspl, the tolerance grouping of x, tied x representatives; candidate rules checked against R's fit$knot
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
out <- list()
# candidate: indices floor(seq(1, nx, length.out = nknots)) into the sorted unique x, scaled to [0,1]
cand_knots <- function(xs, nkn) {
  idx <- floor(seq(1, length(xs), length.out = nkn))
  xs[idx]
}
nk_rule <- function(n) {
  if (n < 50) return(n)
  a1 <- log2(50); a2 <- log2(100); a3 <- log2(140); a4 <- log2(200)
  if (n < 200) trunc(2^(a1 + (a2 - a1) * (n - 50) / 150))
  else if (n < 800) trunc(2^(a2 + (a3 - a2) * (n - 200) / 600))
  else if (n < 3200) trunc(2^(a3 + (a4 - a3) * (n - 800) / 2400))
  else trunc(200 + (n - 3200)^0.2)
}
nn <- 1:6000
ref_nk <- sapply(nn, .nknots.smspl)
cand_nk <- sapply(nn, nk_rule)
out$nknots_mismatch <- nn[ref_nk != cand_nk]
out$nknots_mismatch_ref <- ref_nk[ref_nk != cand_nk]
out$nknots_mismatch_cand <- cand_nk[ref_nk != cand_nk]
out$nknots_anchor <- list(n = c(49, 50, 51, 100, 199, 200, 201, 799, 800, 801, 3199, 3200, 3201), nk = sapply(c(49, 50, 51, 100, 199, 200, 201, 799, 800, 801, 3199, 3200, 3201), .nknots.smspl))
# knots: random x of several sizes with several nknots
chk <- function(name, x, y, nknots) {
  f <- smooth.spline(x, y, nknots = nknots, spar = 0.7)
  ux <- sort(unique(x)); xs <- (ux - min(ux)) / diff(range(ux))
  nkn <- if (is.function(nknots)) nknots(length(ux)) else nknots
  ck <- cand_knots(xs, nkn)
  kn_ref <- f$fit$knot
  inner_ref <- kn_ref[4:(length(kn_ref) - 3)]
  out[[name]] <<- list(nx = length(ux), nkn = nkn, ok = isTRUE(all.equal(inner_ref, ck, tolerance = 1e-14)), nk_ref = f$fit$nk, len_inner_ref = length(inner_ref), len_cand = length(ck))
}
set.seed(11)
for (nx in c(10, 31, 57, 100, 143, 250)) {
  x <- sort(runif(nx)); y <- sin(5 * x) + rnorm(nx, sd = 0.2)
  for (nkn in unique(c(4, 5, 7, 10, 17, nx %/% 2, nx - 1, nx))) if (nkn >= 4 && nkn <= nx) chk(sprintf("nx%d_nk%d", nx, nkn), x, y, nkn)
  chk(sprintf("nx%d_default", nx), x, y, .nknots.smspl)
}
# ties: x repeated, knots from the unique values
x <- rep(sort(runif(80)), each = 3); y <- sin(5 * x) + rnorm(240, sd = 0.2)
chk("ties80x3_default", x, y, .nknots.smspl)
chk("ties80x3_nk12", x, y, 12)
# all.knots = TRUE with 120 unique x: inner knots are all unique x
x <- sort(runif(120)); y <- sin(5 * x) + rnorm(120, sd = 0.2)
f <- smooth.spline(x, y, all.knots = TRUE, spar = 0.7)
out$all120 <- list(nk = f$fit$nk, n_inner = length(f$fit$knot) - 6)
# numeric all.knots (documented: strictly increasing on [0, 1], not repeating the boundary knots)
f <- smooth.spline(x, y, all.knots = c(0, 0.2, 0.4, 0.6, 0.8, 1), spar = 0.7)
out$numeric_knots <- list(nk = f$fit$nk, knot = num(f$fit$knot), df = f$df)
f <- try(smooth.spline(x, y, all.knots = c(0.1, 0.5, 1), spar = 0.7), silent = TRUE)
out$numeric_knots_bad <- if (inherits(f, "try-error")) conditionMessage(attr(f, "condition")) else "ok"
f <- try(smooth.spline(x, y, all.knots = c(0, 0.5, 0.5, 1), spar = 0.7), silent = TRUE)
out$numeric_knots_dup <- if (inherits(f, "try-error")) conditionMessage(attr(f, "condition")) else list(nk = f$fit$nk)
# the tolerance grouping: x within tol are one value; which x represents the group?
xt <- c(1, 2, 2 + 1e-9, 3, 4, 5, 5 - 2e-9, 6, 7, 8)
yt <- c(1, 4, 6, 3, 5, 7, 9, 2, 8, 6)
f <- smooth.spline(xt, yt, spar = 0.5)
out$tol_group <- list(x = num(f$x), w = num(f$w), yin = num(f$yin), tol = f$tol, n = f$n, data_x = num(f$data$x))
f <- smooth.spline(xt, yt, spar = 0.5, tol = 1e-12)
out$tol_group_small <- list(x = num(f$x), w = num(f$w), tol = f$tol)
f <- smooth.spline(c(2 + 1e-9, 1, 2, 3, 4, 5), c(6, 1, 4, 3, 5, 7), spar = 0.5)
out$tol_first_order <- list(x = num(f$x), yin = num(f$yin), w = num(f$w))
f <- smooth.spline(c(3, 1, 2, 3, 4, 5, 3), c(6, 1, 4, 3, 5, 7, 9), spar = 0.5)
out$unsorted_ties <- list(x = num(f$x), yin = num(f$yin), w = num(f$w), data_x = num(f$data$x), fitted = num(fitted(f)), resid = num(residuals(f)))
f <- smooth.spline(c(3, 1, 2, 3, 4, 5, 3), c(6, 1, 4, 3, 5, 7, 9), w = c(1, 2, 3, 4, 1, 2, 3), spar = 0.5)
out$unsorted_ties_w <- list(x = num(f$x), yin = num(f$yin), w = num(f$w), data_w = num(f$data$w))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
