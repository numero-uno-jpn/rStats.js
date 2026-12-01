# rfree1way's use of the random stream (designed probes, 2026-12-01, session 52): its output after set.seed against
# candidates built from the same seed: latent Z = Q(U) + delta_k with U from runif in some order, or from r<dist>
library(jsonlite)
out <- list()
set.seed(29); x <- rfree1way(n = 15, delta = log(3), alloc_ratio = 2)
out$ex <- list(y = x$y, groups = as.character(x$groups), names = names(x), nrow = nrow(x))
set.seed(29); u <- runif(45)
out$cand_runif <- qlogis(u) + c(rep(0, 15), rep(log(3), 30))
set.seed(29); out$cand_rlogis <- rlogis(45) + c(rep(0, 15), rep(log(3), 30))
set.seed(29); out$cand_runif_neg <- qlogis(u) - c(rep(0, 15), rep(log(3), 30))
set.seed(1); out$simple <- rfree1way(n = 3, delta = 0)$y
set.seed(1); out$simple_u <- runif(6)
set.seed(1); out$simple_probit <- rfree1way(n = 3, delta = 0, link = "probit")$y
set.seed(1); out$simple_d1 <- rfree1way(n = 3, delta = 1)$y
set.seed(1); out$blocks <- { z <- rfree1way(n = 2, delta = 0.5, blocks = 2); list(y = z$y, groups = as.character(z$groups), blocks = as.character(z$blocks)) }
set.seed(1); out$prob <- { z <- rfree1way(n = 4, prob = c(0.2, 0.3, 0.5), delta = 1); list(y = as.character(z$y), groups = as.character(z$groups)) }
set.seed(1); out$prob_u <- runif(8)
set.seed(3); out$power <- { p <- power.free1way.test(n = 15, delta = log(3), alloc_ratio = 2); list(n = p$n, power = p$power, delta = p$delta, sig.level = p$sig.level) }
set.seed(3); out$power2 <- { p <- power.free1way.test(n = 15, delta = log(3), alloc_ratio = 2); list(n = p$n, power = p$power, delta = p$delta, sig.level = p$sig.level) }
out$power_seed <- { p <- power.free1way.test(n = 15, delta = log(3), alloc_ratio = 2, seed = 4); list(n = p$n, power = p$power, delta = p$delta, sig.level = p$sig.level) }
out$power_n <- { p <- power.free1way.test(power = 0.8, delta = log(3), seed = 4); list(n = p$n, power = p$power, delta = p$delta, sig.level = p$sig.level) }
cat(toJSON(out, auto_unbox = TRUE, digits = I(15), force = TRUE), "\n")
