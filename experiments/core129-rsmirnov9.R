# 1.29.0 experiment 6i: the rule suggested by 6f and 6h (log section 6): values are assigned from the smallest; at
# each step the sample with more values left (the first on a tie), A, gives the next value when u < a / left (a its
# values left). The draws of the rule against rsmirnov for several sizes and alternatives, without ties.
suppressPackageStartupMessages(library(jsonlite))
rule <- function(sizes, alt) {
  m <- sizes[1]; n <- sizes[2]; ml <- m; nl <- n; a <- logical(m + n)
  for (k in seq_len(m + n - 1)) {
    left <- ml + nl; u <- runif(1)
    isx <- if (ml >= nl) u < ml / left else !(u < nl / left)
    a[k] <- isx; if (isx) ml <- ml - 1 else nl <- nl - 1
  }
  a[m + n] <- ml == 1
  d <- cumsum(a) / m - cumsum(!a) / n
  switch(alt, two.sided = max(abs(d)), greater = max(0, d), less = max(0, -d))
}
check <- function(sizes, alt, seeds = 1:500) {
  r <- vapply(seeds, function(s) { set.seed(s); rsmirnov(1, sizes = sizes, alternative = alt) }, 0)
  c <- vapply(seeds, function(s) { set.seed(s); rule(sizes, alt) }, 0)
  c(mismatches = sum(abs(r - c) > 1e-12), of = length(seeds))
}
out <- list(s1_4g = check(c(1, 4), "greater"), s2_2g = check(c(2, 2), "greater"), s2_3g = check(c(2, 3), "greater"),
  s2_3t = check(c(2, 3), "two.sided"), s3_4l = check(c(3, 4), "less"), s5_7t = check(c(5, 7), "two.sided"),
  s4_2t = check(c(4, 2), "two.sided"), s9_4g = check(c(9, 4), "greater"), s20_30t = check(c(20, 30), "two.sided"))
cat(toJSON(out, auto_unbox = TRUE))
