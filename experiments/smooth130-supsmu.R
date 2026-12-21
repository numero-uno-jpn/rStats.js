# 1.30.0 experiment 6: supsmu on ordinary and edge inputs: span "cv" / numeric, bass, periodic, weights, ties, NA, small n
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
set.seed(21)
n <- 60
x <- sort(runif(n, 0, 10)); y <- sin(x) + rnorm(n, sd = 0.3)
out$inputs <- list(x = x, y = y)
out$cv <- try_run(supsmu(x, y))
for (b in c(1, 3, 5, 7, 10)) out[[paste0("bass", b)]] <- try_run(supsmu(x, y, bass = b))
for (s in c(0.05, 0.1, 0.2, 0.3, 0.5, 0.9, 1)) out[[paste0("span", s)]] <- try_run(supsmu(x, y, span = s))
out$span_bass <- try_run(supsmu(x, y, span = 0.3, bass = 5))
# weights
w <- c(rep(1, 20), rep(3, 20), rep(0.5, 20))
out$wt <- try_run(supsmu(x, y, wt = w))
out$wt_span <- try_run(supsmu(x, y, wt = w, span = 0.3))
out$wt_zero <- try_run(supsmu(x, y, wt = c(rep(0, 10), rep(1, 50))))
out$wt_zero_span <- try_run(supsmu(x, y, wt = c(rep(0, 10), rep(1, 50)), span = 0.3))
out$wt_scaled <- try_run(supsmu(x, y, wt = w * 100))
out$wt_negative <- try_run(supsmu(x, y, wt = c(-1, rep(1, 59))))
out$wt_len <- try_run(supsmu(x, y, wt = w[1:10]))
# periodic
xp <- sort(runif(50)); yp <- sin(2 * pi * xp) + rnorm(50, sd = 0.2)
out$periodic_inputs <- list(x = xp, y = yp)
out$periodic <- try_run(supsmu(xp, yp, periodic = TRUE))
out$periodic_span <- try_run(supsmu(xp, yp, periodic = TRUE, span = 0.2))
out$nonperiodic_same <- try_run(supsmu(xp, yp))
out$periodic_bad_range <- try_run(supsmu(xp * 3, yp, periodic = TRUE))
out$periodic_neg <- try_run(supsmu(xp - 0.5, yp, periodic = TRUE))
# ties
xt <- c(1, 1, 2, 2, 2, 3, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 12, 12)
yt <- c(2, 3, 4, 5, 3, 6, 7, 5, 8, 9, 7, 8, 11, 10, 12, 13, 11, 15, 14, 16)
out$ties_inputs <- list(x = xt, y = yt)
out$ties_cv <- try_run(supsmu(xt, yt))
out$ties_span <- try_run(supsmu(xt, yt, span = 0.3))
out$ties_span_small <- try_run(supsmu(xt, yt, span = 0.1))
out$ties_all <- try_run(supsmu(rep(1:5, each = 8), rep(c(1, 4, 2, 5, 3, 3, 2, 6), 5)))
# unsorted x
set.seed(3)
ix <- sample(n)
out$unsorted <- try_run(supsmu(x[ix], y[ix]))
# NA
yn <- y; yn[c(3, 30)] <- NA
out$na_y <- try_run(supsmu(x, yn))
xn <- x; xn[5] <- NA
out$na_x <- try_run(supsmu(xn, y))
out$inf_y <- try_run(supsmu(x, replace(y, 4, Inf)))
out$na_wt <- try_run(supsmu(x, y, wt = replace(w, 7, NA)))
# small n
for (m in 0:12) {
  xs <- (1:m) * 1.5; ys <- c(3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8)[seq_len(m)]
  out[[paste0("n", m)]] <- try_run(supsmu(xs, ys))
  out[[paste0("n", m, "_span")]] <- try_run(supsmu(xs, ys, span = 0.4))
}
# n between 12 and 40 with cv (the Fortran remark: n < 40 use a fixed span)
for (m in c(15, 25, 39, 40, 41)) {
  xs <- 1:m; ys <- sin(xs / 3) + ((xs * 7919) %% 13) / 13
  out[[paste0("cv_n", m)]] <- try_run(supsmu(xs, ys))
  out[[paste0("cv_n", m, "_inputs")]] <- list(x = xs, y = ys)
}
# constant y, constant x, perfect line
out$const_y <- try_run(supsmu(1:30, rep(2, 30)))
out$const_x <- try_run(supsmu(rep(1, 30), 1:30))
out$line <- try_run(supsmu(1:30, 2 * (1:30) + 1))
out$line_span <- try_run(supsmu(1:30, 2 * (1:30) + 1, span = 0.2))
# scale
out$scale_tiny_x <- try_run(supsmu(x * 1e-8, y))
out$scale_huge_x <- try_run(supsmu(x * 1e8, y))
out$scale_tiny_y <- try_run(supsmu(x, y * 1e-8))
out$scale_huge_y <- try_run(supsmu(x, y * 1e8))
out$shift_x <- try_run(supsmu(x + 1e8, y))
out$shift_y <- try_run(supsmu(x, y + 1e8))
# argument checks
out$span_neg <- try_run(supsmu(x, y, span = -0.1))
out$span_gt1 <- try_run(supsmu(x, y, span = 1.5))
out$span_str <- try_run(supsmu(x, y, span = "foo"))
out$bass_neg <- try_run(supsmu(x, y, bass = -1))
out$bass_gt10 <- try_run(supsmu(x, y, bass = 12))
out$len_mismatch <- try_run(supsmu(x, y[1:10]))
out$y_missing <- try_run(supsmu(cbind(x, y)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
