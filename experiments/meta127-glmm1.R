# 1.27.0 experiment 4: rma.glmm: the parts of the fits for OR (UM.FS, UM.RS with cor FALSE and TRUE, CM.AL, CM.EL),
# IRR (UM.FS, CM.EL), PLO and IRLN, EE and ML, nAGQ 7 and 1, a moderator; and candidate formulations as glmer models
# (fixed study effects with the group coded +-1/2 in the random part, the binomial approximation of CM.AL, ...) whose
# log-likelihoods are compared with rma.glmm's; BiasedUrn's density of Fisher's noncentral hypergeometric (log 4)
suppressPackageStartupMessages({ library(metafor); library(lme4); library(BiasedUrn); library(jsonlite) })
out <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { out$warnings[[length(out$warnings) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
info <- function(f) list(beta = unname(as.vector(f$beta)), se = unname(f$se), zval = unname(f$zval), pval = unname(f$pval),
  ci.lb = unname(f$ci.lb), ci.ub = unname(f$ci.ub), vb = unname(as.matrix(f$vb)), tau2 = f$tau2, sigma2 = f$sigma2,
  QE.Wld = f$QE.Wld, QEp.Wld = f$QEp.Wld, QE.LRT = f$QE.LRT, QEp.LRT = f$QEp.LRT, QM = f$QM, QMp = f$QMp, I2 = f$I2, H2 = f$H2,
  k = f$k, p = f$p, fitstats = unname(as.matrix(fitstats(f))), yi = unname(as.vector(f$yi)), vi = unname(as.vector(f$vi)),
  names = rownames(f$beta), print = capture.output(print(f)))
b <- dat.bcg
out$bcg <- list(ai = b$tpos, bi = b$tneg, ci = b$cpos, di = b$cneg, ablat = b$ablat)
for (m in c("UM.FS", "UM.RS", "CM.AL", "CM.EL")) for (me in c("ML", "EE")) out[[paste0("bcg", m, me)]] <- try1(info(rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, model = m, method = me)))
out$bcgUMRScor <- try1(info(rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, model = "UM.RS", cor = TRUE)))
out$bcgUMFSagq1 <- try1(info(rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, model = "UM.FS", nAGQ = 1)))
out$bcgUMFScod1 <- try1(info(rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, model = "UM.FS", coding = 1)))
out$bcgUMFSmod <- try1(info(rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, mods = ~ ablat, data = b, model = "UM.FS")))
out$bcgCMELmod <- try1(info(rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, mods = ~ ablat, data = b, model = "CM.EL")))
out$bcgUMFSt <- try1(info(rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, model = "UM.FS", test = "t")))
# candidates as glmer fits: long data, two rows per study
lg <- data.frame(study = factor(rep(seq_len(nrow(b)), each = 2)), grp = rep(c(1, 0), nrow(b)), ev = as.vector(rbind(b$tpos, b$cpos)), ne = as.vector(rbind(b$tneg, b$cneg)), ablat = rep(b$ablat, each = 2))
lg$gc <- lg$grp - 1/2
c1 <- glmer(cbind(ev, ne) ~ 0 + study + grp + (0 + gc | study), data = lg, family = binomial, nAGQ = 7)
out$candUMFS <- list(ll = as.numeric(logLik(c1)), beta = unname(fixef(c1)["grp"]), tau2 = unname(VarCorr(c1)$study[1]))
c2 <- glmer(cbind(ev, ne) ~ 1 + grp + (1 | study) + (0 + gc | study), data = lg, family = binomial, nAGQ = 1)
out$candUMRS <- list(ll = as.numeric(logLik(c2)), beta = unname(fixef(c2)), vc = lapply(VarCorr(c2), function(v) unname(v[1])))
s <- data.frame(study = factor(seq_len(nrow(b))), a = b$tpos, c = b$cpos, n1 = b$tpos + b$tneg, n2 = b$cpos + b$cneg)
c3 <- glmer(cbind(a, c) ~ 1 + offset(log(n1 / n2)) + (1 | study), data = s, family = binomial, nAGQ = 7)
out$candCMAL <- list(ll = as.numeric(logLik(c3)), beta = unname(fixef(c3)), tau2 = unname(VarCorr(c3)$study[1]))
# the noncentral hypergeometric density (Fisher's) at a few points, and its log-likelihood at rma.glmm's EE estimate
ee <- rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, model = "CM.EL", method = "EE")
out$dfnc <- sapply(seq_len(nrow(b)), function(i) dFNCHypergeo(b$tpos[i], s$n1[i], s$n2[i], b$tpos[i] + b$cpos[i], exp(ee$beta[1])))
out$llCMELee <- sum(log(out$dfnc))
# IRR, PLO and IRLN
h <- dat.hart1999
out$hart <- list(x1i = h$x1i, t1i = h$t1i, x2i = h$x2i, t2i = h$t2i)
for (m in c("UM.FS", "UM.RS", "CM.EL")) out[[paste0("hart", m)]] <- try1(info(rma.glmm(measure = "IRR", x1i = x1i, t1i = t1i, x2i = x2i, t2i = t2i, data = h, model = m)))
pz <- dat.pritz1997
out$pritz <- list(xi = pz$xi, ni = pz$ni)
out$pritzPLO <- try1(info(rma.glmm(measure = "PLO", xi = xi, ni = ni, data = pz)))
out$pritzPLOee <- try1(info(rma.glmm(measure = "PLO", xi = xi, ni = ni, data = pz, method = "EE")))
out$hartIRLN <- try1(info(rma.glmm(measure = "IRLN", xi = x1i, ti = t1i, data = h)))
# zero cells: a double zero (ai = ci = 0) and an all-events table; drop00 TRUE (default) and FALSE
z <- data.frame(ai = c(0, 3, 0, 10, 5, 7, 2), bi = c(20, 17, 30, 0, 15, 13, 18), ci = c(2, 5, 0, 12, 0, 4, 6), di = c(18, 15, 30, 0, 20, 16, 14))
out$zData <- z
for (m in c("UM.FS", "CM.EL", "CM.AL")) {
  out[[paste0("z", m)]] <- try1(info(rma.glmm(measure = "OR", ai = ai, bi = bi, ci = ci, di = di, data = z, model = m)))
  out[[paste0("z", m, "keep")]] <- try1(info(rma.glmm(measure = "OR", ai = ai, bi = bi, ci = ci, di = di, data = z, model = m, drop00 = FALSE)))
}
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
