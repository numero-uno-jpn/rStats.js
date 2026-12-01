# 1.30.0 experiment 5: isoreg (yf, yc, iKnots, ties, unsorted x, edge cases) and the cut-off boundary of ksmooth's normal kernel
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
try_run <- function(expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste0("ERROR: ", conditionMessage(e))),
    warning = function(cond) { w <<- c(w, conditionMessage(cond)); invokeRestart("muffleWarning") })
  list(value = r, warnings = w)
}
iso <- function(x, y = NULL) {
  r <- try_run(if (is.null(y)) isoreg(x) else isoreg(x, y))
  v <- r$value
  if (is.character(v)) return(r)
  list(x = num(v$x), y = num(v$y), yf = num(v$yf), yc = num(v$yc), iKnots = num(v$iKnots), isOrd = v$isOrd, ord = num(v$ord),
       fitted = num(fitted(v)), residuals = num(residuals(v)), warnings = r$warnings)
}
out <- list()
out$help1 <- iso(c(1, 0, 4, 3, 3, 5, 4, 2, 0))
out$help3 <- iso(c(1, 0, 4, 3, 3, 5, 4, 2, 3))
out$help4 <- iso(1:10, c(5, 9, 1:2, 5:8, 3, 8))
out$sorted_x_y <- iso(c(1, 2, 3, 4, 5), c(5, 1, 3, 2, 8))
out$unsorted <- iso(c(3, 1, 5, 2, 4), c(3, 5, 8, 1, 2))
out$unsorted_sorted <- iso(c(1, 2, 3, 4, 5), c(5, 1, 3, 8, 2))
out$decreasing <- iso(c(5, 4, 3, 2, 1), c(1, 2, 3, 4, 5))
out$already_monotone <- iso(1:6, c(1, 2, 2, 3, 5, 9))
out$decreasing_y <- iso(1:6, c(9, 7, 5, 4, 2, 1))
out$constant <- iso(1:5, rep(2, 5))
# ties in x: stable order within ties? y order within a tied x matters in R's isoreg
out$ties_a <- iso(c(1, 2, 2, 3, 3, 3, 4), c(2, 5, 1, 4, 3, 2, 6))
out$ties_b <- iso(c(1, 2, 2, 3, 3, 3, 4), c(2, 1, 5, 2, 3, 4, 6))
out$ties_unsorted <- iso(c(3, 2, 1, 3, 2, 3, 4), c(4, 5, 2, 3, 1, 2, 6))
out$ties_tapply <- { set.seed(2); x <- sample((0:30) / 8); y <- exp(x); xr <- round(x); m <- isoreg(xr, y)
  list(yf_knots = num(m$yf[m$iKnots]), tapply_means = num(tapply(y, xr, mean)), n_knots = length(m$iKnots)) }
# y only
out$y_only <- iso(c(3, 1, 2, 5, 4, 6))
out$matrix_xy <- iso(cbind(c(3, 1, 2, 5, 4), c(1, 2, 3, 4, 3)))
out$list_xy <- iso(list(x = c(3, 1, 2, 5, 4), y = c(1, 2, 3, 4, 3)))
# edge
out$n1 <- iso(1, 5)
out$n2_up <- iso(1:2, c(1, 2))
out$n2_down <- iso(1:2, c(2, 1))
out$n0 <- iso(numeric(0), numeric(0))
out$na_y <- iso(1:4, c(1, NA, 3, 2))
out$na_x <- iso(c(1, NA, 3, 4), c(1, 2, 3, 2))
out$inf_y <- iso(1:4, c(1, Inf, 3, 2))
out$ninf_y <- iso(1:4, c(1, 5, -Inf, 2))
out$huge_sum <- iso(1:4, c(1e308, 1e308, 1, 1))
out$length_mismatch <- iso(1:4, c(1, 2, 3))
out$integer <- iso(1:5, c(5L, 1L, 3L, 2L, 4L))
out$logical <- iso(1:4, c(TRUE, FALSE, TRUE, TRUE))
out$scale_tiny <- iso(1:6, c(5, 1, 4, 2, 8, 6) * 1e-300)
out$scale_huge <- iso(1:6, c(5, 1, 4, 2, 8, 6) * 1e300)
out$shift <- iso(1:6, c(5, 1, 4, 2, 8, 6) + 1e15)
out$shift_frac <- iso(1:6, c(5, 1, 4, 2, 8, 6) / 10 + 1e8)
# precision of the running sums: a long vector
set.seed(8)
yb <- cumsum(rnorm(2000)) ; xb <- 1:2000
mb <- isoreg(xb, yb)
out$big <- list(n_knots = length(mb$iKnots), iKnots_head = num(mb$iKnots)[1:10], yf_head = num(mb$yf)[1:10], sum_yf = sum(mb$yf), sum_y = sum(yb), y_head = num(yb)[1:10])
# normal kernel's cut-off boundary of ksmooth: a point at exactly 4 * 0.3706506 * bw
bw <- 1; cut <- 4 * 0.3706506 * bw
ee <- c(-1e-9, -1e-12, 0, 1e-12, 1e-9)
out$ks_cut <- list(offsets = ee, fit = num(sapply(ee, function(e) ksmooth(0, 7, "normal", bandwidth = bw, x.points = cut + e)$y)))
out$ks_cut2 <- list(offsets = ee, fit = num(sapply(ee, function(e) ksmooth(c(0, 0.01), c(7, 1), "normal", bandwidth = 2, x.points = 4 * 0.3706506 * 2 + e)$y)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
