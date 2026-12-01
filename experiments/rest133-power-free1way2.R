# power.free1way.test (designed probe 2, 2026-12-01, session 52): its default prob = rep(1/n, n) makes discrete
# controls; the data rfree1way gives with that prob after the same seeds (one and two data sets)
library(jsonlite)
out <- list()
for (s in c(4, 5)) {
  set.seed(s)
  d1 <- rfree1way(n = 15, prob = rep(1 / 15, 15), delta = log(3), alloc_ratio = 2)
  d2 <- rfree1way(n = 15, prob = rep(1 / 15, 15), delta = log(3), alloc_ratio = 2)
  out[[paste0("d1_", s)]] <- as.integer(d1$y); out[[paste0("d2_", s)]] <- as.integer(d2$y)
  out$levels <- levels(d1$y)
}
cat(toJSON(out, auto_unbox = TRUE), "\n")
