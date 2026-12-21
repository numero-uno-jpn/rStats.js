# 1.35.1 P1 (third part): does a tight control bring rma.glmm's ML fits (glmer) to the optimum? dat.bcg, measures RR,
# OR, PLN; the default control against glmerCtrl with bobyqa's rhoend 1e-12 and glmCtrl's epsilon 1e-14. Public calls.
suppressPackageStartupMessages(library(metafor))
d <- dat.bcg
tight <- list(glmerCtrl = list(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-12, maxfun = 1e5)), glmCtrl = list(epsilon = 1e-14, maxit = 200))
for (m in c("RR", "OR")) for (mo in c("UM.FS", "UM.RS")) {
  t0 <- proc.time()[[3]]
  a <- rma.glmm(measure = m, ai = tpos, bi = tneg, ci = cpos, di = cneg, data = d, model = mo)
  t1 <- proc.time()[[3]]
  b <- tryCatch(rma.glmm(measure = m, ai = tpos, bi = tneg, ci = cpos, di = cneg, data = d, model = mo, control = tight), error = function(e) conditionMessage(e))
  t2 <- proc.time()[[3]]
  if (is.character(b)) { cat(m, mo, "tight:", b, "\n"); next }
  cat(sprintf("%s %s default beta %.12g tau2 %.12g se %.12g | tight beta %.12g tau2 %.12g se %.12g | %.1f s %.1f s\n", m, mo, a$beta[1], a$tau2, a$se[1], b$beta[1], b$tau2, b$se[1], t1 - t0, t2 - t1))
}
a <- rma.glmm(measure = "PLN", xi = tpos, ni = tpos + tneg, data = d)
b <- rma.glmm(measure = "PLN", xi = tpos, ni = tpos + tneg, data = d, control = tight)
cat(sprintf("PLN default beta %.12g tau2 %.12g | tight beta %.12g tau2 %.12g\n", a$beta[1], a$tau2, b$beta[1], b$tau2))
