# 1.31.0 experiment 14: confint interpolation, a second hypothesis: a spline of z on the parameter on a fine grid, then
# a linear inversion (approx) at the cutoff; compare with confint for several n and methods.
suppressPackageStartupMessages(library(stats4))
suppressPackageStartupMessages(library(jsonlite))
qci <- function(...) { r <- NULL; invisible(capture.output(r <- confint(...))); r }
ec50 <- data.frame(x = 0:10, y = c(26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8))
mll2 <- function(ymax = 15, xhalf = 6) with(ec50, -sum(stats::dpois(y, lambda = ymax / (1 + x / xhalf), log = TRUE)))
bin <- function(p = 0.5) -dbinom(1, 10, p, log = TRUE)
out <- list()
try_it <- function(fit, level, par_name) {
  pr <- profile(fit)@profile[[par_name]]; z <- pr$z; v <- pr[[2]][seq_along(z)]
  zc <- qnorm(1 - (1 - level) / 2)
  ci <- qci(fit, level = level); ci <- if (is.matrix(ci)) ci[par_name, ] else ci
  res <- list(confint = unname(ci))
  for (m in c("fmm", "natural")) for (nn in c(length(z), 3 * length(z), 100, 1000)) {
    sp <- spline(x = v, y = z, n = nn, method = m)
    res[[paste0(m, "_n", nn)]] <- approx(sp$y, sp$x, xout = c(-zc, zc))$y
  }
  res
}
fit <- mle(mll2, start = list(ymax = 15, xhalf = 6))
out$ymax95 <- try_it(fit, 0.95, "ymax")
out$xhalf95 <- try_it(fit, 0.95, "xhalf")
out$ymax90 <- try_it(fit, 0.90, "ymax")
fb <- mle(bin, lower = 1e-6, upper = 1 - 1e-6)
out$bin95 <- try_it(fb, 0.95, "p")
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
