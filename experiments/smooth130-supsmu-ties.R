# 1.30.0 experiment 26: supsmu with tied x, designed probes (numeric span so the three-span cross-validation is not involved):
# one tied pair, a triple, ties at the ends; unit and non-unit weights
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
out <- list()
y12 <- c(3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8)
add <- function(name, x, y, span, wt = NULL) {
  r <- if (is.null(wt)) supsmu(x, y, span = span) else supsmu(x, y, span = span, wt = wt)
  out[[name]] <<- list(x = x, y = y, span = span, wt = wt, rx = num(r$x), ry = num(r$y))
}
add("pair_mid", c(1, 2, 3, 4, 4, 5, 6, 7, 8, 9, 10, 11), y12, 0.3)
add("pair_mid_s5", c(1, 2, 3, 4, 4, 5, 6, 7, 8, 9, 10, 11), y12, 0.5)
add("triple", c(1, 2, 3, 4, 4, 4, 5, 6, 7, 8, 9, 10), y12, 0.3)
add("pair_first", c(1, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12), y12, 0.3)
add("pair_last", c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 12), y12, 0.3)
add("two_pairs", c(1, 2, 2, 4, 5, 6, 7, 8, 8, 10, 11, 12), y12, 0.3)
add("pair_mid_w", c(1, 2, 3, 4, 4, 5, 6, 7, 8, 9, 10, 11), y12, 0.3, wt = c(1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1))
add("pair_unsorted_y", c(1, 2, 3, 4, 4, 5, 6, 7, 8, 9, 10, 11), c(3, 1, 4, 5, 1, 9, 2, 6, 5, 3, 5, 8), 0.3)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
