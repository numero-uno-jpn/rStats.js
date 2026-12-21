# 1.35.0 metafor, the rest, experiment 5: vcalc's time2 (contrasts between time points, within and between subjects)
# and rvars (the correlation matrices given row by row) (log 2).
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) { w <- character(0); r <- tryCatch(withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err))); if (is.list(r)) list(value = r, warnings = w) else list(value = unname(as.matrix(r)), warnings = w) }
vi <- c(0.10, 0.20, 0.15, 0.12, 0.30, 0.25)
cl <- c(1, 1, 1, 2, 2, 2)
out$vi <- vi
# within-subjects: one group, time points 2 and 3 against 1
out$within <- try1(vcalc(vi, cluster = cl, grp1 = c(1, 1, 1, 1, 1, 1), grp2 = c(1, 1, 1, 1, 1, 1), time1 = c(2, 3, 4, 2, 3, 4), time2 = c(1, 1, 1, 1, 1, 1), phi = 0.8))
out$withinW <- try1(vcalc(vi, cluster = cl, grp1 = c(1, 1, 1, 1, 1, 1), grp2 = c(1, 1, 1, 1, 1, 1), time1 = c(2, 3, 4, 2, 3, 4), time2 = c(1, 1, 1, 1, 1, 1), w1 = c(10, 20, 30, 10, 20, 30), w2 = c(15, 15, 15, 40, 40, 40), phi = 0.8))
# consecutive contrasts 2-1, 3-2, 4-3
out$chain <- try1(vcalc(vi, cluster = cl, grp1 = rep(1, 6), grp2 = rep(1, 6), time1 = c(2, 3, 4, 2, 3, 4), time2 = c(1, 2, 3, 1, 2, 3), phi = 0.6))
# between-subjects at one time with time1 = time2
out$between <- try1(vcalc(vi, cluster = cl, grp1 = c(2, 3, 4, 2, 3, 4), grp2 = c(1, 1, 1, 1, 1, 1), time1 = c(1, 1, 1, 1, 1, 1), time2 = c(1, 1, 1, 1, 1, 1), phi = 0.8))
out$betweenNoT <- try1(vcalc(vi, cluster = cl, grp1 = c(2, 3, 4, 2, 3, 4), grp2 = c(1, 1, 1, 1, 1, 1)))
# mixed: groups and times
out$mixed <- try1(vcalc(vi, cluster = cl, grp1 = c(2, 2, 3, 2, 2, 1), grp2 = c(1, 1, 1, 1, 2, 1), time1 = c(2, 3, 2, 1, 2, 3), time2 = c(1, 1, 1, 1, 1, 2), w1 = c(10, 12, 14, 20, 22, 24), w2 = c(11, 13, 15, 21, 23, 25), phi = 0.7))
# time1 and time2 without groups
out$noGrp <- try1(vcalc(vi, cluster = cl, time1 = c(2, 3, 4, 2, 3, 4), time2 = c(1, 1, 1, 1, 1, 1), phi = 0.8))
out$noGrp2 <- try1(vcalc(vi, cluster = cl, time1 = c(2, 3, 4, 2, 3, 4), time2 = c(1, 2, 3, 1, 1, 1), phi = 0.5))
# time2 without time1, without phi
out$noT1 <- try1(vcalc(vi, cluster = cl, grp1 = rep(1, 6), grp2 = rep(1, 6), time2 = c(1, 1, 1, 1, 1, 1), phi = 0.8))
out$noPhi <- try1(vcalc(vi, cluster = cl, grp1 = rep(1, 6), grp2 = rep(1, 6), time1 = c(2, 3, 4, 2, 3, 4), time2 = rep(1, 6)))
# with obs and type
out$withObs <- try1(vcalc(vi, cluster = cl, obs = c(1, 2, 1, 1, 2, 3), rho = 0.5, grp1 = rep(1, 6), grp2 = rep(1, 6), time1 = c(2, 2, 3, 2, 2, 3), time2 = rep(1, 6), phi = 0.8))
# rvars: the berkey example (vi = 1) and correlation rows
b <- dat.berkey1998
out$berkey <- list(v1i = b$v1i, v2i = b$v2i, author = as.character(b$author), trial = b$trial)
out$rvBerkey <- try1(vcalc(vi = 1, cluster = author, rvars = c(v1i, v2i), data = b))
d <- data.frame(study = c(1, 1, 2, 3, 3, 3, 3), vi = c(0.1, 0.2, 0.3, 0.1, 0.2, 0.3, 0.4),
  r1 = c(1, 0.6, 1, 1, 0.8, 0.5, 0.5), r2 = c(NA, 1, NA, 99, 1, 0.5, 0.5), r3 = c(NA, NA, NA, 99, 99, 1, 0.8), r4 = c(NA, NA, NA, 99, 99, 99, 1))
out$rvData <- as.list(d)
out$rv <- try1(vcalc(vi, cluster = study, rvars = c(r1, r2, r3, r4), data = d))
out$rvRange <- try1(vcalc(vi, cluster = study, rvars = c(r1:r4), data = d))
out$rvIgnored <- try1(vcalc(vi, cluster = study, rvars = c(r1, r2, r3, r4), obs = c(1, 2, 1, 1, 2, 3, 4), rho = 0.1, data = d))
d$sub <- c(1, 1, 1, 1, 1, 2, 2)
out$rvSub <- try1(vcalc(vi, cluster = study, subgroup = sub, rvars = c(r1, r2, r3, r4), data = d))
out$rvShort <- try1(vcalc(vi, cluster = study, rvars = c(r1, r2, r3), data = d))
d2 <- d; d2$r1[7] <- 0.99; d2$r2[7] <- -0.9
out$rvNotPD <- try1(vcalc(vi, cluster = study, rvars = c(r1, r2, r3, r4), data = d2))
d3 <- d; d3$r1[2] <- NA
out$rvNA <- try1(vcalc(vi, cluster = study, rvars = c(r1, r2, r3, r4), data = d3))
d4 <- d; d4$r1[2] <- 1.5
out$rvOut <- try1(vcalc(vi, cluster = study, rvars = c(r1, r2, r3, r4), data = d4))
d5 <- d[c(1, 3, 2, 4, 5, 6, 7), ]
out$rvOrder <- try1(vcalc(vi, cluster = study, rvars = c(r1, r2, r3, r4), data = d5))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
