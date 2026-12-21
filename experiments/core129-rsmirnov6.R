# 1.29.0 experiment 6f: the rule of each step of rsmirnov's draw, for sizes (1, 4) and (1, 5) with alternative
# "greater" (D+ tells the rank r of the single first-sample value): at step k, among the seeds whose rank is k or
# more, the uniform u_k when the rank is k and when it is more (log section 6). Public functions only.
suppressPackageStartupMessages(library(jsonlite))
steps <- function(n2, seeds = 1:2000) {
  N <- n2 + 1
  m <- t(vapply(seeds, function(s) {
    set.seed(s); d <- rsmirnov(1, sizes = c(1, n2), alternative = "greater")
    set.seed(s); u <- runif(N - 1)
    c(rank = round(1 + (1 - d) * n2), u)
  }, numeric(N)))
  lapply(1:(N - 1), function(k) {
    sub <- m[m[, 1] >= k, , drop = FALSE]
    list(step = k, left = N - k + 1, chosen = range(sub[sub[, 1] == k, k + 1]), notChosen = range(sub[sub[, 1] > k, k + 1]))
  })
}
cat(toJSON(list(n4 = steps(4), n5 = steps(5)), auto_unbox = TRUE, digits = 4))
