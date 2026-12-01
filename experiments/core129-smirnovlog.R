# 1.29.0 experiment 10: psmirnov(log.p = TRUE) gave multiples of 1/2000 (experiment 4), as a simulation with the
# default B = 2000 would: whether it depends on the seed, uses the stream, and how it relates to exact and simulate
# (log section 10). Public functions only.
suppressPackageStartupMessages(library(jsonlite))
q <- c(0.2, 0.25, 0.5)
out <- list()
set.seed(1); out$log_seed1 <- psmirnov(q, sizes = c(5, 7), log.p = TRUE); out$after1 <- runif(1)
set.seed(2); out$log_seed2 <- psmirnov(q, sizes = c(5, 7), log.p = TRUE)
set.seed(1); out$no_log_after <- { psmirnov(q, sizes = c(5, 7)); runif(1) }
set.seed(1); out$plain_runif <- runif(1)
out$exact_log <- log(psmirnov(q, sizes = c(5, 7)))
set.seed(1); out$sim_seed1 <- psmirnov(q, sizes = c(5, 7), simulate = TRUE)
set.seed(1); out$log_exact_true <- psmirnov(q, sizes = c(5, 7), exact = TRUE, log.p = TRUE)
set.seed(1); out$log_upper <- psmirnov(q, sizes = c(5, 7), lower.tail = FALSE, log.p = TRUE)
set.seed(1); out$log_B <- psmirnov(q, sizes = c(5, 7), log.p = TRUE, B = 100)
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
