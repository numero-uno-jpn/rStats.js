# 1.27.0 experiment 3: rma.mv's companions: profile (the grid and the values), confint (the profile-likelihood intervals
# of the components), robust (CR1 and CR0, rma.uni and rma.mv), predict (newmods, the prediction intervals with one
# and with several tau2), and vcalc (obs, type, time1, grp1/grp2, w1/w2, rho, phi, subgroup) (log 3)
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { out$warnings[[length(out$warnings) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
k <- dat.konstantopoulos2011
f <- rma.mv(yi, vi, random = ~ 1 | district/school, data = k)
pr <- function(p) { if (is.null(p$sigma2) && !is.null(p[[1]]$sigma2)) return(lapply(p[1:2], function(q) list(x = q$sigma2, ll = q$ll, beta = q$beta, ci.lb = q$ci.lb, ci.ub = q$ci.ub)));
  list(x = c(p$sigma2, p$tau2, p$rho), ll = p$ll) }
out$profS1 <- try1({ p <- profile(f, sigma2 = 1, plot = FALSE, progbar = FALSE); list(x = p$sigma2, ll = p$ll, names = names(p)) })
out$profS2 <- try1({ p <- profile(f, sigma2 = 2, plot = FALSE, progbar = FALSE, steps = 7, xlim = c(0.01, 0.08)); list(x = p$sigma2, ll = p$ll) })
out$profAll <- try1({ p <- profile(f, plot = FALSE, progbar = FALSE, steps = 5); lapply(p[1:2], function(q) list(x = q[[1]], ll = q$ll)) })
out$ciS <- try1({ ci <- confint(f); lapply(ci[1:2], function(q) list(random = unname(q$random), rn = rownames(q$random))) })
out$ciS1 <- try1({ ci <- confint(f, sigma2 = 1, level = 90); list(random = unname(ci$random), rn = rownames(ci$random)) })
b <- dat.berkey1998
V <- bldiag(lapply(split(b[, c("v1i", "v2i")], b$trial), as.matrix))
g <- rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "UN", data = b)
out$gfit <- list(tau2 = g$tau2, rho = g$rho)
out$ciUN <- try1({ ci <- confint(g); lapply(ci[1:3], function(q) list(random = unname(q$random), rn = rownames(q$random))) })
out$profRho <- try1({ p <- profile(g, rho = 1, plot = FALSE, progbar = FALSE); list(x = p$rho, ll = p$ll) })
out$profTau <- try1({ p <- profile(g, tau2 = 2, plot = FALSE, progbar = FALSE); list(x = p$tau2, ll = p$ll) })
# robust
rb <- function(r) list(beta = unname(as.vector(r$beta)), se = unname(r$se), zval = unname(r$zval), pval = unname(r$pval), ci.lb = unname(r$ci.lb), ci.ub = unname(r$ci.ub), vb = unname(as.matrix(r$vb)), QM = r$QM, QMp = r$QMp, ddf = unname(r$ddf), QMdf = r$QMdf, print = capture.output(print(r)))
fm <- rma.mv(yi, vi, mods = ~ year, random = ~ 1 | district/school, data = k)
out$robMv <- try1(rb(robust(f, cluster = district)))
out$robMvMods <- try1(rb(robust(fm, cluster = district)))
out$robMvMods0 <- try1(rb(robust(fm, cluster = district, adjust = FALSE)))
out$robMvSchool <- try1(rb(robust(fm, cluster = study)))
out$robUN <- try1(rb(robust(g, cluster = trial)))
e <- escalc(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)
u <- rma(yi, vi, mods = ~ ablat, data = e)
out$bcg <- list(yi = e$yi, vi = e$vi, ablat = e$ablat, alloc = as.character(e$alloc))
out$robUni <- try1(rb(robust(u, cluster = alloc)))
out$robUniTrial <- try1(rb(robust(u, cluster = trial)))
# predict
pp <- function(x) as.list(as.data.frame(x))
out$predMv <- try1(pp(predict(f)))
out$predMvMods <- try1(pp(predict(fm, newmods = c(1980, 1990))))
out$predUN <- try1(pp(predict(g, newmods = diag(2))))
out$predUNtau <- try1(pp(predict(g, newmods = diag(2), tau2.levels = c(1, 2))))
out$predRob <- try1(pp(predict(robust(fm, cluster = district), newmods = 1985)))
# vcalc
d1 <- data.frame(study = c(1, 1, 1, 2, 2, 3, 3, 3, 3), vi = c(0.1, 0.2, 0.15, 0.3, 0.25, 0.05, 0.07, 0.06, 0.08),
  obs = c(1, 2, 3, 1, 2, 1, 2, 1, 2), type = c(1, 1, 2, 1, 2, 1, 1, 2, 2), time = c(1, 2, 1, 1, 3, 1, 1, 2, 2),
  grp1 = c(2, 3, 2, 2, 3, 2, 2, 2, 2), grp2 = c(1, 1, 1, 1, 1, 1, 1, 1, 1), w1 = c(20, 25, 20, 30, 35, 10, 10, 10, 10), w2 = c(22, 22, 22, 28, 28, 12, 12, 12, 12),
  sub = c(1, 1, 2, 1, 1, 1, 1, 1, 1))
out$vdata <- d1
vc <- function(x) unname(as.matrix(x))
out$vObs <- try1(vc(vcalc(vi, cluster = study, obs = obs, data = d1, rho = 0.6)))
out$vType <- try1(vc(vcalc(vi, cluster = study, type = type, data = d1, rho = 0.4)))
out$vTypeObs <- try1(vc(vcalc(vi, cluster = study, type = type, obs = obs, data = d1, rho = c(0.6, 0.3))))
out$vTime <- try1(vc(vcalc(vi, cluster = study, time1 = time, data = d1, phi = 0.8)))
out$vTimeObs <- try1(vc(vcalc(vi, cluster = study, obs = obs, time1 = time, data = d1, rho = 0.5, phi = 0.9)))
out$vGrp <- try1(vc(vcalc(vi, cluster = study, grp1 = grp1, grp2 = grp2, data = d1)))
out$vGrpW <- try1(vc(vcalc(vi, cluster = study, grp1 = grp1, grp2 = grp2, w1 = w1, w2 = w2, data = d1)))
out$vSub <- try1(vc(vcalc(vi, cluster = study, subgroup = sub, obs = obs, data = d1, rho = 0.6)))
out$vObsType2 <- try1(vc(vcalc(vi, cluster = study, obs = obs, type = type, time1 = time, data = d1, rho = c(0.7, 0.2), phi = 0.5)))
out$vGrpObs <- try1(vc(vcalc(vi, cluster = study, obs = obs, grp1 = grp1, grp2 = grp2, w1 = w1, w2 = w2, data = d1, rho = 0.5)))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
