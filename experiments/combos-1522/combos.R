# The groups of options of arima that its source reads together since 1.52.2, on a small series (Written for rStats.js)
y <- c(5.1, 4.8, 5.6, 6.2, 5.9, 5.3, 4.9, 5.7, 6.4, 6.1, 5.5, 5.2, 5.8, 6.6, 6.3, 5.4, 5, 5.9, 6.5, 6, 5.6, 5.1, 5.4, 6.1)
z <- c(0.3, 1.1, 0.7, 1.9, 1.2, 0.4, 0.8, 1.5, 1.7, 0.9, 0.2, 1.3, 1.4, 1.8, 0.6, 0.5, 1, 1.6, 1.2, 0.1, 0.9, 0.4, 1.1, 1.5)
out <- function(id, e) { f <- tryCatch(suppressWarnings(e), error = function(e) NULL); cat(id, if (is.null(f)) "error" else format(c(f$loglik, f$coef), digits = 15), "\n") }
for (m in c("CSS-ML", "ML", "CSS")) for (im in c(TRUE, FALSE)) for (p in 1:2)
  out(paste("A", m, im, p), arima(y, order = c(p, 0, 1), include.mean = im, method = m))
for (i in 0:1) for (k in c(1e6, 1e4)) for (tp in c(TRUE, FALSE)) for (x in 0:1) for (d in 0:1) {
  n <- 1 + (d == 0) + x
  out(paste("B", i, k, tp, x, d), arima(y, order = c(1, d, 0), init = if (i) c(0.3, if (d == 0) 5.5, if (x) 0.1) else NULL, kappa = k, transform.pars = tp, xreg = if (x) z else NULL, method = "ML"))
}
