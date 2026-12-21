# 1.29.0 experiment 6g: a candidate rule for every step of rsmirnov's draw (log section 6), from 6f: with ml and nl
# values left of the two samples (left = ml + nl), j = floor(u * left); the next value (from the smallest) is the
# first sample's when j >= nl, except at the last step (left = 2), where it is when j < ml. The draws of the rule,
# rebuilt with runif after the same seed, against rsmirnov for several sizes and alternatives. Public functions only.
suppressPackageStartupMessages(library(jsonlite))
rule <- function(sizes, alt) {
  m <- sizes[1]; n <- sizes[2]; ml <- m; nl <- n; a <- logical(m + n)
  for (k in seq_len(m + n - 1)) {
    left <- ml + nl; j <- floor(runif(1) * left)
    isx <- if (left == 2) j < ml else j >= nl
    a[k] <- isx; if (isx) ml <- ml - 1 else nl <- nl - 1
  }
  a[m + n] <- ml == 1
  d <- cumsum(a) / m - cumsum(!a) / n
  switch(alt, two.sided = max(abs(d)), greater = max(d), less = max(-d))
}
check <- function(sizes, alt, seeds = 1:500) {
  r <- vapply(seeds, function(s) { set.seed(s); rsmirnov(1, sizes = sizes, alternative = alt) }, 0)
  c <- vapply(seeds, function(s) { set.seed(s); rule(sizes, alt) }, 0)
  c(mismatches = sum(abs(r - c) > 1e-12), of = length(seeds))
}
out <- list(
  s1_4g = check(c(1, 4), "greater"), s2_3g = check(c(2, 3), "greater"), s2_3t = check(c(2, 3), "two.sided"),
  s3_4l = check(c(3, 4), "less"), s5_7t = check(c(5, 7), "two.sided"), s4_2t = check(c(4, 2), "two.sided")
)
cat(toJSON(out, auto_unbox = TRUE))
