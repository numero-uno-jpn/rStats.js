# 1.35.1 P3b (p3g): the threshold of R's polr for dropping a column (rankprobe1: x1 = c + x kept up to c = 1e10,
# dropped at 1e12; x3 = 2 x1 + s z kept at s = 1e-10). r = the norm of the column's residual on the constant and the
# earlier columns over the column's norm. Public calls only.
suppressPackageStartupMessages(library(MASS))
set.seed(1)
n <- 40
x <- round(rnorm(n), 3)
z <- round(rnorm(n), 3)
g <- factor(sample(c("a", "b", "c"), n, TRUE))
y <- factor(as.character(cut(1.2 * x + c(a = 0, b = 0.8, c = -0.6)[as.character(g)] + rlogis(n), c(-Inf, -1.2, 0, 1.2, Inf), labels = c("y1", "y2", "y3", "y4"))))
ratio <- function(v, B) { e <- lm.fit(B, v)$residuals; sqrt(sum(e^2)) / sqrt(sum(v^2)) }
kept <- function(d, rhs, nm) {
  w <- character(0)
  m <- withCallingHandlers(tryCatch(polr(as.formula(paste("y ~", rhs)), data = d), error = function(e) NULL),
    warning = function(cw) { w <<- c(w, conditionMessage(cw)); invokeRestart("muffleWarning") })
  if (is.null(m)) return("error")
  if (nm %in% names(coef(m))) "kept" else "dropped"
}
cat("x1 = c + x (rhs x1 + g)\n")
for (k in seq(10, 12, by = 0.1)) {
  c0 <- 10^k
  v <- c0 + x
  cat(sprintf("  c = 1e%.1f  r = %.3e  %s\n", k, ratio(v, cbind(1, rep(1, n))[, 1, drop = FALSE]), kept(data.frame(y, g, x1 = v), "x1 + g", "x1")))
}
cat("x1 = c + x, x1 last (rhs g + x1)\n")
for (k in seq(10, 12, by = 0.2)) {
  v <- 10^k + x
  cat(sprintf("  c = 1e%.1f  r = %.3e  %s\n", k, ratio(v, model.matrix(~ g)), kept(data.frame(y, g, x1 = v), "g + x1", "x1")))
}
cat("x3 = 2 x + s z (rhs x1 + g + x3)\n")
for (k in seq(10, 13, by = 0.2)) {
  v <- 2 * x + 10^-k * z
  cat(sprintf("  s = 1e-%.1f  r = %.3e  %s\n", k, ratio(v, cbind(model.matrix(~ g), x)), kept(data.frame(y, g, x1 = x, x3 = v), "x1 + g + x3", "x3")))
}
cat("x1 = 1 + s x (rhs x1 + g)\n")
for (k in seq(10, 13, by = 0.2)) {
  v <- 1 + 10^-k * x
  cat(sprintf("  s = 1e-%.1f  r = %.3e  %s\n", k, ratio(v, matrix(1, n, 1)), kept(data.frame(y, g, x1 = v), "x1 + g", "x1")))
}
cat("x1 = c + x, scaled by 1e-6 and 1e6 (rhs x1 + g)\n")
for (sc in c(1e-6, 1e6)) for (k in c(10.6, 11, 11.4)) {
  v <- sc * (10^k + x)
  cat(sprintf("  scale %g c = 1e%.1f  r = %.3e  %s\n", sc, k, ratio(v, matrix(1, n, 1)), kept(data.frame(y, g, x1 = v), "x1 + g", "x1")))
}
