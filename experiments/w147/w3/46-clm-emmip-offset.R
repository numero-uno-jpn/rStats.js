# W3 batch 4, plot-2 (the first probe of the item): emmeans' emmip of a clm fit (ord ~ A + B + x) with the options that
# the 38 cases share: the offset argument (11 of the 12 "Argument eta must be a nonempty numeric vector" cases and 6 of
# the 7 "infinite or missing values in 'x'" cases have one) under each mode, and regrid of the linear.predictor and
# latent modes. Designed data (24 rows, no ties of x). Public calls only.
suppressPackageStartupMessages({ library(emmeans); library(ordinal) })
options(digits = 10, width = 220)
set.seed(46)
d <- data.frame(A = factor(rep(c("a1", "a2", "a3"), 8)), B = factor(rep(rep(c("b1", "b2"), each = 3), 4)), x = round(runif(24, 0, 10), 3))
eta <- with(d, 0.4 * (A == "a2") - 0.5 * (A == "a3") + 0.3 * (B == "b2") + 0.15 * x) + rlogis(24)
d$ord <- factor(cut(eta, c(-Inf, 0.6, 1.6, Inf), labels = c("lo", "mid", "hi")), levels = c("lo", "mid", "hi"), ordered = TRUE)
fit <- clm(ord ~ A + B + x, data = d)
cat("coef", sprintf("%.10g", coef(fit)), "\n")
e <- function(expr) tryCatch(withCallingHandlers(expr, warning = function(w) { cat("  WARNING", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
  error = function(err) paste("ERROR", conditionMessage(err)))
show <- function(lab, v) { cat("==", lab, "\n"); if (is.character(v)) cat(v, "\n") else print(v[, intersect(c("A", "cut", "ord.class", "yvar", "SE"), names(v))]) }
for (m in c("latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class")) {
  for (o in list(NULL, 0, 0.5)) {
    lab <- paste("mode", m, "offset", if (is.null(o)) "none" else o)
    v <- if (is.null(o)) e(emmip(fit, ~ A, mode = m, plotit = FALSE)) else e(emmip(fit, ~ A, mode = m, offset = o, plotit = FALSE))
    show(lab, v)
  }
}
for (m in c("linear.predictor", "latent")) for (rg in c("logit", "cloglog", "log")) {
  show(paste("mode", m, "regrid", rg), e(emmip(fit, ~ A, mode = m, regrid = rg, plotit = FALSE)))
  show(paste("mode", m, "regrid", rg, "type response"), e(emmip(fit, ~ A, mode = m, regrid = rg, type = "response", plotit = FALSE)))
}
show("mode prob, at x = 3, 7", e(emmip(fit, A ~ x, mode = "prob", at = list(x = c(3, 7)), plotit = FALSE)))
show("mode cum.prob, at x = 3, 7, offset 0", e(emmip(fit, A ~ x, mode = "cum.prob", at = list(x = c(3, 7)), offset = 0, plotit = FALSE)))
