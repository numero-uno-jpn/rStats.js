# polyroot at multiple and close roots (1.34.0; experiments/check134-X2-log.md) for test/fixtures/polyroot134.json
# (test/polyroot134.test.ts): R's roots of double, triple, four-, five- and eight-fold roots, complex double and triple
# roots, multiple roots next to other roots, and pairs of roots 1e-8 to 1e-3 apart. Each case has the coefficients
# (increasing powers, as R's polyroot takes them, computed in R from the factors), R's roots, the roots the polynomial
# was built from ("built", with multiplicity), and for the quadratics the exact roots of the polynomial with these
# double coefficients ("exact", Rmpfr with 256 bits).
suppressPackageStartupMessages({ library(jsonlite); library(Rmpfr) })
s17 <- function(x) vapply(x, function(v) sprintf("%.17g", v), character(1), USE.NAMES = FALSE)
pmul <- function(a, b) {
  out <- numeric(length(a) + length(b) - 1)
  for (i in seq_along(a)) for (j in seq_along(b)) out[i + j - 1] <- out[i + j - 1] + a[i] * b[j]
  out
}
ppow <- function(a, k) Reduce(pmul, rep(list(a), k))
# exact roots of c0 + c1 z + c2 z^2 with the double coefficients
exact2 <- function(cf) {
  c0 <- mpfr(cf[1], 256); c1 <- mpfr(cf[2], 256); c2 <- mpfr(cf[3], 256); d <- c1 * c1 - 4 * c0 * c2
  if (d < 0) { re <- -c1 / (2 * c2); im <- sqrt(-d) / (2 * c2); list(re = s17(as.numeric(c(re, re))), im = s17(as.numeric(c(-im, im)))) }
  else list(re = s17(as.numeric(c((-c1 - sqrt(d)) / (2 * c2), (-c1 + sqrt(d)) / (2 * c2)))), im = s17(c(0, 0)))
}
case <- function(name, cf, built_re, built_im = rep(0, length(built_re)), multiple = TRUE) {
  r <- polyroot(cf)
  out <- list(name = name, coef = s17(cf), re = s17(Re(r)), im = s17(Im(r)), built_re = s17(built_re), built_im = s17(built_im),
    multiple = multiple)
  if (length(cf) == 3) out$exact <- exact2(cf)
  out
}
q09 <- c(1, -1.8, 0.81)
cases <- list(
  # multiple roots
  case("(1 - 0.9z)^2", q09, rep(1 / 0.9, 2)),
  case("(1 - 0.9z)^3", ppow(c(1, -0.9), 3), rep(1 / 0.9, 3)),
  case("(1 - z/1.1)^2", c(1, -2 / 1.1, 1 / 1.21), rep(1.1, 2)),
  case("(z + 0.7)^2", c(0.49, 1.4, 1), rep(-0.7, 2)),
  case("(z - 1)^2", c(1, -2, 1), c(1, 1)),
  case("(z - 1)^3", c(-1, 3, -3, 1), rep(1, 3)),
  case("(z - 1)^4", c(1, -4, 6, -4, 1), rep(1, 4)),
  case("(z - 2)^5", ppow(c(-2, 1), 5), rep(2, 5)),
  case("(z + 1)^8", ppow(c(1, 1), 8), rep(-1, 8)),
  case("(z - 3)^2 (scale 1e-200)", 1e-200 * c(9, -6, 1), c(3, 3)),
  case("(z - 3e100)^2", c(9e200, -6e100, 1), c(3e100, 3e100)),
  # complex multiple roots
  case("(z^2 - 2z + 2)^2", c(4, -8, 8, -4, 1), c(1, 1, 1, 1), c(-1, -1, 1, 1)),
  case("(z^2 + 0.5z + 1)^2", ppow(c(1, 0.5, 1), 2), rep(-0.25, 4), rep(c(-1, 1) * sqrt(1 - 0.0625), each = 2)),
  case("(z^2 + 1)^3", ppow(c(1, 0, 1), 3), rep(0, 6), rep(c(-1, 1), each = 3)),
  # multiple roots next to other roots
  case("(1 - 0.5z)^2 (1 + 0.3z)", pmul(c(1, -1, 0.25), c(1, 0.3)), c(2, 2, -1 / 0.3)),
  case("(1 - 0.9z)^2 (1 - 0.5z)", pmul(q09, c(1, -0.5)), c(1 / 0.9, 1 / 0.9, 2)),
  case("(z - 1)^2 (z - 2)^3 (z + 3)", pmul(pmul(ppow(c(-1, 1), 2), ppow(c(-2, 1), 3)), c(3, 1)), c(1, 1, 2, 2, 2, -3)),
  case("(z - 1)^3 (z^2 + 1)", pmul(ppow(c(-1, 1), 3), c(1, 0, 1)), c(1, 1, 1, 0, 0), c(0, 0, 0, -1, 1)),
  case("(z - 1)^2 (z - 1.5)", pmul(c(1, -2, 1), c(-1.5, 1)), c(1, 1, 1.5)),
  # close but distinct roots (the pairs 1e-8 .. 1e-3 apart) and simple roots
  case("(z - 0.9)(z - 0.90000001)", pmul(c(-0.9, 1), c(-0.90000001, 1)), c(0.9, 0.90000001), multiple = FALSE),
  case("(z - 0.9)(z - 0.9000001)", pmul(c(-0.9, 1), c(-0.9000001, 1)), c(0.9, 0.9000001), multiple = FALSE),
  case("(z - 0.9)(z - 0.900001)", pmul(c(-0.9, 1), c(-0.900001, 1)), c(0.9, 0.900001), multiple = FALSE),
  case("(z - 0.9)(z - 0.90001)", pmul(c(-0.9, 1), c(-0.90001, 1)), c(0.9, 0.90001), multiple = FALSE),
  case("(z - 0.9)(z - 0.9001)", pmul(c(-0.9, 1), c(-0.9001, 1)), c(0.9, 0.9001), multiple = FALSE),
  case("1 - 1.8z + 0.8100001z^2", c(1, -1.8, 0.8100001), c(NaN, NaN), multiple = FALSE),
  case("1 - 1.8z + 0.8099999z^2", c(1, -1.8, 0.8099999), c(NaN, NaN), multiple = FALSE),
  case("(z - 1)(z - 1.000001)(z - 2)", pmul(pmul(c(-1, 1), c(-1.000001, 1)), c(-2, 1)), c(1, 1.000001, 2), multiple = FALSE),
  case("(z - 1)(z - 1.01)(z - 1.02)(z - 1.03)", Reduce(pmul, list(c(-1, 1), c(-1.01, 1), c(-1.02, 1), c(-1.03, 1))), c(1, 1.01, 1.02, 1.03), multiple = FALSE),
  case("z^8 - 1", c(-1, rep(0, 7), 1), cos(2 * pi * (0:7) / 8), sin(2 * pi * (0:7) / 8), multiple = FALSE),
  case("(z - 1)(z - 2)(z - 3)", c(-6, 11, -6, 1), c(1, 2, 3), multiple = FALSE)
)
fixture <- list("function" = "polyroot134", r_version = R.version.string, arch = R.version$arch,
  generated = format(Sys.time(), "%Y-%m-%dT%H:%M:%S%z"), cases = cases)
writeLines(toJSON(fixture, auto_unbox = TRUE, null = "null", digits = NA), "/out/polyroot134.json")
cat(sprintf("polyroot134: %d cases -> /out/polyroot134.json (%s)\n", length(cases), R.version.string))
