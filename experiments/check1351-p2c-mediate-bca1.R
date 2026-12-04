# 1.35.1 P2 (causal): mediate's p-values with boot = TRUE and boot.ci.type = "bca" (experiments/check1351-p2c-log.md).
# Public outputs only: for each fit, the p-value of d0, d1, tau and n0 next to two candidates computed from the
# returned draws (d0.sims, ...): A = 2 min(mean(x > 0), mean(x < 0)) (the percentile rule) and B = the level at which
# the BCa interval (bias z0 = qnorm(mean(x < mean(x))), acceleration a = sum(u^3) / (6 sum(u^2)^1.5), u = mean - x)
# reaches 0. One line per effect.
suppressPackageStartupMessages(library(mediation))
cand <- function(x) {
  m <- mean(x); u <- m - x; a <- sum(u^3) / (6 * sum(u^2)^1.5); z0 <- qnorm(mean(x < m))
  p0 <- mean(x < 0)
  zp <- qnorm(p0); w <- (zp - z0) / (1 + a * (zp - z0)); z <- w - z0
  c(A = 2 * min(mean(x > 0), mean(x < 0)), B = 2 * min(pnorm(z), 1 - pnorm(z)))
}
for (s in 1:6) {
  set.seed(s)
  n <- 40
  t <- rbinom(n, 1, 0.5); cc <- rnorm(n); m <- 0.3 * s / 3 * t + 0.3 * cc + rnorm(n); y <- 0.4 * t + 0.5 * m + rnorm(n)
  d <- data.frame(t = t, m = m, y = y, cc = cc)
  fm <- lm(m ~ t + cc, data = d); fy <- lm(y ~ t + m + cc, data = d)
  for (ci in c("bca", "perc")) {
    set.seed(100 + s)
    r <- suppressMessages(mediate(fm, fy, treat = "t", mediator = "m", boot = TRUE, boot.ci.type = ci, sims = 200))
    for (k in c("d0", "d1", "tau", "n0")) {
      x <- r[[if (k == "tau") "tau.sims" else paste0(k, ".sims")]]
      p <- r[[if (k == "tau") "tau.p" else paste0(k, ".p")]]
      cat(sprintf("seed %d %s %-3s p %.6f  A %.6f  B %.6f\n", s, ci, k, p, cand(x)[["A"]], cand(x)[["B"]]))
    }
  }
}
