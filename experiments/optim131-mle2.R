# 1.31.0 experiment 12: mle profile (the grid: z values, number of steps, del, zmax, maxsteps, alpha) and confint
# (interpolation), fixed parameters, bounds, a profile that does not reach the level. Public calls and slots only.
suppressPackageStartupMessages(library(stats4))
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) {
  warns <- character(0)
  val <- withCallingHandlers(
    tryCatch(expr, error = function(e) structure(list(message = conditionMessage(e)), class = "caught")),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (inherits(val, "caught")) list(error = val$message, warnings = I(warns)) else list(value = val, warnings = I(warns))
}
qci <- function(...) { r <- NULL; invisible(capture.output(r <- confint(...))); r }
prof <- function(fit, ...) { p <- profile(fit, ...); lapply(p@profile, function(d) list(z = d$z, par = unname(as.matrix(d[, -1, drop = FALSE])), cols = colnames(d))) }
ec50 <- data.frame(x = 0:10, y = c(26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8))
mll2 <- function(ymax = 15, xhalf = 6) with(ec50, -sum(stats::dpois(y, lambda = ymax / (1 + x / xhalf), log = TRUE)))
mll1 <- function(ymax = 15, xhalf = 6) { if (ymax > 0 && xhalf > 0) mll2(ymax, xhalf) else NA }
nLL <- function(lambda) with(ec50, -sum(stats::dpois(y, lambda, log = TRUE)))
out <- list()
fit <- mle(mll1)
out$prof_default <- cap(prof(fit))
out$prof_which1 <- cap(prof(fit, which = 1))
out$prof_which_name <- cap(prof(fit, which = "xhalf"))
out$prof_del <- cap(prof(fit, del = 0.1))
out$prof_zmax1 <- cap(prof(fit, zmax = 1))
out$prof_alpha05 <- cap(prof(fit, alpha = 0.05))
out$prof_maxsteps3 <- cap(prof(fit, maxsteps = 3))
out$zmax_default <- sqrt(qchisq(0.99, 1))
out$prof_1d <- cap(prof(mle(nLL, start = list(lambda = 5))))
# the signed root: check z against the likelihood-ratio statistic recomputed by hand
p1 <- profile(fit, which = 1)@profile$ymax
chk <- sapply(seq_len(nrow(p1)), function(i) { y0 <- p1[[2]][i]; o <- optimize(function(l) mll2(y0, exp(l)), c(-3, 5), tol = 1e-12); sign(y0 - coef(fit)[[1]]) * sqrt(2 * (o$objective - fit@min)) })
out$z_check <- list(z = p1$z, z_hand = as.vector(chk))
# confint
out$ci_default <- cap(list(ci = unname(qci(fit)), rn = rownames(qci(fit)), cn = colnames(qci(fit))))
out$ci_level90 <- cap(unname(qci(fit, level = 0.9)))
out$ci_level99 <- cap(unname(qci(fit, level = 0.99)))
out$ci_level999 <- cap(unname(qci(fit, level = 0.999)))
out$ci_level50 <- cap(unname(qci(fit, level = 0.5)))
out$ci_parm <- cap(unname(qci(fit, parm = "xhalf")))
out$ci_parm_num <- cap(unname(qci(fit, parm = 2)))
out$ci_from_profile <- cap(unname(qci(profile(fit))))
out$ci_from_profile_coarse <- cap(unname(qci(profile(fit, del = 1.2))))
out$ci_from_profile_fine <- cap(unname(qci(profile(fit, del = 0.05))))
out$ci_1d <- cap(unname(qci(mle(nLL, start = list(lambda = 5)))))
out$ci_1d_vector <- cap({ cc <- qci(mle(nLL, start = list(lambda = 5))); list(v = as.vector(cc), names = names(cc), dim = dim(cc)) })
# the exact profile limits for comparison: root of 2 (nLL(lambda) - min) = qchisq(0.95, 1)
f0 <- mle(nLL, start = list(lambda = 5))
ex <- function(side) uniroot(function(l) 2 * (nLL(l) - f0@min) - qchisq(0.95, 1), if (side == 1) c(5, coef(f0)) else c(coef(f0), 30), tol = 1e-12)$root
out$ci_1d_exact <- c(ex(1), ex(2))
g2 <- function(par, i) { # exact profile limit for parameter i of mll1 by nested optimisation
  fp <- function(v) { o <- optimize(function(l) { a <- numeric(2); a[i] <- v; a[-i] <- exp(l); mll2(a[1], a[2]) }, c(-3, 6), tol = 1e-12); 2 * (o$objective - fit@min) - qchisq(0.95, 1) }
  c(uniroot(fp, c(par / 4, coef(fit)[[i]]), tol = 1e-10)$root, uniroot(fp, c(coef(fit)[[i]], par * 4), tol = 1e-10)$root) }
out$ci_exact_ymax <- g2(25, 1)
out$ci_exact_xhalf <- g2(3, 2)
# fixed parameters
out$prof_fixed <- cap(prof(mle(mll1, fixed = list(xhalf = 6))))
out$ci_fixed <- cap(unname(qci(mle(mll1, fixed = list(xhalf = 6)))))
out$ci_fixed_rn <- cap(rownames(qci(mle(mll1, fixed = list(xhalf = 6)))))
# bounds: an optimum on the bound, and a flat profile (does not reach the level)
fit4 <- mle(mll1, lower = c(0, 4))
out$prof_bound <- cap(prof(fit4))
out$ci_bound <- cap(unname(qci(fit4)))
out$ci_bound_rn <- cap(rownames(qci(fit4)))
fit2 <- mle(mll2, lower = c(0, 0))
out$ci_lower0 <- cap(unname(qci(fit2)))
out$prof_lower0 <- cap(prof(fit2))
# a profile that does not reach the level: an exponential likelihood with one observation censored-like (flat on one side)
flat <- function(a = 1, b = 1) -dnorm(3, a + 0 * b, 1, log = TRUE) + 0 * b
out$flat_param <- cap(unname(qci(mle(flat, start = list(a = 1, b = 1)))))
out$flat_prof <- cap(prof(mle(flat, start = list(a = 1, b = 1)), which = 2))
sat <- function(a = 1) 0.5 * (1 - exp(-abs(a - 3)))^2 + 0.01 * (a - 3)^2
out$sat_ci <- cap(unname(qci(mle(sat, start = list(a = 1)))))
# log scale and Wald
fit3 <- mle(function(lymax = log(15), lxhalf = log(6)) mll2(exp(lymax), exp(lxhalf)))
out$ci_logscale <- cap(unname(qci(fit3)))
out$wald_logscale <- cap({ s <- summary(fit3)@coef; unname(cbind(s[, 1] - qnorm(0.975) * s[, 2], s[, 1] + qnorm(0.975) * s[, 2])) })
# a nonquadratic one-parameter likelihood to see the interpolation: binomial 1 of 10
bin <- function(p = 0.5) -dbinom(1, 10, p, log = TRUE)
fb <- mle(bin, lower = 1e-6, upper = 1 - 1e-6)
out$bin_ci <- cap(unname(qci(fb)))
out$bin_prof <- cap(prof(fb))
out$bin_ci_exact <- c(uniroot(function(p) 2 * (bin(p) - fb@min) - qchisq(0.95, 1), c(1e-6, 0.1), tol = 1e-12)$root, uniroot(function(p) 2 * (bin(p) - fb@min) - qchisq(0.95, 1), c(0.1, 0.9), tol = 1e-12)$root)
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
