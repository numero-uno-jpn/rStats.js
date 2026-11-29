# issue: 577
# oracle-platform: amd64
# The R results of the analysis guide's fifth chapter, "Meta-analysis" (docs/guide/05-meta-analysis.md and
# docs/ja/guide/05-meta-analysis.md, 1.27.0), for test/fixtures/guide05.json: every number the chapter shows, which
# test/guide05.test.ts compares with rStats.js (the data are metadat's dat.bcg, dat.konstantopoulos2011 and
# dat.berkey1998).
library(jsonlite)
suppressPackageStartupMessages({ library(metafor); library(emmeans) })
out <- list(R = R.version.string, arch = R.version$arch, metafor = as.character(packageVersion("metafor")))
b <- dat.bcg
out$bcg <- list(tpos = b$tpos, tneg = b$tneg, cpos = b$cpos, cneg = b$cneg, ablat = b$ablat, alloc = as.character(b$alloc), author = b$author, year = b$year)
# 1. effect sizes and the random-effects model
e <- escalc(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b)
f <- rma(yi, vi, data = e)
out$re <- list(yi = as.vector(e$yi), vi = as.vector(e$vi), beta = as.vector(f$beta), se = f$se, ci = c(f$ci.lb, f$ci.ub), tau2 = f$tau2, I2 = f$I2, QE = f$QE, QEp = f$QEp,
  pred = as.list(as.data.frame(predict(f, transf = exp))))
# 2. Mantel-Haenszel and Peto
mh <- rma.mh(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b)
mo <- rma.mh(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b)
pe <- rma.peto(ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b)
out$mh <- list(rr = exp(c(mh$beta, mh$ci.lb, mh$ci.ub)), or = exp(c(mo$beta, mo$ci.lb, mo$ci.ub)), cmh = mo$MH, cmhp = mo$MHp, ta = mo$TA, tap = mo$TAp, peto = exp(c(pe$beta, pe$ci.lb, pe$ci.ub)), petoQ = pe$QE)
# 3. the binomial-normal model
g <- rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b)
ge <- rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, model = "CM.EL")
out$glmm <- list(or = exp(c(g$beta, g$ci.lb, g$ci.ub)), tau2 = g$tau2, lrt = g$QE.LRT, orEL = exp(c(ge$beta, ge$ci.lb, ge$ci.ub)), tau2EL = ge$tau2)
# 4. moderators and estimated marginal means
fm <- rma(yi, vi, mods = ~ ablat, data = e)
fa <- rma(yi, vi, mods = ~ alloc, data = e)
em <- as.data.frame(summary(emmeans(emmprep(fa), ~ alloc, type = "response")))
out$mods <- list(beta = as.vector(fm$beta), se = fm$se, R2 = fm$R2, tau2 = fm$tau2, QM = fm$QM, QMp = fm$QMp, emm = as.list(em))
# 5. a three-level model
k <- dat.konstantopoulos2011
out$konst <- list(yi = k$yi, vi = k$vi, district = k$district, school = k$school, year = k$year)
m3 <- rma.mv(yi, vi, random = ~ 1 | district/school, data = k)
ci <- confint(m3)
r3 <- robust(m3, cluster = district)
out$ml <- list(beta = as.vector(m3$beta), se = m3$se, sigma2 = m3$sigma2, ci1 = as.vector(ci[[1]]$random[1, ]), ci2 = as.vector(ci[[2]]$random[1, ]),
  robSe = r3$se, robP = r3$pval, ll = as.numeric(logLik(m3)))
# 6. a multivariate model
B <- dat.berkey1998
V <- vcalc(vi, cluster = trial, obs = outcome, rho = 0.4, data = B)
mv <- rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "UN", data = B)
out$berkey <- list(yi = B$yi, vi = B$vi, trial = B$trial, outcome = as.character(B$outcome), V = unname(as.matrix(V)),
  beta = as.vector(mv$beta), se = mv$se, tau2 = mv$tau2, rho = mv$rho)
# 7. publication bias
out$bias <- list(rank = ranktest(f)[c("tau", "pval")], reg = regtest(f)[c("zval", "pval")])
writeLines(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "null"), "/out/guide05.json")
