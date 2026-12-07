# 1.35.1 P2e: optimHess's bits (fuzz1351-numerics-optimHess#1968: a coordinate near 1e8 with parscale 2.92 gave R's
# H44 0.3947 where rStats.js's centre +- step gave -287.9; rStats.js now forms the lower point as the upper one less
# 2 step and puts the coordinate back by adding step), and test/issue498's ordinary-scale example; public calls only
h <- optimHess(c(1, 2), function(x) x[1]^2 + 3 * x[1] * x[2] + x[2]^4, function(x) c(2 * x[1] + 3 * x[2], 3 * x[1] + 4 * x[2]^3), control = list(parscale = c(2, 3), fnscale = 5))
cat("issue498", sprintf("%.17g", h), "\n")
h <- optimHess(c(1, 2), function(x) x[1]^2 + 3 * x[1] * x[2] + x[2]^4, control = list(parscale = c(2, 3), fnscale = 5))
cat("issue498 numerical gradient", sprintf("%.17g", h), "\n")
a <- c(1.792, 0.782, 0.624, 1.169); cc <- c(0.923, -0.106, 0.896, -0.314); s <- 9.5367431640625e-07; sh <- 1e8
f <- function(x) { t <- 0; for (i in 1:4) { d <- x[i] - sh - cc[i]; t <- t + a[i] * d * d * d * d + 0.1 * d * d }; s * t }
h <- optimHess(c(100000002.03, 100000001.42299999, 100000001.083, 100000171.45411), f, NULL, control = list(fnscale = 2, parscale = c(2.78, 2.252, 1.767, 2.92), ndeps = rep(1e-5, 4)))
cat("offset", sprintf("%.17g", h), "\n")
