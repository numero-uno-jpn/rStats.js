# 1.31.0 experiment 13: how confint interpolates the profile: candidates (spline of par on z with fmm, natural,
# a spline of z on par then root, linear) compared with confint's numbers; the grid step in parameter units.
suppressPackageStartupMessages(library(stats4))
suppressPackageStartupMessages(library(jsonlite))
qci <- function(...) { r <- NULL; invisible(capture.output(r <- confint(...))); r }
ec50 <- data.frame(x = 0:10, y = c(26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8))
mll2 <- function(ymax = 15, xhalf = 6) with(ec50, -sum(stats::dpois(y, lambda = ymax / (1 + x / xhalf), log = TRUE)))
bin <- function(p = 0.5) -dbinom(1, 10, p, log = TRUE)
out <- list()
cands <- function(fit, level, which_par) {
  pr <- profile(fit)@profile[[which_par]]
  z <- pr$z; v <- pr[[2]][seq_along(z)]
  a <- (1 - level) / 2; zc <- qnorm(1 - a)
  ci <- qci(fit, level = level)
  ci <- if (is.matrix(ci)) ci[which_par, ] else ci
  list(confint = unname(ci), zc = zc,
       fmm_par_on_z = spline(z, v, n = 1, xout = c(-zc, zc), method = "fmm")$y,
       nat_par_on_z = spline(z, v, xout = c(-zc, zc), method = "natural")$y,
       linear_par_on_z = approx(z, v, xout = c(-zc, zc))$y,
       fmm_z_on_par_root = c(uniroot(function(t) splinefun(v, z, method = "fmm")(t) + zc, range(v[z <= 0]))$root, uniroot(function(t) splinefun(v, z, method = "fmm")(t) - zc, range(v[z >= 0]))$root),
       pts = length(z), z = z, v = v)
}
fit <- mle(mll2, start = list(ymax = 15, xhalf = 6))
out$ymax95 <- cands(fit, 0.95, "ymax")
out$xhalf95 <- cands(fit, 0.95, "xhalf")
out$ymax90 <- cands(fit, 0.90, "ymax")
out$ymax99 <- cands(fit, 0.99, "ymax")
fb <- mle(bin, lower = 1e-6, upper = 1 - 1e-6)
out$bin95 <- cands(fb, 0.95, "p")
# the grid: parameter step = del * se; se from summary
s <- summary(fit)@coef[, 2]
pr <- profile(fit)@profile$ymax
out$step <- list(se = as.vector(s), step_ymax = diff(pr[[2]][, 1]) , del = sqrt(qchisq(0.99, 1)) / 5, ratio = diff(pr[[2]][, 1])[1] / s[[1]])
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
