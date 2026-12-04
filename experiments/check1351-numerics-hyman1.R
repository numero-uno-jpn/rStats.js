# 1.35.1 P2b (experiments/check1351-p2-log.md): fuzz1351-numerics-interp case 143, spline(method = "hyman") on data of
# about 1e300 differs from rStats.js beyond the last knot (R -5.678e300, rStats.js -4.631e300). The same data and
# points multiplied by 2^-996 (exact): does R's spline scale back to its own values at 1e300? Public calls only.
x <- c(9.5169999999999997e+300, 2.2060000000000002e+300, 8.0200000000000002e+300, 9.8170000000000006e+300)
y <- c(9.6699999999999999e+299, NA, 2.9470000000000003e+300, -9.5500000000000001e+299)
xo <- c(2.206e300, 3.679e300, 4.35e300, 7.062e300, 9.517e300, 9.884e300, 1.0468e301)
k <- 2^-996
a <- spline(x, y, method = "hyman", xout = xo, ties = function(v) sum(v))$y
b <- spline(x * k, y * k, method = "hyman", xout = xo * k, ties = function(v) sum(v))$y / k
for (i in seq_along(xo)) cat(sprintf("%.17g  %.17g  %.17g\n", xo[i], a[i], b[i]))
