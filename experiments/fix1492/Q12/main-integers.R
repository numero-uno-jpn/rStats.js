# loess of a small ladder of integers, degree 1: R's default surface and its direct surface at the data
x <- c(0, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 4, 5, 5)
y <- c(100, 102, 99, 103, 101, 103, 102, 102, 103, 102, 104, 106, 106, 104)
for (s in c("interpolate", "direct")) {
  f <- loess(y ~ x, degree = 1, control = loess.control(surface = s))
  cat(s, format(fitted(f)[c(1, 2, 5, 11, 12, 13)], digits = 8), "\n")
}
