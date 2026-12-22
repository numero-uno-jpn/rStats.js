# Is the recycled R value equal to the scalar R value (so a difference from rStats.js is the scalar function's, not the recycling)?
f <- function(v) cat(sprintf("%.17g", v), "\n")
f(pbeta(c(0.2, 0.5, 0.8), c(1, 2), 3, ncp = c(1, 2, 3)))
f(c(pbeta(0.2, 1, 3, ncp = 1), pbeta(0.5, 2, 3, ncp = 2), pbeta(0.8, 1, 3, ncp = 3)))
f(ptukey(c(2, 3, 4), c(3, 4), c(10, 20, 30)))
f(c(ptukey(2, 3, 10), ptukey(3, 4, 20), ptukey(4, 3, 30)))
f(qtukey(c(0.5, 0.9, 0.95), c(3, 4), c(10, 20, 30)))
f(c(qtukey(0.5, 3, 10), qtukey(0.9, 4, 20), qtukey(0.95, 3, 30)))
