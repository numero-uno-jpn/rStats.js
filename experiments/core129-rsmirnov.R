# 1.29.0 experiment 6: how rsmirnov uses the random stream (designed probes, log section 6). Candidates: each draw a
# random permutation of the pooled data (sample), the first m values one sample and the rest the other, and the
# two-sample statistic of the split; or one sample(..., m) of the indices. Public functions only.
suppressPackageStartupMessages(library(jsonlite))
out <- list()
stat <- function(x, y, alt) {
  v <- sort(unique(c(x, y)))
  d <- ecdf(x)(v) - ecdf(y)(v)
  switch(alt, two.sided = max(abs(d)), greater = max(d), less = max(-d))
}
probe <- function(n, sizes, z, alt = "two.sided", seed = 1) {
  set.seed(seed)
  r <- rsmirnov(n, sizes = sizes, z = z, alternative = alt)
  m <- sizes[1]; N <- sum(sizes)
  zz <- if (is.null(z)) seq_len(N) else z
  c1 <- { set.seed(seed); vapply(1:n, function(k) { i <- sample(N); stat(zz[i[1:m]], zz[i[-(1:m)]], alt) }, 0) }
  c2 <- { set.seed(seed); vapply(1:n, function(k) { i <- sample(N, m); stat(zz[i], zz[-i], alt) }, 0) }
  c3 <- { set.seed(seed); vapply(1:n, function(k) { i <- sample(zz); stat(i[1:m], i[-(1:m)], alt) }, 0) }
  c4 <- { set.seed(seed); vapply(1:n, function(k) { i <- sample(N); stat(zz[i[-(1:(N - m))]], zz[i[1:(N - m)]], alt) }, 0) }
  list(r = r, diffs = c(permFirstM = max(abs(c1 - r)), sampleM = max(abs(c2 - r)), sampleZ = max(abs(c3 - r)), permLastM = max(abs(c4 - r))))
}
out$noties <- probe(10, c(5, 7), NULL)
out$ties <- probe(10, c(5, 7), c(1, 2, 2, 3, 3, 3, 4, 5, 5, 6, 7, 7))
out$greater <- probe(10, c(5, 7), NULL, "greater")
out$unequal <- probe(8, c(9, 4), NULL, seed = 3)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
# the inversion: qsmirnov of uniform draws (also with 1 - u)
inv <- function(n, sizes, z, alt = "two.sided", seed = 1) {
  set.seed(seed); r <- rsmirnov(n, sizes = sizes, z = z, alternative = alt)
  set.seed(seed); u <- runif(n)
  c(qsmirnov_u = max(abs(qsmirnov(u, sizes = sizes, z = z, alternative = alt) - r)), qsmirnov_1mu = max(abs(qsmirnov(1 - u, sizes = sizes, z = z, alternative = alt) - r)))
}
out2 <- list(noties = inv(10, c(5, 7), NULL), ties = inv(10, c(5, 7), c(1, 2, 2, 3, 3, 3, 4, 5, 5, 6, 7, 7)), greater = inv(10, c(5, 7), NULL, "greater"), unequal = inv(8, c(9, 4), NULL, seed = 3))
cat("\n")
cat(toJSON(out2, auto_unbox = TRUE, digits = NA))
