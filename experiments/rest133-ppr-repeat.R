# 1.33.0 experiment 5b: the identical run of rest133-ppr.R, to see whether ppr is reproducible across runs (determinism).
# gcvspline, bass, span, df, gcvpen, weights, ww, several responses; the returned alpha, beta, gof, gofn, edf, yb, ys,
# fitted values; edge cases; determinism (the identical rest133-ppr-repeat.R gives the second run) and sensitivity
# (row order, a 1e-10 jitter, scale of x and y).
suppressPackageStartupMessages(library(jsonlite))
run <- function(expr) {
  warns <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  list(val = val, warnings = warns)
}
pp <- function(...) {
  r <- run(ppr(...))
  v <- r$val
  if (!is.null(v$error) && length(v) == 1) return(list(error = v$error, warnings = r$warnings))
  list(alpha = as.vector(v$alpha), alpha_dim = dim(v$alpha), alpha_dimnames = dimnames(v$alpha), beta = as.vector(v$beta), beta_dim = dim(v$beta),
       gof = v$gof, gofn = v$gofn, edf = v$edf, df = v$df, yb = v$yb, ys = v$ys, p = v$p, q = v$q, mu = v$mu, ml = v$ml,
       fitted = as.vector(v$fitted.values), residuals = as.vector(v$residuals), xnames = v$xnames, ynames = v$ynames,
       names = names(v), smod_len = length(v$smod), warnings = r$warnings)
}
area1 <- rock$area / 10000; peri1 <- rock$peri / 10000; shape <- rock$shape
lperm <- log(rock$perm)
X <- cbind(area1, peri1, shape)
out <- list(version = R.version.string)
out$rock <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5)
out$rock_default_maxterms <- pp(lperm ~ area1 + peri1 + shape, nterms = 2)
out$rock_nterms1 <- pp(lperm ~ area1 + peri1 + shape, nterms = 1)
out$rock_nterms3 <- pp(lperm ~ area1 + peri1 + shape, nterms = 3)
out$rock_nterms1_max4 <- pp(lperm ~ area1 + peri1 + shape, nterms = 1, max.terms = 4)
for (ol in 0:3) out[[paste0("rock_opt", ol)]] <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, optlevel = ol)
out$rock_bass5 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, bass = 5)
out$rock_bass10 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, bass = 10)
out$rock_span03 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, span = 0.3)
out$rock_span1 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, span = 1)
out$rock_spline_df5 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, sm.method = "spline")
out$rock_spline_df3 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, sm.method = "spline", df = 3)
out$rock_spline_df8 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, sm.method = "spline", df = 8)
out$rock_gcv <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, sm.method = "gcvspline")
out$rock_gcv2 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, sm.method = "gcv", gcvpen = 2)
out$rock_gcv_opt3 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, sm.method = "gcvspline", optlevel = 3)
out$rock_matrix <- pp(X, lperm, nterms = 2, max.terms = 5)
out$rock_weights <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, weights = rep(c(1, 2, 0.5), length.out = 48))
out$rock_weights_zero <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, weights = c(rep(0, 4), rep(1, 44)))
out$rock_weights_int_equiv <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5, weights = rep(2, 48))
# determinism and sensitivity
out$rock_rev <- pp(lperm[48:1] ~ area1[48:1] + peri1[48:1] + shape[48:1], nterms = 2, max.terms = 5)
set.seed(9)
out$rock_perm_idx <- sample(48)
pi <- out$rock_perm_idx
out$rock_perm <- pp(lperm[pi] ~ area1[pi] + peri1[pi] + shape[pi], nterms = 2, max.terms = 5)
jit <- ((1:48 * 7919) %% 97) / 97 * 1e-10
out$rock_jitter <- pp(lperm ~ I(area1 + jit) + peri1 + shape, nterms = 2, max.terms = 5)
out$rock_jitter_x2 <- pp(lperm ~ I(area1 * (1 + 1e-12)) + peri1 + shape, nterms = 2, max.terms = 5)
out$rock_xscale <- pp(lperm ~ I(area1 * 1e8) + I(peri1 * 1e8) + I(shape * 1e8), nterms = 2, max.terms = 5)
out$rock_xscale_small <- pp(lperm ~ I(area1 * 1e-8) + I(peri1 * 1e-8) + I(shape * 1e-8), nterms = 2, max.terms = 5)
out$rock_yscale <- pp(I(lperm * 1e8) ~ area1 + peri1 + shape, nterms = 2, max.terms = 5)
out$rock_yscale_small <- pp(I(lperm * 1e-8) ~ area1 + peri1 + shape, nterms = 2, max.terms = 5)
out$rock_yshift <- pp(I(lperm + 1e6) ~ area1 + peri1 + shape, nterms = 2, max.terms = 5)
out$rock_xshift <- pp(lperm ~ I(area1 + 100) + peri1 + shape, nterms = 2, max.terms = 5)
out$rock_xscale_one <- pp(lperm ~ I(area1 * 10) + peri1 + shape, nterms = 2, max.terms = 5)
# many random-looking designs: same data twice in one process
a1 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5)
a2 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5)
out$repeat_identical <- identical(a1, a2)
# a simulated example with a known ridge structure
set.seed(1)
n <- 100
x1 <- runif(n); x2 <- runif(n); x3 <- runif(n); x4 <- runif(n)
y <- sin(2 * (x1 + x2)) + 0.5 * (x3 - x4)^2 + rnorm(n, sd = 0.1)
d <- data.frame(y, x1, x2, x3, x4)
out$sim_data <- list(n = n, y = y, x1 = x1, x2 = x2, x3 = x3, x4 = x4)
out$sim_nt1 <- pp(y ~ x1 + x2 + x3 + x4, data = d, nterms = 1, max.terms = 3)
out$sim_nt2 <- pp(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 4)
out$sim_nt2_opt0 <- pp(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 4, optlevel = 0)
out$sim_nt2_opt1 <- pp(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 4, optlevel = 1)
out$sim_nt2_opt3 <- pp(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 4, optlevel = 3)
out$sim_spline <- pp(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 4, sm.method = "spline", df = 6)
out$sim_gcv <- pp(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 4, sm.method = "gcvspline")
# two responses
y2 <- cos(x1 - x2) + rnorm(n, sd = 0.1)
Y <- cbind(y, y2)
Xm <- cbind(x1, x2, x3, x4)
out$multi <- pp(Xm, Y, nterms = 2, max.terms = 3)
out$multi_ww <- pp(Xm, Y, nterms = 2, max.terms = 3, ww = c(1, 3))
out$multi_formula <- pp(cbind(y, y2) ~ x1 + x2 + x3 + x4, nterms = 2, max.terms = 3)
# edge cases
out$err_nterms0 <- pp(lperm ~ area1 + peri1 + shape, nterms = 0)
out$err_nterms_gt_max <- pp(lperm ~ area1 + peri1 + shape, nterms = 3, max.terms = 2)
out$err_nterms_missing <- pp(lperm ~ area1 + peri1 + shape)
out$err_na_x <- pp(lperm ~ I(replace(area1, 3, NA)) + peri1 + shape, nterms = 1)
out$err_na_matrix <- pp(cbind(replace(area1, 3, NA), peri1, shape), lperm, nterms = 1)
out$err_na_y <- pp(X, replace(lperm, 2, NA), nterms = 1)
out$err_span_neg <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, span = -1)
out$err_span_gt1 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, span = 2)
out$err_bass_11 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, bass = 11)
out$err_optlevel4 <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, optlevel = 4)
out$err_method <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, sm.method = "foo")
out$err_df_small <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, sm.method = "spline", df = 1)
out$err_gcvpen_neg <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, sm.method = "gcvspline", gcvpen = -1)
out$err_weights_neg <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, weights = c(-1, rep(1, 47)))
out$err_weights_len <- pp(lperm ~ area1 + peri1 + shape, nterms = 2, weights = rep(1, 10))
out$err_ww_len <- pp(Xm, Y, nterms = 2, ww = c(1, 2, 3))
out$p1 <- pp(lperm ~ area1, nterms = 1)
out$p1_nterms2 <- pp(lperm ~ area1, nterms = 2, max.terms = 3)
out$constant_y <- pp(X, rep(3, 48), nterms = 1)
out$constant_x <- pp(cbind(rep(1, 48), peri1, shape), lperm, nterms = 1)
out$collinear_x <- pp(cbind(area1, 2 * area1, shape), lperm, nterms = 1)
out$small_n10 <- pp(X[1:10, ], lperm[1:10], nterms = 1)
out$small_n6 <- pp(X[1:6, ], lperm[1:6], nterms = 1)
out$small_n4 <- pp(X[1:4, ], lperm[1:4], nterms = 1)
out$small_n2 <- pp(X[1:2, ], lperm[1:2], nterms = 1)
out$ties_x <- pp(cbind(round(area1 * 5) / 5, round(peri1 * 5) / 5, round(shape * 2) / 2), lperm, nterms = 2, max.terms = 3)
out$p_gt_n <- pp(matrix(c(1, 2, 3, 4, 5, 6, 7, 8, 9, 3, 1, 2, 9, 7, 8, 4, 6, 5, 5, 1, 4, 2, 6, 3), 6)[1:6, ], c(1, 3, 2, 5, 4, 6), nterms = 1)
out$factor_x <- pp(lperm ~ area1 + factor(rep(1:3, 16)), nterms = 1)
# predict and summary text
f <- ppr(lperm ~ area1 + peri1 + shape, nterms = 2, max.terms = 5)
out$print <- capture.output(print(f))
out$summary <- capture.output(print(summary(f)))
nd <- data.frame(area1 = c(0.05, 0.1, 0.9), peri1 = c(0.1, 0.2, 0.45), shape = c(0.1, 0.3, 0.5))
out$predict <- as.vector(predict(f, nd))
out$predict_train_equal_fitted <- max(abs(predict(f) - fitted(f)))
out$predict_extreme <- as.vector(predict(f, data.frame(area1 = c(-5, 5), peri1 = c(-5, 5), shape = c(-5, 5))))
# the ridge functions: smod layout lengths for the fit
out$smod_len <- length(f$smod)
out$smod_head <- f$smod[1:12]
out$smod_names <- names(f)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
