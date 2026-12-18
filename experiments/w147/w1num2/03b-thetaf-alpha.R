# W1 numerics, second batch, item 3 (D1443): thetaf with trailing and internal missing values on series where ses's
# alpha is small, so that the drift term's (1 - alpha)^n shows which n R uses. Public calls and printed values only.
suppressPackageStartupMessages(library(forecast))
d17 <- function(x) paste(format(x, digits = 17), collapse = " ")
set.seed(4)
for (k in 1:3) {
  x <- 10 + 0.15 * (1:40) + rnorm(40, sd = 2)
  cat("#### series", k, "\nx", d17(x), "\n")
  for (pl in list(integer(0), 40, c(39, 40), 20, c(10, 25))) {
    y <- replace(x, pl, NA)
    cat("== missing", paste(pl, collapse = ","), "\n")
    r <- tryCatch(suppressWarnings(thetaf(y, h = 3)), error = function(e) { cat("ERROR:", conditionMessage(e), "\n"); NULL })
    if (!is.null(r)) cat("alpha", d17(r$model$par["alpha"]), "\nmean", d17(as.numeric(r$mean)), "\nlower", d17(as.numeric(r$lower)), "\n")
  }
}
