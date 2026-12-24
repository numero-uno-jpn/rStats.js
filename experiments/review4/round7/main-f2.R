# round 7, F2: a value of x repeated so often that a vertex has two distinct neighbours; F1: a saturated fit
x <- c(20,14,20,20,20,20,20,12,23,8,23,20,20,32,20,26,23,20,38,22)
y <- c(49,50.3,50.7,49.8,52,51,49.8,48,50.2,50.1,50.5,49.4,48.9,49.5,49.9,50.9,49.7,51.3,49.6,48.8)
at <- c(8, 12, 14, 20, 22, 23, 26, 32, 38)
for (s in c("interpolate", "direct")) {
  f <- suppressWarnings(loess(y ~ x, control = loess.control(surface = s)))
  cat("F2", s, format(suppressWarnings(predict(f, data.frame(x = at))), digits = 6), "\n")
  g <- suppressWarnings(loess(I(2 * x + 1) ~ x, control = loess.control(surface = s)))
  cat("line", s, format(suppressWarnings(predict(g, data.frame(x = at))) - (2 * at + 1), digits = 4), "\n")
}
X <- cbind(1:10, c(3,8,1,6,9,2,7,4,10,5)); Y <- c(12,15,11,14,19,13,16,12,20,17)
for (st in c("approximate", "exact")) {
  f <- suppressWarnings(loess(Y ~ X[, 1] + X[, 2], control = loess.control(surface = "direct", statistics = st)))
  cat("F1", st, "s", f$s, "enp", f$enp, "one.delta", f$one.delta, "\n")
}
