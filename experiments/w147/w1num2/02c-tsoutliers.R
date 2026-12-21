# W1 numerics, second batch, item 2: forecast's tsoutliers on the odd-length series of 02b-nainterp-cases.R (the same
# seed), complete and with the missing values of 02b, to see whether tsclean's differences come with the missing
# values. Public calls and printed values only.
suppressPackageStartupMessages(library(forecast))
d17 <- function(x) paste(format(x, digits = 17), collapse = " ")
set.seed(147)
mk <- function(n, freq, amp = 2) 10 + amp * sin(2 * pi * (1:n) / freq) + 0.03 * (1:n) + rnorm(n, sd = 0.6)
for (n in c(47, 49)) {
  x <- mk(n, 12)
  for (miss in list(integer(0), 20, 17:19, c(5, 23, 40))) {
    y <- replace(x, miss, NA)
    cat("== n", n, "missing", miss, "\n")
    cat("x", d17(y), "\n")
    o <- tsoutliers(ts(y, frequency = 12))
    cat("index", o$index, "\nreplacements", d17(o$replacements), "\n")
    o1 <- tsoutliers(ts(y, frequency = 12), iterate = 1)
    cat("iterate1 index", o1$index, "\niterate1 replacements", d17(o1$replacements), "\n")
    cat("tsclean", d17(as.numeric(tsclean(ts(y, frequency = 12)))), "\n")
  }
}
