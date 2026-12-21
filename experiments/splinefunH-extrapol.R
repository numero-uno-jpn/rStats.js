# splinefunH(): the third derivative outside the range of the knots with the returned function's extrapol = "cubic" /
# "linear", against the central difference of the second derivative (report R011; the user's draft claims "cubic" is
# affected and "linear" gives 0). splinefunH() itself has no extrapol argument (an error on R 4.6.2).
suppressPackageStartupMessages(library(jsonlite))
h <- 1e-4
f <- splinefunH(c(0, 2), c(0, 0), c(1, 1))
cd <- function(x, e) (f(x + h, deriv = 2, extrapol = e) - f(x - h, deriv = 2, extrapol = e)) / (2 * h)
tryv <- function(expr) tryCatch(expr, error = function(err) paste("error:", conditionMessage(err)))
out <- list(
  version = R.version.string,
  cubic_inside = tryv(c(deriv3 = f(1, deriv = 3, extrapol = "cubic"), numeric = cd(1, "cubic"))),
  cubic_right = tryv(c(deriv3 = f(3, deriv = 3, extrapol = "cubic"), numeric = cd(3, "cubic"))),
  cubic_left = tryv(c(deriv3 = f(-1, deriv = 3, extrapol = "cubic"), numeric = cd(-1, "cubic"))),
  linear_right = tryv(c(deriv3 = f(3, deriv = 3, extrapol = "linear"), deriv2 = f(3, deriv = 2, extrapol = "linear"), deriv1 = f(3, deriv = 1, extrapol = "linear"))),
  linear_left = tryv(c(deriv3 = f(-1, deriv = 3, extrapol = "linear"), deriv2 = f(-1, deriv = 2, extrapol = "linear"))),
  default_right = tryv(c(deriv3 = f(3, deriv = 3), deriv2 = f(3, deriv = 2)))
)
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
