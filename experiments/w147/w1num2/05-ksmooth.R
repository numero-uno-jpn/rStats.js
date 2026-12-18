# W1 numerics, second batch, item 5 (D1429): ksmooth with a missing x or y: which evaluation points are NA, and the
# values at the others against ksmooth of the complete pairs. Public calls and printed values only.
d17 <- function(x) paste(format(x, digits = 17), collapse = " ")
x <- c(1, 2.5, 3, 4.2, 5, 6.1, 7, 8.3, 9, 10.4, 11, 12.6)
y <- c(3.1, 2.4, 4.0, 3.3, 5.2, 4.8, 6.1, 5.5, 7.2, 6.6, 8.1, 7.7)
pts <- seq(0, 14, by = 0.5)
cat("points", d17(pts), "\n")
show <- function(label, xx, yy, kernel, bw) {
  r <- ksmooth(xx, yy, kernel, bandwidth = bw, x.points = pts)
  ok <- !is.na(xx) & !is.na(yy)
  c <- ksmooth(xx[ok], yy[ok], kernel, bandwidth = bw, x.points = pts)
  cat("==", label, kernel, bw, "\nx.out", d17(r$x), "\ny", d17(r$y), "\ncomplete", d17(c$y), "\n")
  g <- tryCatch(ksmooth(xx, yy, kernel, bandwidth = bw, n.points = 9), error = function(e) { cat("grid ERROR:", conditionMessage(e), "\n"); list(x = NA, y = NA) })
  gc <- ksmooth(xx[ok], yy[ok], kernel, bandwidth = bw, n.points = 9)
  cat("grid x", d17(g$x), "\ngrid y", d17(g$y), "\ngrid complete x", d17(gc$x), "\ngrid complete y", d17(gc$y), "\n")
}
for (k in c("box", "normal")) for (bw in c(1, 3)) {
  show("y[4] NA", x, replace(y, 4, NA), k, bw)
  show("y[1] NA", x, replace(y, 1, NA), k, bw)
  show("y[12] NA", x, replace(y, 12, NA), k, bw)
  show("x[4] NA", replace(x, 4, NA), y, k, bw)
  show("x[12] NA", replace(x, 12, NA), y, k, bw)
  show("x[1] NA", replace(x, 1, NA), y, k, bw)
  show("x[4] NaN", replace(x, 4, NaN), y, k, bw)
  show("y[4] and y[9] NA", x, replace(y, c(4, 9), NA), k, bw)
}
