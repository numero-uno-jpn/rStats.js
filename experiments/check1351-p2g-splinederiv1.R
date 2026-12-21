# 1.35.1 P2g: predict on spline objects with deriv = -1 (a row of fuzz1351-smoothing-splines ended R with a segfault:
# a pbSpline, deriv -1): each kind on its own, the B-spline kinds last (nbSpline, then pbSpline)
library(splines)
x <- c(0.3, 1.1, 2.0, 2.9, 3.8, 4.4, 5.6)
y <- c(1.2, 0.4, -0.3, 0.8, 1.5, -1.0, 0.2)
for (kind in c("npolySpline", "polySpline", "ppolySpline", "nbSpline", "pbSpline")) {
  s <- switch(kind, npolySpline = interpSpline(x, y), polySpline = backSpline(interpSpline(x, sort(y))),
    ppolySpline = polySpline(periodicSpline(x, y, period = 2 * pi)), nbSpline = interpSpline(x, y, bSpline = TRUE),
    pbSpline = periodicSpline(x, y, period = 2 * pi))
  cat(kind, "deriv -1: ")
  v <- tryCatch(format(predict(s, c(1, 2), deriv = -1)$y, digits = 10), error = function(e) paste("ERROR:", conditionMessage(e)))
  cat(v, "\n")
  cat(kind, "deriv 0.5: ")
  v <- tryCatch(format(predict(s, c(1, 2), deriv = 0.5)$y, digits = 10), error = function(e) paste("ERROR:", conditionMessage(e)))
  cat(v, "\n")
}
