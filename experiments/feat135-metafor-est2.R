# 1.35.0 metafor, the rest, experiment 2: user weights in rma.uni (the tests, predict, confint, errors) and the
# boundaries of PMM, GENQ and GENQM (log 1).
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) { w <- character(0); r <- tryCatch(withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err))); if (is.list(r)) r$warnings <- w; r }
info <- function(f) list(beta = unname(as.vector(f$beta)), se = unname(f$se), zval = unname(f$zval), pval = unname(f$pval), ci.lb = unname(f$ci.lb), ci.ub = unname(f$ci.ub),
  vb = unname(as.matrix(f$vb)), tau2 = f$tau2, se.tau2 = f$se.tau2, QE = f$QE, QEp = f$QEp, QM = f$QM, QMp = f$QMp, I2 = f$I2, H2 = f$H2, R2 = f[["R2"]])
d <- escalc("RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)
n <- dat.bcg$tpos + dat.bcg$tneg + dat.bcg$cpos + dat.bcg$cneg
tight <- list(tol = 1e-12)
out$knhaW <- try1(info(rma(yi, vi, mods = ~ ablat, data = d, method = "GENQ", weights = n, test = "knha")))
out$tW <- try1(info(rma(yi, vi, mods = ~ ablat, data = d, method = "GENQ", weights = n, test = "t")))
out$knhaPMM <- try1(info(rma(yi, vi, data = d, method = "PMM", test = "knha", control = tight)))
out$knhaREMLw <- try1(info(rma(yi, vi, data = d, method = "REML", weights = n, test = "knha")))
out$predW <- try1(lapply(predict(rma(yi, vi, mods = ~ ablat, data = d, method = "GENQ", weights = n), newmods = c(10, 40)), unname))
out$w0 <- try1(info(rma(yi, vi, data = d, method = "GENQ", weights = c(0, n[-1]))))
out$wneg <- try1(info(rma(yi, vi, data = d, method = "GENQ", weights = c(-1, n[-1]))))
out$wNA <- try1(info(rma(yi, vi, data = d, method = "GENQ", weights = c(NA, n[-1]))))
out$wShort <- try1(info(rma(yi, vi, data = d, method = "GENQ", weights = n[-1])))
out$ciTypes <- list(
  genqDefault = try1(confint(rma(yi, vi, data = d, method = "GENQ", weights = n))$random[1, ]),
  genqQP = try1(confint(rma(yi, vi, data = d, method = "GENQ", weights = n), type = "QP")$random[1, ]),
  genqPL = try1(confint(rma(yi, vi, data = d, method = "GENQ", weights = n), type = "PL")$random[1, ]),
  genqmMods = try1(confint(rma(yi, vi, mods = ~ ablat, data = d, method = "GENQM", weights = n, control = tight))$random[1, ]),
  genqMods = try1(confint(rma(yi, vi, mods = ~ ablat, data = d, method = "GENQ", weights = n))$random[1, ]),
  genqMods90 = try1(confint(rma(yi, vi, mods = ~ ablat, data = d, method = "GENQ", weights = n), level = 90)$random[1, ]),
  pmmMods = try1(confint(rma(yi, vi, mods = ~ ablat, data = d, method = "PMM", control = tight))$random[1, ]),
  regW = try1(confint(rma(yi, vi, data = d, method = "REML", weights = n))$random[1, ]))
# little heterogeneity: the boundaries
set.seed(1)
v <- runif(8, 0.01, 0.1); y <- round(rnorm(8, 0, sqrt(v) * 0.6), 3); v <- round(v, 4)
out$small <- list(yi = y, vi = v)
for (m in c("PMM", "PM")) out[[paste0("small", m)]] <- try1(info(rma(y, v, method = m, control = tight)))
out$smallGENQ <- try1(info(rma(y, v, method = "GENQ", weights = 1 / v)))
out$smallGENQM <- try1(info(rma(y, v, method = "GENQM", weights = 1 / v, control = tight)))
out$smallGENQMci <- try1(confint(rma(y, v, method = "GENQM", weights = 1 / v, control = tight))$random[1, ])
# Q between the mean and the median (PM 0 < PMM? no: median < mean, so PMM >= PM)
y2 <- round(rnorm(8, 0, sqrt(v) * 1.1), 3)
out$mid <- list(yi = y2, vi = v)
for (m in c("PMM", "PM", "DL", "REML")) out[[paste0("mid", m)]] <- try1(info(rma(y2, v, method = m, control = tight)))
out$midGENQM <- try1(info(rma(y2, v, method = "GENQM", weights = rep(1, 8), control = tight)))
out$midGENQ <- try1(info(rma(y2, v, method = "GENQ", weights = rep(1, 8))))
# two studies, one moderator with three studies
out$two <- try1(info(rma(c(0.1, 0.5), c(0.01, 0.02), method = "PMM", control = tight)))
out$twoGENQM <- try1(info(rma(c(0.1, 0.5), c(0.01, 0.02), method = "GENQM", weights = c(1, 2), control = tight)))
out$three <- try1(info(rma(c(0.1, 0.5, 0.9), c(0.01, 0.02, 0.015), mods = c(1, 2, 4), method = "GENQM", weights = c(1, 2, 1), control = tight)))
out$one <- try1(info(rma(0.1, 0.01, method = "PMM")))
out$oneG <- try1(info(rma(0.1, 0.01, method = "GENQ", weights = 2)))
# the default tolerance of the root search against a tight one (R's default tol is eps^0.25)
out$defaultTol <- try1(c(rma(d$yi, d$vi, method = "PMM")$tau2, rma(d$yi, d$vi, method = "GENQM", weights = n)$tau2))
out$tightTol <- try1(c(rma(d$yi, d$vi, method = "PMM", control = list(tol = 1e-14))$tau2, rma(d$yi, d$vi, method = "GENQM", weights = n, control = list(tol = 1e-14))$tau2))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
