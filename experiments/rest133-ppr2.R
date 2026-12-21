# 1.33.0 experiment 5c: designed probes for ppr: (1) one explanatory variable and one term: is the ridge function
# stats::supsmu of (x, y) (the dependency on 1.30.0's supsmu), with span and bass; (2) the smoothing-spline methods
# against smooth.spline with the same df; (3) weights (direct calls: experiment 5's wrapper broke the formula method's
# weights); (4) ties in the projected values; (5) max.terms < nterms and a few silent option values.
suppressPackageStartupMessages(library(jsonlite))
run <- function(expr) {
  warns <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  list(val = val, warnings = warns)
}
set.seed(1)
n <- 100
x1 <- runif(n); x2 <- runif(n); x3 <- runif(n); x4 <- runif(n)
y <- sin(2 * (x1 + x2)) + 0.5 * (x3 - x4)^2 + rnorm(n, sd = 0.1)
d <- data.frame(y, x1, x2, x3, x4)
out <- list(version = R.version.string)
cmp1 <- function(span, bass) {
  f <- ppr(y ~ x1, data = d, nterms = 1, span = span, bass = bass)
  s <- supsmu(x1, y, span = if (span == 0) "cv" else span, bass = bass)
  sf <- approx(s$x, s$y, xout = x1)$y
  list(ppr_fitted = as.vector(fitted(f)), supsmu_fitted = sf, gof = f$gof, rss_supsmu = sum((y - sf)^2), alpha = as.vector(f$alpha), beta = as.vector(f$beta),
       yb = f$yb, ys = f$ys, maxdiff = max(abs(as.vector(fitted(f)) - sf)))
}
out$p1_default <- cmp1(0, 0)
out$p1_span03 <- cmp1(0.3, 0)
out$p1_span05 <- cmp1(0.5, 0)
out$p1_bass5 <- cmp1(0, 5)
out$p1_bass10 <- cmp1(0, 10)
out$p1_span02_bass5 <- cmp1(0.2, 5)
# the fitted values are g(alpha' x) * beta * ys + yb: the standardisation: y -> (y - yb) / ys
f <- ppr(y ~ x1, data = d, nterms = 1)
out$p1_yb <- c(f$yb, mean(y))
out$p1_ys <- c(f$ys, sqrt(sum((y - mean(y))^2)), sqrt(mean((y - mean(y))^2)), sd(y))
zs <- (y - f$yb) / f$ys
sm <- supsmu(x1, zs)
out$p1_std_cand_fitted <- approx(sm$x, sm$y, xout = x1)$y * f$ys + f$yb
out$p1_std_cand_diff <- max(abs(out$p1_std_cand_fitted - as.vector(fitted(f))))
out$p1_beta_cand <- f$beta
# (1b) one term, several variables: the ridge function of the fitted projection is supsmu of (alpha' x, y)
f2 <- ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 1, max.terms = 1)
z <- as.vector(cbind(x1, x2, x3, x4) %*% f2$alpha)
s2 <- supsmu(z, y)
out$p4_alpha <- as.vector(f2$alpha)
out$p4_fitted <- as.vector(fitted(f2))
out$p4_supsmu_on_z <- approx(s2$x, s2$y, xout = z)$y
out$p4_diff <- max(abs(out$p4_fitted - out$p4_supsmu_on_z))
sz <- supsmu((z - mean(z)), (y - f2$yb) / f2$ys)
out$p4_std_cand <- approx(sz$x, sz$y, xout = z - mean(z))$y * f2$ys + f2$yb
out$p4_std_diff <- max(abs(out$p4_fitted - out$p4_std_cand))
out$p4_gof <- f2$gof
out$p4_rss_fitted <- sum((y - out$p4_fitted)^2)
out$p4_beta <- f2$beta
# (2) spline methods: p = 1, df fixed
for (dfv in c(3, 5, 8)) {
  fs <- ppr(y ~ x1, data = d, nterms = 1, sm.method = "spline", df = dfv)
  ss <- smooth.spline(x1, (y - fs$yb) / fs$ys, df = dfv)
  cf <- predict(ss, x1)$y * fs$ys + fs$yb
  out[[paste0("p1_spline_df", dfv)]] <- list(gof = fs$gof, edf = fs$edf, beta = fs$beta, alpha = as.vector(fs$alpha), fitted = as.vector(fitted(fs)),
                                             cand_fitted = cf, maxdiff = max(abs(cf - as.vector(fitted(fs)))), ss_df = ss$df, ss_lambda = ss$lambda)
}
fg <- ppr(y ~ x1, data = d, nterms = 1, sm.method = "gcvspline")
sg <- smooth.spline(x1, (y - fg$yb) / fg$ys)
out$p1_gcv <- list(gof = fg$gof, edf = fg$edf, fitted = as.vector(fitted(fg)), cand_fitted = predict(sg, x1)$y * fg$ys + fg$yb, ss_df = sg$df, ss_lambda = sg$lambda, cv = sg$cv.crit)
fg2 <- ppr(y ~ x1, data = d, nterms = 1, sm.method = "gcvspline", gcvpen = 2)
sg2 <- smooth.spline(x1, (y - fg2$yb) / fg2$ys, penalty = 2)
out$p1_gcv2 <- list(gof = fg2$gof, edf = fg2$edf, fitted = as.vector(fitted(fg2)), cand_fitted = predict(sg2, x1)$y * fg2$ys + fg2$yb, ss_df = sg2$df)
# (3) weights, direct calls
w <- rep(c(1, 2, 0.5, 3), length.out = n)
out$w1 <- run({ f <- ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 3, weights = w); list(gof = f$gof, gofn = f$gofn, alpha = as.vector(f$alpha), beta = as.vector(f$beta), yb = f$yb, ys = f$ys, fitted = as.vector(fitted(f))) })
out$w_const2 <- run({ f <- ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 3, weights = rep(2, n)); list(gof = f$gof, alpha = as.vector(f$alpha), beta = as.vector(f$beta), yb = f$yb, ys = f$ys) })
out$w_const1 <- run({ f <- ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 3); list(gof = f$gof, alpha = as.vector(f$alpha), beta = as.vector(f$beta), yb = f$yb, ys = f$ys) })
w0 <- c(rep(0, 10), rep(1, n - 10))
out$w_zero <- run({ f <- ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 3, weights = w0); list(gof = f$gof, alpha = as.vector(f$alpha), beta = as.vector(f$beta), yb = f$yb, fitted = as.vector(fitted(f))) })
out$w_zero_subset <- run({ f <- ppr(y ~ x1 + x2 + x3 + x4, data = d[11:n, ], nterms = 2, max.terms = 3); list(gof = f$gof, alpha = as.vector(f$alpha), beta = as.vector(f$beta), yb = f$yb) })
out$w_neg <- run(ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 1, weights = c(-1, rep(1, n - 1)))$gof)
out$w_len <- run(ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 1, weights = rep(1, 10))$gof)
out$w_frac_scaled <- run({ f <- ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 1, max.terms = 2, weights = w); g <- ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 1, max.terms = 2, weights = 3 * w); c(f$gof, g$gof, f$ys, g$ys) })
# (4) ties in the projection
xt <- round(x1 * 10) / 10
ft <- ppr(y ~ xt, data = d, nterms = 1)
st <- supsmu(xt, y)
out$ties_p1 <- list(gof = ft$gof, fitted = as.vector(fitted(ft)), supsmu_fitted = approx(st$x, st$y, xout = xt)$y, supsmu_x = st$x, supsmu_y = st$y)
# (5) options
out$ml_lt_nt <- run({ f <- ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 3, max.terms = 2); list(gof = f$gof, gofn = f$gofn, dim_alpha = dim(f$alpha), mu = f$mu, ml = f$ml, beta = as.vector(f$beta)) })
out$ml_eq_nt <- run({ f <- ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 2); list(gof = f$gof, gofn = f$gofn, mu = f$mu, ml = f$ml) })
out$optlevel_levels <- lapply(c(-1, 0, 1, 2, 3, 4, 5, 10), function(o) run(ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 3, optlevel = o)$gof))
out$bass_levels <- lapply(c(-1, 0, 0.5, 5, 10, 10.5, 11, 20), function(b) run(ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 3, bass = b)$gof))
out$span_levels <- lapply(c(-1, 0, 0.05, 0.5, 1, 1.5, 3), function(s) run(ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 3, span = s)$gof))
out$df_levels <- lapply(c(0, 1, 1.5, 2, 5, 20, 100), function(v) run(ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 3, sm.method = "spline", df = v)$gof))
out$gcvpen_levels <- lapply(c(-1, 0, 0.5, 1, 2, 10), function(v) run(ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 3, sm.method = "gcvspline", gcvpen = v)$gof))
# sensitivity: one 1e-9 jitter in x1, many repeats
sens <- numeric(0); alphas <- list()
for (k in 1:8) {
  set.seed(100 + k)
  dj <- d; dj$x1 <- dj$x1 + rnorm(n, sd = 1e-9)
  f <- ppr(y ~ x1 + x2 + x3 + x4, data = dj, nterms = 2, max.terms = 3)
  sens[k] <- f$gof; alphas[[k]] <- as.vector(f$alpha)
}
out$sens_jitter_gof <- sens
out$sens_jitter_alpha <- alphas
f0 <- ppr(y ~ x1 + x2 + x3 + x4, data = d, nterms = 2, max.terms = 3)
out$sens_base <- list(gof = f0$gof, alpha = as.vector(f0$alpha))
sens2 <- numeric(0)
for (k in 1:8) {
  set.seed(200 + k)
  dj <- d[sample(n), ]
  sens2[k] <- ppr(y ~ x1 + x2 + x3 + x4, data = dj, nterms = 2, max.terms = 3)$gof
}
out$sens_perm_gof <- sens2
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
