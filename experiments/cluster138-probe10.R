# cluster138 probe 10: how many uniform random numbers e1071's bclust uses beyond its base stage (bootstrap samples and
# k-means), measured from outside: the position of the next runif in the stream after set.seed, minus the position
# after replaying the base stage with sample and kmeans. Varied: iter.base, base.centers, n, the data's length and ties.
# Black box: public calls on data built here. Written for rStats.js (no ported code).
suppressMessages(library(e1071))
pos <- function(seed, u) { force(u); set.seed(seed); U <- runif(2e5); which(U == u)[1] - 1 }
base <- function(x, seed, ib, bc) {
  set.seed(seed); for (b in seq_len(ib)) { xb <- x[sample(length(x), replace = TRUE)]; kmeans(xb, bc) }
  pos(seed, runif(1))
}
meas <- function(tag, x, seed = 1, k = 4, ib = 10, bc = 20) {
  set.seed(seed); b <- bclust(x, k, iter.base = ib, base.centers = bc, verbose = FALSE)
  tot <- pos(seed, runif(1)); bs <- base(x, seed, ib, bc)
  cat(sprintf("%-28s n=%d distinct=%d total=%d base=%d extra=%d\n", tag, length(x), length(unique(x)), tot, bs, tot - bs))
}
set.seed(1); w <- round(rnorm(40, 50, 15), 1)
meas("w", w); meas("w seed 5", w, 5); meas("w k=2", w, k = 2)
meas("w iter.base 5", w, ib = 5); meas("w iter.base 3", w, ib = 3)
meas("w base.centers 8", w, bc = 8); meas("w base.centers 4", w, bc = 4)
set.seed(2); w80 <- rnorm(80); meas("w80 no ties", w80); meas("w80 bc 4", w80, bc = 4); meas("w80 bc 4 ib 3", w80, ib = 3, bc = 4)
set.seed(3); u60 <- rnorm(60); meas("u60", u60, bc = 4, ib = 1); meas("u60 ib 2", u60, bc = 4, ib = 2)
