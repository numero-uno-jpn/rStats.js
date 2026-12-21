# 1.34.1 fix of the meta-analysis errors, probe 1 (experiments/check135-fixmeta-log.md): (a) the null.effect of
# metaprop, metamean and metarate on the scale of sm (the null value used is TE - statistic * seTE), (b) what confint
# of an empty Q-profile set returns besides the bounds (fuzz case 895). Public calls only.
suppressPackageStartupMessages({ library(jsonlite); library(metafor); library(meta) })
out <- list()
n17 <- function(v) sprintf("%.17g", v)
nul <- function(m) list(common = n17(m$TE.common - m$statistic.common * m$seTE.common), random = n17(m$TE.random - m$statistic.random * m$seTE.random),
  stat = n17(c(m$statistic.common, m$statistic.random)), p = n17(c(m$pval.common, m$pval.random)))
ev <- c(3, 10, 25, 7, 0, 40); n <- c(20, 30, 60, 25, 15, 50)
for (s in c("PLOGIT", "PFT", "PAS", "PRAW", "PLN")) out$prop[[s]] <- nul(metaprop(ev, n, sm = s, method = "Inverse", null.effect = 0.3))
out$prop$HK <- nul(metaprop(ev, n, sm = "PLOGIT", method = "Inverse", null.effect = 0.3, method.random.ci = "HK"))
out$prop$default <- nul(metaprop(ev, n, sm = "PLOGIT", method = "Inverse"))
mn <- c(2.1, 3.4, 2.8, 4.0); sdv <- c(1.1, 0.9, 1.5, 1.2); nn <- c(20, 35, 15, 40)
for (s in c("MRAW", "MLN")) out$mean[[s]] <- nul(metamean(nn, mn, sdv, sm = s, null.effect = 2.5))
evr <- c(4, 12, 0, 30, 9); tm <- c(100, 150, 80, 400, 60)
for (s in c("IRLN", "IR", "IRS", "IRFT")) out$rate[[s]] <- nul(metarate(evr, tm, sm = s, method = "Inverse", null.effect = 0.06))
yi <- c(0.4258, 0.3145, 1.323, 0.4024, 0.3171); vi <- c(0.0927, 0.0001302, 5.118, 0.0841, 0.001881)
ci <- confint(rma(yi, vi, method = "ML"), type = "QP", level = 80)
out$emptyQP <- list(random = n17(as.vector(ci$random)), ci.null = ci$ci.null, lb.sign = ci$lb.sign, ub.sign = ci$ub.sign, names = names(ci))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
