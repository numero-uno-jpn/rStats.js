# power.free1way.test (designed probes, 2026-12-01, session 52): nsim = 1 and 2 with given seeds, and the data
# rfree1way gives after the same seeds, so that the Hessian approximation can be found from one or two data sets
library(jsonlite)
out <- list()
pw <- function(...) { p <- power.free1way.test(...); list(n = p$n, power = p$power, delta = as.vector(p$delta), sig.level = p$sig.level) }
for (s in c(4, 5)) {
  out[[paste0("p1_", s)]] <- pw(n = 15, delta = log(3), alloc_ratio = 2, nsim = 1, seed = s)
  out[[paste0("p2_", s)]] <- pw(n = 15, delta = log(3), alloc_ratio = 2, nsim = 2, seed = s)
  set.seed(s); d1 <- rfree1way(n = 15, delta = log(3), alloc_ratio = 2); d2 <- rfree1way(n = 15, delta = log(3), alloc_ratio = 2)
  out[[paste0("d1_", s)]] <- d1$y; out[[paste0("d2_", s)]] <- d2$y
}
out$groups <- as.character(rfree1way(n = 15, delta = log(3), alloc_ratio = 2)$groups)
out$p1_4_greater <- pw(n = 15, delta = log(3), alloc_ratio = 2, nsim = 1, seed = 4, alternative = "greater")
out$p1_4_probit <- pw(n = 15, delta = 0.6, alloc_ratio = 2, nsim = 1, seed = 4, link = "probit")
out$p1_4_alpha <- pw(n = 15, delta = log(3), alloc_ratio = 2, nsim = 1, seed = 4, sig.level = 0.01)
out$p1_4_K3 <- pw(n = 10, delta = c(0.5, 1), nsim = 1, seed = 4)
set.seed(4); out$d1_K3 <- rfree1way(n = 10, delta = c(0.5, 1))$y
out$p1_4_mu <- pw(n = 15, delta = log(3), alloc_ratio = 2, nsim = 1, seed = 4, mu = 0.3)
cat(toJSON(out, auto_unbox = TRUE, digits = I(15)), "\n")
