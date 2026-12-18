# 1.47.0 W4 probe 11: emtrends of x with emmeans' offset argument: the trend (a derivative, which a constant offset
# does not change) for offset = 0, 0.5, 1, -2, against the coefficients; an lm and a poisson glm, with and without an
# offset term. Public calls only.
suppressPackageStartupMessages(library(emmeans))
set.seed(11)
d <- data.frame(A = rep(c("a1", "a2"), 10), x = round(rnorm(20, 5, 2), 2), o = round(runif(20, -0.3, 0.3), 2))
d$y <- round(1 + 0.3 * d$x + rnorm(20, 0, 0.5), 3)
d$cnt <- rpois(20, exp(0.2 + 0.1 * d$x + d$o))
fits <- list(lm = lm(y ~ A * x, data = d), lmoff = lm(y ~ A * x + offset(o), data = d),
  pois = glm(cnt ~ A * x, family = poisson, data = d), poisoff = glm(cnt ~ A * x + offset(o), family = poisson, data = d))
for (nm in names(fits)) {
  f <- fits[[nm]]
  b <- coef(f)
  cat(sprintf("%-8s slopes from the coefficients: %s\n", nm, paste(format(c(b[["x"]], b[["x"]] + b[["Aa2:x"]]), digits = 10), collapse = " ")))
  for (off in list(NULL, 0, 0.5, 1, -2)) {
    t <- if (is.null(off)) emtrends(f, "A", var = "x") else emtrends(f, "A", var = "x", offset = off)
    cat(sprintf("   offset %-5s trend %s\n", if (is.null(off)) "none" else format(off), paste(format(summary(t)$x.trend, digits = 10), collapse = " ")))
  }
}
