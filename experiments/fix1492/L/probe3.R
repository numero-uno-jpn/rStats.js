# R's StructTS on the issue's series C (complete first value) and on A, B with the first value set to the first observed one
C <- c(5, 7, NA, 8, 12, 11, NA, NA, 15, 14, 18, NA, 17, 21)
A <- c(5, 5, 7, 8, NA, 12, 11, 13, 15, 14, NA, 18, 17, 21)
B <- c(5, NA, 5, 7, 8, 12, 11, 13, 15, 14, 18, 17, 21, NA)
for (s in list(A = A, B = B, C = C)) for (ty in c("trend", "level")) {
  f <- StructTS(ts(s), type = ty)
  cat(ty, "code", f$code, "coef", format(f$coef, digits = 12), "\n")
  print(format(tsSmooth(f)[, "level"], digits = 10))
}
