# 1.30.0 experiment 24: loess: span > 1 with 1, 2, 3 predictors (direct), normalize with n not a multiple of 10, parametric / drop.square,
# weights (zero, fractional), anova of two fits, enp.target, errors and warnings (messages), NA handling, degree 0 with two predictors
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
try_run <- function(expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste0("ERROR: ", conditionMessage(e))),
    warning = function(cond) { w <<- c(w, conditionMessage(cond)); invokeRestart("muffleWarning") })
  if (is.list(r) && !is.null(r$pars) && !is.null(r$enp) && !is.null(r$fitted) && !is.null(r$call)) r <- "ok (a fit object)"
  if (inherits(r, "anova")) r <- lapply(seq_len(nrow(r)), function(i) as.list(r[i, ]))
  list(value = r, warnings = w)
}
sumry <- function(f) list(fitted = num(fitted(f)), enp = f$enp, s = f$s, one.delta = f$one.delta, two.delta = f$two.delta, trace.hat = f$trace.hat,
  pars = f$pars[c("span", "degree", "family", "surface", "statistics")], parametric = f$pars$parametric, drop.square = f$pars$drop.square, normalize = f$pars$normalize)
out <- list()
set.seed(71)
mkdat <- function(n, p) { d <- as.data.frame(matrix(runif(n * p), n, p)); names(d) <- c("a", "b", "c", "e")[seq_len(p)]; d$y <- rowSums(sin(3 * as.matrix(d))) + rnorm(n, sd = 0.1); d }
dr <- loess.control(surface = "direct")
# span > 1
for (p in 1:3) {
  dat <- mkdat(60, p)
  fo <- as.formula(paste("y ~", paste(names(dat)[seq_len(p)], collapse = " + ")))
  for (sp in c(1, 1.5, 2, 4)) out[[sprintf("span_p%d_s%g", p, sp)]] <- list(dat = dat, res = try_run(sumry(loess(fo, dat, span = sp, degree = 2, control = dr))))
}
# normalize with n not a multiple of 10
for (n in c(33, 57, 64)) {
  dat <- mkdat(n, 2); dat$b <- dat$b * c(1) ; dat$a[1:3] <- dat$a[1:3] * 20   # outliers make the trimmed sd differ from the sd
  out[[sprintf("norm_n%d", n)]] <- list(dat = dat, res = try_run(sumry(loess(y ~ a + b, dat, span = 0.8, degree = 1, control = dr))))
}
# parametric and drop.square
dat <- mkdat(80, 2)
out$par_dat <- dat
out$par_a <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, parametric = "a", control = dr)))
out$par_b_deg1 <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, degree = 1, parametric = "b", control = dr)))
out$par_both <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, parametric = c("a", "b"), control = dr)))
out$par_num <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, parametric = 1, control = dr)))
out$par_lgl <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, parametric = c(TRUE, FALSE), control = dr)))
out$ds_a <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, drop.square = "a", control = dr)))
out$ds_both <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, drop.square = c("a", "b"), control = dr)))
out$par_ds <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, parametric = "a", drop.square = "a", control = dr)))
out$par_ds_b <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, parametric = "a", drop.square = "b", control = dr)))
out$par_interp <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, parametric = "a")))
out$ds_interp <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, drop.square = "a")))
out$deg0_2d <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, degree = 0, control = dr)))
out$deg1_2d <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, degree = 1, control = dr)))
out$nonorm_2d <- try_run(sumry(loess(y ~ a + b, dat, span = 0.8, normalize = FALSE, control = dr)))
out$p4 <- { d4 <- mkdat(100, 4); list(dat = d4, res = try_run(sumry(loess(y ~ a + b + c + e, d4, span = 0.9, degree = 1, control = dr)))) }
out$p5 <- try_run(loess(y ~ a + b + c + e + I(a * b), cbind(mkdat(100, 4)), span = 0.9))
# weights
d1 <- mkdat(50, 1)
out$w_dat <- d1
wts <- c(rep(1, 20), rep(2.5, 20), rep(0.4, 10))
out$w_frac <- try_run(sumry(loess(y ~ a, d1, weights = wts, span = 0.6, control = dr)))
out$w_frac_interp <- try_run(sumry(loess(y ~ a, d1, weights = wts, span = 0.6)))
out$w_zero <- try_run(sumry(loess(y ~ a, d1, weights = replace(wts, 1:5, 0), span = 0.6, control = dr)))
out$w_zero_interp <- try_run(sumry(loess(y ~ a, d1, weights = replace(wts, 1:5, 0), span = 0.6)))
out$w_scaled <- try_run(sumry(loess(y ~ a, d1, weights = wts * 100, span = 0.6, control = dr)))
out$w_neg <- try_run(sumry(loess(y ~ a, d1, weights = replace(wts, 1, -1), span = 0.6)))
out$w_na <- try_run(sumry(loess(y ~ a, d1, weights = replace(wts, 1, NA), span = 0.6)))
out$w_sym <- try_run(sumry(loess(y ~ a, d1, weights = wts, span = 0.6, family = "symmetric", control = dr)))
# anova
fa <- loess(y ~ a, d1, span = 0.8, degree = 1); fb <- loess(y ~ a, d1, span = 0.4, degree = 2)
fc_ <- loess(y ~ a, d1, span = 0.2, degree = 2)
an <- anova(fa, fb)
out$anova_ab <- list(tab = lapply(seq_len(nrow(an)), function(i) as.list(an[i, ])), names = names(an), attrs = lapply(attributes(an)[setdiff(names(attributes(an)), c("class", "row.names", "names"))], function(v) if (is.numeric(v)) num(v) else as.character(v)), rss = c(sum(residuals(fa)^2), sum(residuals(fb)^2)),
  d1 = c(fa$one.delta, fb$one.delta), d2 = c(fa$two.delta, fb$two.delta), enp = c(fa$enp, fb$enp), trace = c(fa$trace.hat, fb$trace.hat))
an2 <- anova(fb, fa)
out$anova_ba <- list(tab = lapply(seq_len(nrow(an2)), function(i) as.list(an2[i, ])))
out$anova_three <- try_run({ a3 <- anova(fa, fb, fc_); lapply(seq_len(nrow(a3)), function(i) as.list(a3[i, ])) })
out$anova_one <- try_run(anova(fa))
out$anova_different_data <- try_run(anova(fa, loess(y ~ a, d1[1:40, ], span = 0.4)))
# enp.target
for (et in c(3, 4, 6, 8)) { f <- loess(y ~ a, d1, enp.target = et, degree = 2); out[[sprintf("enp_target%g", et)]] <- list(span = f$pars$span, enp = f$enp) }
f <- loess(y ~ a, d1, enp.target = 4, degree = 1); out$enp_target4_d1 <- list(span = f$pars$span, enp = f$enp)
f <- loess(y ~ a, d1, enp.target = 4, span = 0.3); out$enp_target_and_span <- list(span = f$pars$span, enp = f$enp)
# errors and warnings
out$err_few <- try_run(loess(y ~ a, d1[1:3, ]))
out$err_few5 <- try_run(sumry(loess(y ~ a, d1[1:5, ])))
out$err_few8 <- try_run(sumry(loess(y ~ a, d1[1:8, ], span = 0.3)))
out$err_span0 <- try_run(loess(y ~ a, d1, span = 0))
out$err_spanneg <- try_run(loess(y ~ a, d1, span = -1))
out$err_deg3 <- try_run(loess(y ~ a, d1, degree = 3))
out$err_family <- try_run(loess(y ~ a, d1, family = "foo"))
out$err_surface <- try_run(loess(y ~ a, d1, control = loess.control(surface = "foo")))
out$na_y <- try_run(sumry(loess(y ~ a, replace(d1, 3, NA))))
out$na_y_df <- try_run({ dd <- d1; dd$y[3] <- NA; f <- loess(y ~ a, dd); list(n = f$n, len = length(fitted(f)), omit = if (is.null(f$na.action)) "none" else class(f$na.action)) })
out$na_x_df <- try_run({ dd <- d1; dd$a[3] <- NA; f <- loess(y ~ a, dd); length(fitted(f)) })
out$inf_x <- try_run({ dd <- d1; dd$a[3] <- Inf; loess(y ~ a, dd) })
out$const_x <- try_run(loess(y ~ a, data.frame(a = rep(1, 20), y = rnorm(20))))
out$const_y <- try_run(sumry(loess(y ~ a, data.frame(a = d1$a, y = rep(2, 50)))))
out$ties_x <- try_run(sumry(loess(y ~ a, data.frame(a = rep(1:5, each = 10), y = d1$y))))
out$few_unique_x <- try_run(sumry(loess(y ~ a, data.frame(a = rep(1:3, each = 10), y = d1$y[1:30]))))
out$two_unique_x <- try_run(sumry(loess(y ~ a, data.frame(a = rep(1:2, each = 10), y = d1$y[1:20]))))
out$no_predictor <- try_run(loess(y ~ 1, d1))
out$sym_iter1 <- try_run(sumry(loess(y ~ a, d1, family = "symmetric", control = loess.control(iterations = 1))))
out$sym_iter0 <- try_run(sumry(loess(y ~ a, d1, family = "symmetric", control = loess.control(iterations = 0))))
out$stat_none <- try_run({ f <- loess(y ~ a, d1, control = loess.control(statistics = "none")); list(enp = f$enp, s = f$s, one.delta = f$one.delta, trace = f$trace.hat) })
out$predict_none <- try_run({ f <- loess(y ~ a, d1, control = loess.control(statistics = "none")); predict(f, data.frame(a = 0.5), se = TRUE)$se.fit })
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
