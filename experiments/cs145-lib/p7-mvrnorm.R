# cs145-lib probe 7: mvrnorm with a fractional n, by the dimension p (probe 2 saw errors for p = 2; the fuzz1351 array
# has values for p = 1, n = 4.7). Public calls only.
suppressPackageStartupMessages(library(MASS))
tr <- function(label, e) cat(label, ":", tryCatch(paste(format(c(e), digits = 10), collapse = " "), error = function(err) paste("ERROR", conditionMessage(err))), "\n")
for (p in 1:3) for (n in c(2, 2.4, 2.5, 2.7)) {
  set.seed(1); tr(paste("p", p, "n", n), mvrnorm(n, rep(0, p), diag(p)))
}
for (p in 1:3) { set.seed(1); tr(paste("p", p, "n 2 again, rnorm draws"), rnorm(p * 2)) }
