# power.free1way.test with many simulations (2026-12-01, session 52): its limit, to compare with the exact expected
# information; and the sample size it solves for
library(jsonlite)
pw <- function(...) tryCatch({ p <- power.free1way.test(...); list(n = p$n, power = p$power, delta = as.vector(p$delta)) }, error = function(e) list(error = conditionMessage(e)))
out <- list(
  base = pw(n = 15, delta = log(3), alloc_ratio = 2, nsim = 3000, seed = 1),
  greater = pw(n = 15, delta = log(3), alloc_ratio = 2, nsim = 3000, seed = 1, alternative = "greater"),
  probit = pw(n = 15, delta = 0.6, alloc_ratio = 2, nsim = 3000, seed = 1, link = "probit"),
  cloglog = pw(n = 20, delta = 0.7, nsim = 3000, seed = 1, link = "cloglog"),
  K3 = pw(n = 10, delta = c(0.5, 1), nsim = 3000, seed = 1),
  blocks = pw(n = 8, delta = 0.8, blocks = 3, strata_ratio = c(1, 2, 1), nsim = 3000, seed = 1),
  prob = pw(n = 12, prob = c(0.1, 0.2, 0.3, 0.4), delta = 1, nsim = 3000, seed = 1),
  mu = pw(n = 15, delta = log(3), alloc_ratio = 2, mu = 0.3, nsim = 3000, seed = 1),
  solve_n = pw(power = 0.8, delta = log(3), nsim = 300, seed = 4),
  solve_n_42 = pw(n = 42, delta = log(3), nsim = 300, seed = 4),
  solve_delta = pw(n = 20, power = 0.9, nsim = 300, seed = 4)
)
cat(toJSON(out, auto_unbox = TRUE, digits = I(15)), "\n")
