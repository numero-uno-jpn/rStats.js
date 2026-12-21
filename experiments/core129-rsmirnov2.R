# 1.29.0 experiment 6b: how many uniforms one rsmirnov draw takes from the stream (designed probe, log section 6):
# the uniform drawn right after rsmirnov(n, ...) is found among the first uniforms after the same seed.
suppressPackageStartupMessages(library(jsonlite))
used <- function(n, sizes, z = NULL, seed = 1) {
  set.seed(seed); invisible(rsmirnov(n, sizes = sizes, z = z)); nxt <- runif(1)
  set.seed(seed); u <- runif(5000)
  which(abs(u - nxt) < 1e-15)[1] - 1
}
out <- list(
  n1_5_7 = used(1, c(5, 7)), n2_5_7 = used(2, c(5, 7)), n3_5_7 = used(3, c(5, 7)),
  n1_9_4 = used(1, c(9, 4)), n1_20_30 = used(1, c(20, 30)), n1_ties = used(1, c(5, 7), c(1, 2, 2, 3, 3, 3, 4, 5, 5, 6, 7, 7)),
  n1_1_1 = used(1, c(1, 1)), n1_2_3 = used(1, c(2, 3))
)
cat(toJSON(out, auto_unbox = TRUE))
