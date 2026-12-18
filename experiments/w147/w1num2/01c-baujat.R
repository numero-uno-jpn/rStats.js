# W1 numerics, second batch, item 1 (D1425): meta's baujat of fits with a missing study (fuzz1351-tests-Cmeta's cases
# 1, 21, 32 and 51 stop in R). Public calls and printed values only.
suppressPackageStartupMessages(library(meta))
d15 <- function(x) paste(format(x, digits = 15), collapse = " ")
run <- function(label, expr) {
  cat("==", label, "\n")
  r <- tryCatch(expr, error = function(e) { cat("ERROR:", conditionMessage(e), "\n"); NULL })
  if (!is.null(r)) cat("x", d15(r$x), "\ny", d15(r$y), "\n")
}
te <- c(NA, 0.733, 0.416, -0.393, 0.393, 127.38782); se <- c(0.223, 0.446, 0.216, 0.401, 0.354, 0.22)
pdf(NULL)
run("baujat metagen TE[1] NA", baujat(metagen(te, se)))
run("baujat metagen without study 1", baujat(metagen(te[-1], se[-1])))
run("baujat metagen TE[3] NA", baujat(metagen(replace(te, 3, NA), se)))
run("baujat metabin e1[2] NA", baujat(metabin(c(12, NA, 20, 5, 15), c(100, 80, 150, 60, 120), c(18, 10, 25, 9, 14), c(100, 85, 150, 62, 118))))
