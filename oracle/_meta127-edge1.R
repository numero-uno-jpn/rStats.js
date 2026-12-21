# 1.27.0 experiment 6: what was left open (CM.EL's Wald statistic for bcg, the default range of profile for a
# variance) and the edge cases in R (scales, one or two studies, zero and degenerate tables, single-level factors,
# variances 0, boundary correlations, ties) (log 6)
suppressPackageStartupMessages({ library(metafor); library(BiasedUrn); library(jsonlite) })
out <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { out$warnings[[length(out$warnings) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
b <- dat.bcg
# (a) CM.EL's Wald statistic from the tables' conditional MLEs and the exact variances Var(X | odds) at them
n1 <- b$tpos + b$tneg; n2 <- b$cpos + b$cneg; m1 <- b$tpos + b$cpos
th <- sapply(seq_len(nrow(b)), function(i) uniroot(function(t) meanFNCHypergeo(n1[i], n2[i], m1[i], exp(t)) - b$tpos[i], c(-10, 10), tol = 1e-13)$root)
w <- sapply(seq_len(nrow(b)), function(i) varFNCHypergeo(n1[i], n2[i], m1[i], exp(th[i])))
out$cmelTheta <- th; out$cmelW <- w
out$cmelWald <- sum(w * th^2) - sum(w * th)^2 / sum(w)
out$cmelR <- try1(rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, model = "CM.EL", method = "EE")$QE.Wld)
out$cmelRbobyqa <- try1(rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, model = "CM.EL", method = "EE", control = list(optimizer = "bobyqa"))$QE.Wld)
# (b) profile's default range: the same model with the estimates and variances scaled by 1/10 and 1/100
B <- dat.berkey1998
V <- bldiag(lapply(split(B[, c("v1i", "v2i")], B$trial), as.matrix))
g <- rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "UN", data = B)
pr <- function(f, ...) { p <- profile(f, plot = FALSE, progbar = FALSE, steps = 3, ...); list(x = p[[1]], est = c(f$tau2, f$rho)) }
out$profT1 <- try1(pr(g, tau2 = 1)); out$profT2 <- try1(pr(g, tau2 = 2))
B10 <- B; B10$yi <- B$yi / 10; g10 <- rma.mv(yi, V / 100, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "UN", data = B10)
out$profT2s10 <- try1(pr(g10, tau2 = 2)); out$profT1s10 <- try1(pr(g10, tau2 = 1))
k <- dat.konstantopoulos2011
k3 <- k; k3$yi <- k$yi / 10; k3$vi <- k$vi / 100
f3 <- rma.mv(yi, vi, random = ~ 1 | district/school, data = k3)
out$profS1s10 <- try1({ p <- profile(f3, sigma2 = 1, plot = FALSE, progbar = FALSE, steps = 3); list(x = p$sigma2, est = f3$sigma2) })
# (c) edge cases
mh <- function(f) list(beta = f$beta, se = f$se, QE = f$QE, MH = f$MH, TA = f$TA, k = f$k, ky = f$k.yi)
big <- b; big[, c("tpos", "tneg", "cpos", "cneg")] <- big[, c("tpos", "tneg", "cpos", "cneg")] * 1e6
out$mhBig <- try1(mh(rma.mh(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = big)))
out$mhBigRD <- try1(mh(rma.mh(measure = "RD", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = big)))
out$petoBig <- try1(mh(rma.peto(ai = tpos, bi = tneg, ci = cpos, di = cneg, data = big)))
out$mhOne <- try1(mh(rma.mh(measure = "OR", ai = 4, bi = 119, ci = 11, di = 128)))
out$mhAll00 <- try1(mh(rma.mh(measure = "OR", ai = c(0, 0), bi = c(10, 12), ci = c(0, 0), di = c(9, 11))))
out$mhZeroArm <- try1(mh(rma.mh(measure = "OR", ai = c(0, 3, 2), bi = c(0, 17, 10), ci = c(2, 5, 4), di = c(18, 15, 9))))
out$mhNoS <- try1(mh(rma.mh(measure = "OR", ai = c(3, 2), bi = c(17, 10), ci = c(0, 0), di = c(15, 9))))
out$mhIRRzero <- try1(mh(rma.mh(measure = "IRR", x1i = c(0, 3, 4), t1i = c(100, 120, 90), x2i = c(0, 5, 2), t2i = c(110, 100, 95))))
out$petoAll00 <- try1(mh(rma.peto(ai = c(0, 0), bi = c(10, 12), ci = c(0, 0), di = c(9, 11))))
mv <- function(f) list(beta = as.vector(f$beta), se = f$se, sigma2 = f$sigma2, tau2 = f$tau2, rho = f$rho, ll = as.numeric(logLik(f)), QE = f$QE)
ks <- k; ks$yi <- k$yi * 1e-150; ks$vi <- k$vi * 1e-300
out$mvTiny <- try1(mv(rma.mv(yi, vi, random = ~ 1 | district/school, data = ks)))
kb <- k; kb$yi <- k$yi * 1e150; kb$vi <- k$vi * 1e300
out$mvHuge <- try1(mv(rma.mv(yi, vi, random = ~ 1 | district/school, data = kb)))
k1 <- k; k1$one <- 1
out$mvSingle <- try1(mv(rma.mv(yi, vi, random = list(~ 1 | one, ~ 1 | school), data = k1)))
out$mvTwo <- try1(mv(rma.mv(yi = c(0.1, 0.5), V = c(0.01, 0.02), random = ~ 1 | id, data = data.frame(id = 1:2))))
kz <- k; kz$vi[1:3] <- 0
out$mvV0 <- try1(mv(rma.mv(yi, vi, random = ~ 1 | district/school, data = kz)))
out$mvCommon <- try1(mv(rma.mv(yi + 1e8, vi, random = ~ 1 | district/school, data = k)))
out$mvRho1 <- try1(mv(rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "CS", rho = 1, data = B)))
out$mvRhoM <- try1(mv(rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "UN", rho = -0.99, data = B)))
out$rank3 <- try1(ranktest(c(0.1, 0.3, 0.2), c(0.01, 0.02, 0.03))[c("tau", "pval")])
out$rank2 <- try1(ranktest(c(0.1, 0.3), c(0.01, 0.02))[c("tau", "pval")])
out$vcRho1 <- try1(unname(as.matrix(vcalc(c(0.1, 0.2), cluster = c(1, 1), obs = c(1, 2), rho = 1))))
gl <- function(f) list(beta = as.vector(f$beta), se = f$se, tau2 = f$tau2, QW = f$QE.Wld, QL = f$QE.LRT, k = f$k)
out$glmmNoEv <- try1(gl(rma.glmm(measure = "OR", ai = c(0, 0, 0), bi = c(20, 30, 25), ci = c(2, 5, 3), di = c(18, 25, 22), model = "CM.EL")))
out$glmmBig <- try1(gl(rma.glmm(measure = "OR", ai = tpos * 100, bi = tneg * 100, ci = cpos * 100, di = cneg * 100, data = b, model = "UM.FS")))
out$glmmTwo <- try1(gl(rma.glmm(measure = "OR", ai = c(4, 6), bi = c(119, 300), ci = c(11, 29), di = c(128, 274))))
out$glmmPLO0 <- try1(gl(rma.glmm(measure = "PLO", xi = c(0, 3, 5, 0), ni = c(20, 30, 25, 18))))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
