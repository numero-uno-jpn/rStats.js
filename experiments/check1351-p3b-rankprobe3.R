# 1.35.1 P3b (p3g): does R's qr of polr's model matrix (with its intercept) at some tolerance give the drops of
# rankprobe2? Prints, per case, polr's decision and qr's rank at tol 1e-7, 1e-10, 1e-11, 1e-12. Public calls only.
suppressPackageStartupMessages(library(MASS))
set.seed(1)
n <- 40
x <- round(rnorm(n), 3)
z <- round(rnorm(n), 3)
g <- factor(sample(c("a", "b", "c"), n, TRUE))
y <- factor(as.character(cut(1.2 * x + c(a = 0, b = 0.8, c = -0.6)[as.character(g)] + rlogis(n), c(-Inf, -1.2, 0, 1.2, Inf), labels = c("y1", "y2", "y3", "y4"))))
row <- function(label, d, rhs, nm) {
  w <- character(0)
  m <- withCallingHandlers(tryCatch(polr(as.formula(paste("y ~", rhs)), data = d), error = function(e) NULL),
    warning = function(cw) { w <<- c(w, conditionMessage(cw)); invokeRestart("muffleWarning") })
  dec <- if (is.null(m)) "error" else if (nm %in% names(coef(m))) "kept" else "dropped"
  X <- model.matrix(as.formula(paste("~", rhs)), d)
  rk <- sapply(c(1e-7, 1e-10, 1e-11, 1e-12), function(t) qr(X, tol = t)$rank)
  cat(sprintf("%-28s %-8s ncol %d  qr rank at 1e-7/1e-10/1e-11/1e-12: %s\n", label, dec, ncol(X), paste(rk, collapse = " ")))
}
for (k in seq(10.8, 11.2, by = 0.05)) row(sprintf("x1 = 1e%.2f + x", k), data.frame(y, g, x1 = 10^k + x), "x1 + g", "x1")
for (k in seq(10.6, 11.2, by = 0.1)) row(sprintf("g + x1, x1 = 1e%.1f + x", k), data.frame(y, g, x1 = 10^k + x), "g + x1", "x1")
for (k in seq(10.6, 11.2, by = 0.05)) row(sprintf("x3 = 2 x + 1e-%.2f z", k), data.frame(y, g, x1 = x, x3 = 2 * x + 10^-k * z), "x1 + g + x3", "x3")
for (k in seq(10.8, 11.2, by = 0.05)) row(sprintf("x1 = 1 + 1e-%.2f x", k), data.frame(y, g, x1 = 1 + 10^-k * x), "x1 + g", "x1")
row("x1 constant", data.frame(y, g, x1 = rep(3, n)), "x1 + g", "x1")
row("x3 = 2 x1", data.frame(y, g, x1 = x, x3 = 2 * x), "x1 + g + x3", "x3")
