# 1.34.0 check, group B: how mvtnorm's pmvnorm/pmvt behave by dimension (exact or randomised), and how accurate Miwa
# and a small abseps are, to choose the references of oracle/mvt.R (log: experiments/check134-B-log.md)
suppressPackageStartupMessages({ library(mvtnorm); library(jsonlite) })
out <- list()
R2 <- matrix(c(1, 0.5, 0.5, 1), 2)
R3 <- matrix(c(1, 0.5, 0.3, 0.5, 1, -0.2, 0.3, -0.2, 1), 3)
R5 <- diag(5); R5[R5 == 0] <- 0.4
pr <- function(x) c(value = as.numeric(x), error = attr(x, "error"))
# repeated calls with different seeds: an exact algorithm gives the same bits and error 0
rep3 <- function(f) t(sapply(1:3, function(s) { set.seed(s); pr(f()) }))
out$n2 <- rep3(function() pmvnorm(c(-1, -2), c(1.5, 0.5), corr = R2))
out$n3 <- rep3(function() pmvnorm(c(-1, -2, -1), c(1.5, 0.5, 2), corr = R3))
out$n5 <- rep3(function() pmvnorm(rep(-1, 5), rep(1.5, 5), corr = R5))
out$t2int <- rep3(function() pmvt(c(-1, -2), c(1.5, 0.5), df = 5, corr = R2))
out$t2frac <- tryCatch(pmvt(c(-1, -2), c(1.5, 0.5), df = 5.5, corr = R2), error = function(e) conditionMessage(e))
out$t3int <- rep3(function() pmvt(c(-1, -2, -1), c(1.5, 0.5, 2), df = 5, corr = R3))
out$n5_small <- rep3(function() pmvnorm(rep(-1, 5), rep(1.5, 5), corr = R5, algorithm = GenzBretz(maxpts = 1e7, abseps = 1e-9, releps = 0)))
out$n5_miwa <- rep3(function() pmvnorm(rep(-1, 5), rep(1.5, 5), corr = R5, algorithm = Miwa(steps = 4096)))
out$n5_miwa128 <- rep3(function() pmvnorm(rep(-1, 5), rep(1.5, 5), corr = R5, algorithm = Miwa(steps = 128)))
out$n3_tvpack <- rep3(function() pmvnorm(rep(-Inf, 3), c(1.5, 0.5, 2), corr = R3, algorithm = TVPACK(abseps = 1e-14)))
out$n3_gb_upper <- rep3(function() pmvnorm(rep(-Inf, 3), c(1.5, 0.5, 2), corr = R3))
out$t3_tvpack <- rep3(function() pmvt(rep(-Inf, 3), c(1.5, 0.5, 2), df = 5, corr = R3, algorithm = TVPACK(abseps = 1e-14)))
# the time of a small-abseps t in 5 dimensions
tm <- system.time({ set.seed(1); v <- pmvt(rep(-1, 5), rep(1.5, 5), df = 4, corr = R5, algorithm = GenzBretz(maxpts = 1e7, abseps = 1e-8, releps = 0)) })
out$t5_small <- c(pr(v), seconds = tm[["elapsed"]])
set.seed(1); out$q2 <- qmvnorm(0.95, corr = R2)[c("quantile", "f.quantile", "estim.prec")]
set.seed(1); out$qt2 <- qmvt(0.95, df = 5, corr = R2)[c("quantile", "f.quantile", "estim.prec")]
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
