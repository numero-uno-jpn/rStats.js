# 1.35.1 P3a probe 1 (experiments/check1351-p3a-log.md section 2): designed inputs for the new kinds of
# fuzz1351-distributions-dpq. Public calls only.
pr <- function(label, v) cat(label, ":", sprintf("%.17g", v), "\n")
# pbeta with both shapes 0 (half the mass at 0 and half at 1)
pr("pbeta(x, 0, 0) x = -Inf -1 0 0.5 1 Inf", pbeta(c(-Inf, -1, 0, 0.5, 1, Inf), 0, 0))
pr("pbeta(x, 0, 0, log.p) x = -Inf -1 0 0.5 1 Inf", pbeta(c(-Inf, -1, 0, 0.5, 1, Inf), 0, 0, log.p = TRUE))
pr("pbeta(-Inf, 2, 3), pbeta(-Inf, 0, 3), pbeta(-Inf, 2, 0)", c(pbeta(-Inf, 2, 3), pbeta(-Inf, 0, 3), pbeta(-Inf, 2, 0)))
# central df at Inf
pr("df(Inf, 3, 5), df(Inf, 3, 5, log) , df(Inf, 0.5, 0.003), df(1e300, 3, 5, log)", c(df(Inf, 3, 5), df(Inf, 3, 5, log = TRUE), df(Inf, 0.5, 0.003), df(1e300, 3, 5, log = TRUE)))
pr("df(1e300, 2.27e-48, 1086.1, log)", df(1e300, 2.2722084410182374e-48, 1086.1002211246671, log = TRUE))
# dweibull at 1e300 with a large shape, dbeta at 1 with a huge shape2
pr("dweibull(c(1e10, 1e300), 39343.18)", dweibull(c(1e10, 1e300), 39343.179421110035))
pr("dweibull(1e300, 2), dweibull(1e300, 200)", c(dweibull(1e300, 2), dweibull(1e300, 200)))
pr("dbeta(1, 21.17, 1.2e69, ncp = 52531), dbeta(1, 21.17, 1.2e69), dbeta(1, 2, 1e10), dbeta(1, 2, 1e300)", c(dbeta(1, 21.166294136118346, 1.1997495847354868e+69, ncp = 52531.270195499768), dbeta(1, 21.166294136118346, 1.1997495847354868e+69), dbeta(1, 2, 1e10), dbeta(1, 2, 1e300)))
pr("dbeta(0, 1.2e69, 2), dbeta(0.5, 2, 1e300)", c(dbeta(0, 1e69, 2), dbeta(0.5, 2, 1e300)))
# degenerate gamma: shape Inf or 0, scale or rate 0
pr("qgamma(c(-Inf, 0), Inf, scale = 0, lower = F, log = T)", qgamma(c(-Inf, 0), Inf, scale = 0, lower.tail = FALSE, log.p = TRUE))
pr("qgamma(c(0, 0.5, 1), Inf, scale = 0), qgamma(c(0, 0.5, 1), Inf), qgamma(c(0, 0.5, 1), 2, scale = 0)", c(qgamma(c(0, 0.5, 1), Inf, scale = 0), qgamma(c(0, 0.5, 1), Inf), qgamma(c(0, 0.5, 1), 2, scale = 0)))
pr("pgamma(c(0, 1, Inf), 0, rate = 0), pgamma(c(0, 1, Inf), 2, rate = 0), pgamma(c(0, 1, Inf), 0)", c(pgamma(c(0, 1, Inf), 0, rate = 0), pgamma(c(0, 1, Inf), 2, rate = 0), pgamma(c(0, 1, Inf), 0)))
pr("pgamma(c(0, 1, Inf), Inf, rate = 0), pgamma(c(0, 1, Inf), Inf)", c(pgamma(c(0, 1, Inf), Inf, rate = 0), pgamma(c(0, 1, Inf), Inf)))
# invalid scale with p at its edges
pr("qgamma(c(0, 1, 0.5), 13.185, scale = -27.9), qnbinom(c(0, 1, 0.5), size = -1.071, mu = 0), qnbinom(c(0, 1, 0.5), size = -1, mu = 3)", c(qgamma(c(0, 1, 0.5), 13.185, scale = -27.9), qnbinom(c(0, 1, 0.5), size = -1.071, mu = 0), qnbinom(c(0, 1, 0.5), size = -1, mu = 3)))
pr("qnorm(c(0, 1, 0.5), 0, -1), qexp(c(0, 1, 0.5), -1), qpois(c(0, 1, 0.5), -1)", c(qnorm(c(0, 1, 0.5), 0, -1), qexp(c(0, 1, 0.5), -1), qpois(c(0, 1, 0.5), -1)))
# qhyper at the edges of p, upper tail on the log scale
pr("qhyper(c(-Inf, 0), 2448, 20, 1, lower = F, log = T), qhyper(c(0, 1), 2448, 20, 1, lower = F), qhyper(c(-Inf, 0), 2448, 20, 1, log = T)", c(qhyper(c(-Inf, 0), 2448, 20, 1, lower.tail = FALSE, log.p = TRUE), qhyper(c(0, 1), 2448, 20, 1, lower.tail = FALSE), qhyper(c(-Inf, 0), 2448, 20, 1, log.p = TRUE)))
pr("qbinom(c(-Inf, 0), 5, 0.3, log = T), qpois(c(-Inf, 0), 3, lower = F, log = T)", c(qbinom(c(-Inf, 0), 5, 0.3, log.p = TRUE), qpois(c(-Inf, 0), 3, lower.tail = FALSE, log.p = TRUE)))
# qhyper with m = 12.25: R's p function around rStats.js's 4 and 3 and R's 12
pr("phyper(2:5, 12.25, 2341017551, 213980, lower = F, log = T)", phyper(2:5, 12.25, 2341017551, 213980, lower.tail = FALSE, log.p = TRUE))
pr("phyper(2:5, 12, 2341017551, 213980, lower = F, log = T)", phyper(2:5, 12, 2341017551, 213980, lower.tail = FALSE, log.p = TRUE))
pr("qhyper(c(-34.338905296878728, -28.621578597114773), 12, ..., lower = F, log = T)", qhyper(c(-34.338905296878728, -28.621578597114773), 12, 2341017551, 213980, lower.tail = FALSE, log.p = TRUE))
pr("qhyper(exp(c(-34.338905296878728, -28.621578597114773)), 12.25, ..., lower = F)", qhyper(exp(c(-34.338905296878728, -28.621578597114773)), 12.25, 2341017551, 213980, lower.tail = FALSE))
# signed rank and Wilcoxon quantiles: R's own p functions around both answers
pr("psignrank(c(0, 9356, 9357), 755, log = T)", psignrank(c(0, 9356, 9357), 755, log.p = TRUE))
pr("psignrank(c(101922, 101923, 101924), 755, log = T)", psignrank(c(101922, 101923, 101924), 755, log.p = TRUE))
pr("psignrank(c(100134, 100135, 100139, 100140), 755, log = T)", psignrank(c(100134, 100135, 100139, 100140), 755, log.p = TRUE))
pr("psignrank(c(75593, 75594, 75606, 75607), 464)", psignrank(c(75593, 75594, 75606, 75607), 464))
pr("pwilcox(c(5487, 5488, 6432, 6433), 53, 122, lower = F, log = T)", pwilcox(c(5487, 5488, 6432, 6433), 53, 122, lower.tail = FALSE, log.p = TRUE))
pr("pwilcox(c(5645, 5646, 6465, 6466, 5393, 5394, 5395, 5396), 53, 122, lower = F, log = T)", pwilcox(c(5645, 5646, 6465, 6466, 5393, 5394, 5395, 5396), 53, 122, lower.tail = FALSE, log.p = TRUE))
pr("pwilcox(c(0, 103, 104), 21, 117, log = T)", pwilcox(c(0, 103, 104), 21, 117, log.p = TRUE))
pr("pwilcox(c(1272, 1273, 1275, 1276), 11, 116, lower = F)", pwilcox(c(1272, 1273, 1275, 1276), 11, 116, lower.tail = FALSE))
# dnbinom with size 0
pr("dnbinom(c(0, 1e-9, 1), size = 0, mu = 5e5, log = T), dnbinom(c(0, 1), size = 0, prob = 0.5, log = T)", c(dnbinom(c(0, 1e-9, 1), size = 0, mu = 503536.34400888649, log = TRUE), dnbinom(c(0, 1), size = 0, prob = 0.5, log = TRUE)))
emit_done <- cat("done\n")
