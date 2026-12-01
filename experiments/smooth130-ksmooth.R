# 1.30.0 experiment 4: ksmooth: kernel shape and cut-offs found with two-point designs, the box kernel's boundary,
# x.points / n.points / range.x, NA, ties, errors
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
try_run <- function(expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste0("ERROR: ", conditionMessage(e))),
    warning = function(cond) { w <<- c(w, conditionMessage(cond)); invokeRestart("muffleWarning") })
  if (is.list(r)) r <- list(x = num(r$x), y = num(r$y))
  list(value = r, warnings = w)
}
out <- list()
# kernel weight ratio w(d)/w(0): points at 0 (y = 0) and d (y = 1), evaluated at 0: fit = w(d)/(w(0) + w(d))
ds <- c(seq(0, 4, by = 0.125), 4.5, 5, 6, 8)
for (kern in c("box", "normal")) for (bw in c(1, 2.5)) {
  fits <- sapply(ds * bw, function(d) {
    r <- ksmooth(c(0, d), c(0, 1), kern, bandwidth = bw, x.points = 0)
    r$y
  })
  out[[sprintf("shape_%s_bw%g", kern, bw)]] <- list(d_over_bw = ds, fit = num(fits))
}
# the box boundary: d = 0.5 bw exactly, just inside and outside (bw = 1 and 0.1, 3)
for (bw in c(1, 0.1, 3, 0.7)) {
  h <- bw / 2
  ee <- c(-1e-9, -1e-12, 0, 1e-12, 1e-9) * bw
  out[[sprintf("box_edge_bw%g", bw)]] <- list(offsets = ee,
    fit = num(sapply(ee, function(e) ksmooth(c(0, h + e), c(0, 1), "box", bandwidth = bw, x.points = 0)$y)),
    fit_neg = num(sapply(ee, function(e) ksmooth(c(0, -(h + e)), c(0, 1), "box", bandwidth = bw, x.points = 0)$y)))
}
# the normal cut-off: where does the fit become exactly the single-point value / NA
x <- c(0, 1); y <- c(2, 5)
for (bw in c(1, 2)) out[[paste0("normal_far_bw", bw)]] <- list(d = c(1, 2, 3, 4, 5, 6) * bw,
  fit = num(sapply(c(1, 2, 3, 4, 5, 6) * bw, function(d) ksmooth(c(0), c(2), "normal", bandwidth = bw, x.points = d)$y)),
  fit2 = num(sapply(c(1, 2, 3, 4, 5, 6) * bw, function(d) ksmooth(c(0, 100), c(2, 5), "normal", bandwidth = bw, x.points = d)$y)))
# the sd: a normal kernel's quartiles at +-0.25 bw: weight ratio w(0.25bw)/w(0) = exp(-0.5 (0.25 bw / s)^2); report s from the ratio
# cars as an example, default arguments
sp <- cars[[1]]; di <- cars[[2]]
out$cars_box <- try_run(ksmooth(sp, di, "box"))
out$cars_normal2 <- try_run(ksmooth(sp, di, "normal", bandwidth = 2))
out$cars_normal5 <- try_run(ksmooth(sp, di, "normal", bandwidth = 5))
out$cars_box_bw3 <- try_run(ksmooth(sp, di, "box", bandwidth = 3))
# n.points, range.x, x.points
x <- c(1, 2, 4, 7, 8, 11); y <- c(3, 1, 4, 1, 5, 9)
out$npoints_default <- try_run(ksmooth(x, y, "normal", bandwidth = 3))
out$npoints_5 <- try_run(ksmooth(x, y, "normal", bandwidth = 3, n.points = 5))
out$npoints_1 <- try_run(ksmooth(x, y, "normal", bandwidth = 3, n.points = 1))
out$npoints_2 <- try_run(ksmooth(x, y, "box", bandwidth = 3, n.points = 2))
out$npoints_0 <- try_run(ksmooth(x, y, "normal", bandwidth = 3, n.points = 0))
out$range <- try_run(ksmooth(x, y, "normal", bandwidth = 3, n.points = 5, range.x = c(0, 20)))
out$range_rev <- try_run(ksmooth(x, y, "normal", bandwidth = 3, n.points = 5, range.x = c(20, 0)))
out$xpoints_unsorted <- try_run(ksmooth(x, y, "normal", bandwidth = 3, x.points = c(9, 2, 5, 2)))
out$xpoints_with_npoints <- try_run(ksmooth(x, y, "normal", bandwidth = 3, x.points = c(9, 2, 5), n.points = 3, range.x = c(100, 200)))
out$xpoints_empty <- try_run(ksmooth(x, y, "normal", bandwidth = 3, x.points = numeric(0)))
out$xpoints_na <- try_run(ksmooth(x, y, "normal", bandwidth = 3, x.points = c(2, NA)))
out$xpoints_inf <- try_run(ksmooth(x, y, "box", bandwidth = 3, x.points = c(2, Inf)))
# unsorted x, ties, weights of ties
xu <- c(8, 1, 4, 2, 11, 7); yu <- c(5, 3, 1, 1, 9, 4)
out$unsorted <- try_run(ksmooth(xu, yu, "normal", bandwidth = 3, n.points = 6))
out$sorted_ref <- try_run(ksmooth(x[order(xu)], y, "normal", bandwidth = 3, n.points = 6))
out$ties <- try_run(ksmooth(c(1, 1, 2, 2, 2, 5), c(1, 3, 2, 4, 6, 8), "normal", bandwidth = 2, n.points = 6))
out$ties_box <- try_run(ksmooth(c(1, 1, 2, 2, 2, 5), c(1, 3, 2, 4, 6, 8), "box", bandwidth = 2, n.points = 6))
# NA in the output (nothing in the window)
out$gap_box <- try_run(ksmooth(c(0, 1, 10, 11), c(1, 2, 3, 4), "box", bandwidth = 2, x.points = c(0, 5, 10)))
out$gap_normal <- try_run(ksmooth(c(0, 1, 10, 11), c(1, 2, 3, 4), "normal", bandwidth = 0.5, x.points = c(0, 5, 10)))
out$gap_normal_wide <- try_run(ksmooth(c(0, 1, 10, 11), c(1, 2, 3, 4), "normal", bandwidth = 2, x.points = c(0, 5, 10, 50)))
# bandwidth edge cases
out$bw0 <- try_run(ksmooth(x, y, "box", bandwidth = 0, x.points = x))
out$bw0n <- try_run(ksmooth(x, y, "normal", bandwidth = 0, x.points = x))
out$bw_neg <- try_run(ksmooth(x, y, "box", bandwidth = -1, x.points = x))
out$bw_huge <- try_run(ksmooth(x, y, "box", bandwidth = 1e9, x.points = x))
out$bw_huge_n <- try_run(ksmooth(x, y, "normal", bandwidth = 1e9, x.points = x))
out$bw_tiny <- try_run(ksmooth(x, y, "normal", bandwidth = 1e-9, x.points = x))
out$bw_na <- try_run(ksmooth(x, y, "normal", bandwidth = NA, x.points = x))
out$bw_vec <- try_run(ksmooth(x, y, "normal", bandwidth = c(1, 2), x.points = x))
# data edge cases
out$n1 <- try_run(ksmooth(2, 5, "normal", bandwidth = 1, n.points = 3))
out$n0 <- try_run(ksmooth(numeric(0), numeric(0), "normal", bandwidth = 1, x.points = 1))
out$na_y <- try_run(ksmooth(c(1, 2, 3), c(1, NA, 3), "normal", bandwidth = 2, x.points = 1:3))
out$na_x <- try_run(ksmooth(c(1, NA, 3), c(1, 2, 3), "normal", bandwidth = 2, x.points = 1:3))
out$inf_y <- try_run(ksmooth(c(1, 2, 3), c(1, Inf, 3), "normal", bandwidth = 2, x.points = 1:3))
out$length_mismatch <- try_run(ksmooth(c(1, 2, 3), c(1, 2), "normal", bandwidth = 2, x.points = 1:3))
out$kernel_abbrev <- try_run(ksmooth(x, y, "n", bandwidth = 3, x.points = x))
out$kernel_bad <- try_run(ksmooth(x, y, "gauss", bandwidth = 3, x.points = x))
out$y_missing <- try_run(ksmooth(cbind(x, y), kernel = "normal", bandwidth = 3, x.points = x))
# scale
out$scale_tiny <- try_run(ksmooth(x * 1e-8, y * 1e-8, "normal", bandwidth = 3e-8, x.points = x * 1e-8))
out$scale_huge <- try_run(ksmooth(x * 1e8, y * 1e8, "normal", bandwidth = 3e8, x.points = x * 1e8))
out$shift <- try_run(ksmooth(x + 1e9, y, "normal", bandwidth = 3, x.points = x + 1e9))
out$shift_box <- try_run(ksmooth(x + 1e9, y, "box", bandwidth = 3, x.points = x + 1e9))
out$integer <- try_run(ksmooth(1:6, c(3L, 1L, 4L, 1L, 5L, 9L), "normal", bandwidth = 2, x.points = 1:6))
# large n: a smooth normal fit does not need a huge window
set.seed(4)
xb <- sort(runif(500, 0, 100)); yb <- sin(xb / 10) + rnorm(500, sd = 0.2)
out$big_normal <- try_run(ksmooth(xb, yb, "normal", bandwidth = 5, n.points = 20))
out$big_box <- try_run(ksmooth(xb, yb, "box", bandwidth = 5, n.points = 20))
out$big_inputs <- list(x = num(xb), y = num(yb))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
