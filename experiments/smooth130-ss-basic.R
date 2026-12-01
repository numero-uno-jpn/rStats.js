# 1.30.0 experiment 7: smooth.spline basics: every component of the fit for spar, lambda, df, GCV and CV, the knots
# (all.knots, nknots, .nknots.smspl), weights and tied x
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
try_run <- function(expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste0("ERROR: ", conditionMessage(e))),
    warning = function(cond) { w <<- c(w, conditionMessage(cond)); invokeRestart("muffleWarning") })
  list(value = r, warnings = w)
}
ss <- function(...) {
  r <- try_run(smooth.spline(...))
  f <- r$value
  if (is.character(f)) return(r)
  list(x = num(f$x), y = num(f$y), w = num(f$w), yin = num(f$yin), n = f$n, lev = num(f$lev), cv = f$cv,
       cv.crit = f$cv.crit, pen.crit = f$pen.crit, crit = f$crit, df = f$df, spar = f$spar, ratio = f$ratio,
       lambda = f$lambda, iparms = as.list(f$iparms), tol = f$tol,
       knot = num(f$fit$knot), nk = f$fit$nk, coef = num(f$fit$coef), min = f$fit$min, range = f$fit$range,
       fitted = num(fitted(f)), residuals = num(residuals(f)), data_x = num(f$data$x), data_y = num(f$data$y), data_w = num(f$data$w),
       warnings = r$warnings)
}
out <- list()
sp <- cars[[1]]; di <- cars[[2]]
out$inputs_cars <- list(x = sp, y = di)
# n = 30, no ties
set.seed(5)
x30 <- sort(round(runif(30, 0, 10), 3)); y30 <- sin(x30) + rnorm(30, sd = 0.3)
out$inputs30 <- list(x = x30, y = y30)
for (sparv in c(-0.5, 0, 0.2, 0.5, 0.8, 1, 1.5)) out[[paste0("s30_spar", sparv)]] <- ss(x30, y30, spar = sparv)
out$s30_gcv <- ss(x30, y30)
out$s30_cv <- ss(x30, y30, cv = TRUE)
out$s30_cvNA <- ss(x30, y30, cv = NA)
out$s30_df5 <- ss(x30, y30, df = 5)
out$s30_df8 <- ss(x30, y30, df = 8.5)
out$s30_df2 <- ss(x30, y30, df = 2)
out$s30_df29 <- ss(x30, y30, df = 29)
out$s30_lambda <- ss(x30, y30, lambda = 1e-4)
out$s30_lambda2 <- ss(x30, y30, lambda = 0.01)
out$s30_lambda_cv <- ss(x30, y30, lambda = 0.01, cv = TRUE)
out$s30_penalty <- ss(x30, y30, penalty = 2)
out$s30_dfoffset <- ss(x30, y30, df.offset = 2)
out$s30_dfoffset_pen <- ss(x30, y30, df.offset = 1, penalty = 1.5)
# weights
w30 <- rep(c(1, 2, 0.5), 10)
out$s30_w_spar <- ss(x30, y30, w = w30, spar = 0.5)
out$s30_w_gcv <- ss(x30, y30, w = w30)
out$s30_w_scaled <- ss(x30, y30, w = w30 * 7, spar = 0.5)
out$s30_w0 <- ss(x30, y30, w = c(rep(0, 5), rep(1, 25)), spar = 0.5)
# cars (ties!)
out$cars_gcv <- ss(sp, di)
out$cars_cv <- ss(sp, di, cv = TRUE)
out$cars_df10 <- ss(sp, di, df = 10)
out$cars_spar0.5 <- ss(sp, di, spar = 0.5)
out$cars_lambda <- ss(sp, di, lambda = 0.001)
out$cars_cvNA <- ss(sp, di, spar = 0.5, cv = NA)
out$cars_w <- ss(sp, di, w = rep(c(1, 3), 25), spar = 0.5)
# knots
out$knot_all30 <- ss(x30, y30, all.knots = TRUE, spar = 0.5)
out$knot_5 <- ss(x30, y30, nknots = 5, spar = 0.5)
out$knot_10 <- ss(x30, y30, nknots = 10, spar = 0.5)
out$knot_30 <- ss(x30, y30, nknots = 30, spar = 0.5)
out$knot_4 <- ss(x30, y30, nknots = 4, spar = 0.5)
out$knot_3 <- ss(x30, y30, nknots = 3, spar = 0.5)
out$knot_31 <- ss(x30, y30, nknots = 31, spar = 0.5)
out$knot_fun <- ss(x30, y30, nknots = function(n) 12, spar = 0.5)
out$knot_vec <- ss(x30, y30, all.knots = c(0.1, 0.3, 0.5, 0.7, 0.9), spar = 0.5)
set.seed(6)
x100 <- sort(runif(100, 0, 1)); y100 <- sin(6 * x100) + rnorm(100, sd = 0.2)
out$inputs100 <- list(x = x100, y = y100)
out$s100_gcv <- ss(x100, y100)
out$s100_spar <- ss(x100, y100, spar = 0.6)
out$s100_all <- ss(x100, y100, spar = 0.6, all.knots = TRUE)
out$s100_df7 <- ss(x100, y100, df = 7)
set.seed(7)
x300 <- sort(runif(300, 0, 5)); y300 <- cos(x300) + rnorm(300, sd = 0.3)
out$inputs300 <- list(x = x300, y = y300)
out$s300_spar <- ss(x300, y300, spar = 0.5)
out$s300_gcv <- ss(x300, y300)
# .nknots.smspl
nn <- c(1:60, seq(61, 400, by = 7), seq(400, 4000, by = 100), 5000, 10000, 100000, 1e6)
out$nknots_table <- list(n = nn, nk = sapply(nn, .nknots.smspl))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
