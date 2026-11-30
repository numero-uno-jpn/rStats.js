# 1.29.0 experiment 6c: rsmirnov as a sequence of hypergeometric draws over the distinct values, smallest first: of
# the n_k observations of value k, rhyper(1, m left, n left, n_k) go to the first sample; the last value takes what
# is left. The statistic from the cumulative counts (log section 6). Public functions only.
suppressPackageStartupMessages(library(jsonlite))
cand <- function(n, sizes, z = NULL, alt = "two.sided", seed = 1) {
  set.seed(seed); r <- rsmirnov(n, sizes = sizes, z = z, alternative = alt)
  m <- sizes[1]; nn <- sizes[2]
  zz <- if (is.null(z)) seq_len(m + nn) else z
  cnt <- as.vector(table(zz))
  set.seed(seed)
  sim <- vapply(1:n, function(k) {
    ml <- m; nl <- nn; a <- numeric(length(cnt))
    for (j in seq_along(cnt)) {
      if (j < length(cnt)) a[j] <- rhyper(1, ml, nl, cnt[j]) else a[j] <- ml
      ml <- ml - a[j]; nl <- nl - (cnt[j] - a[j])
    }
    d <- cumsum(a) / m - cumsum(cnt - a) / nn
    switch(alt, two.sided = max(abs(d)), greater = max(d), less = max(-d))
  }, 0)
  max(abs(sim - r))
}
out <- list(
  noties = cand(10, c(5, 7)), ties = cand(10, c(5, 7), c(1, 2, 2, 3, 3, 3, 4, 5, 5, 6, 7, 7)),
  greater = cand(10, c(5, 7), alt = "greater"), less = cand(10, c(5, 7), alt = "less"),
  unequal = cand(8, c(9, 4), seed = 3), larger = cand(20, c(20, 30), seed = 9),
  ties_greater = cand(10, c(6, 6), c(1, 1, 1, 2, 2, 3, 3, 3, 3, 4, 5, 5), alt = "greater", seed = 4)
)
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
