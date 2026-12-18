# 1.47.0 W4 probe 6: (a) the warning "For numerical accuracy, tolerance should be < eps" of coxph.control: which
# combinations of eps and toler.chol give it (toler.chol's default .Machine$double.eps^0.75 = 2^-39); (b) summary of a
# Cox fit's curve at given times: its std.err against the curve's own std.err (of the cumulative hazard) times the
# survival read at those times. Public calls only.
suppressPackageStartupMessages(library(survival))
w <- function(expr) { out <- character(0); withCallingHandlers(expr, warning = function(c) { out <<- c(out, conditionMessage(c)); invokeRestart("muffleWarning") }); if (length(out)) paste(out, collapse = " | ") else "-" }
for (eps in c(1e-9, 1e-11, 2^-39, 1e-12)) for (tc in list(NULL, 1e-13, 2^-39, 1e-11, 1e-6)) {
  a <- list(eps = eps)
  if (!is.null(tc)) a$toler.chol <- tc
  cat(sprintf("eps %-10g toler.chol %-10s : %s\n", eps, if (is.null(tc)) "default" else format(tc), w(do.call(coxph.control, a))))
}
cat("toler.inf only:", w(coxph.control(eps = 1e-12, toler.chol = 1e-13, toler.inf = 1e-20)), "\n")
cat("iter.max 0:", w(coxph.control(iter.max = 0)), "\n")
set.seed(4)
d <- data.frame(t = round(rexp(30, 0.2), 2) + 0.05, s = rbinom(30, 1, 0.8), x = round(rnorm(30), 2))
fit <- coxph(Surv(t, s) ~ x, data = d)
sf <- survfit(fit)
tm <- c(1, 3, 6)
sm <- summary(sf, times = tm)
idx <- findInterval(tm, sf$time)
cat("summary std.err      :", sprintf("%.10g", sm$std.err), "\n")
cat("curve std.err * surv :", sprintf("%.10g", sf$std.err[idx] * sf$surv[idx]), "\n")
cat("curve std.err        :", sprintf("%.10g", sf$std.err[idx]), "\n")
