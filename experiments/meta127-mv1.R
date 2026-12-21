# 1.27.0 experiment 2: rma.mv: the parts of the fits (nested ~ 1 | a/b, ~ inner | outer with CS, HCS, UN, ID, DIAG,
# AR, HAR, a V matrix, two inner | outer terms), ML and REML, the log-likelihood at fixed components (the objective),
# a tight optimiser, test t and dfs contain, moderators and btt (log 2)
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { out$warnings[[length(out$warnings) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
tight <- list(rel.tol = 1e-12, iter.max = 1000, eval.max = 2000)
# the tight optimiser, or the default one when nlminb reports no convergence with it
mv <- function(...) tryCatch(tryCatch(rma.mv(..., control = tight), error = function(e) rma.mv(...)), error = function(e) rma.mv(...))
info <- function(f) list(beta = unname(as.vector(f$beta)), se = unname(f$se), zval = unname(f$zval), pval = unname(f$pval),
  ci.lb = unname(f$ci.lb), ci.ub = unname(f$ci.ub), vb = unname(as.matrix(f$vb)), sigma2 = f$sigma2, tau2 = f$tau2,
  rho = f[["rho"]], gamma2 = f[["gamma2"]], phi = f[["phi"]], QE = f$QE, QEp = f$QEp, QM = f$QM, QMp = f$QMp, k = f$k, p = f$p, m = f[["QMdf"]],
  ddf = unname(f$ddf), dfs = f$dfs, fitstats = unname(as.matrix(fitstats(f))), fitstatsR = unname(as.matrix(fitstats(f, REML = TRUE))),
  s.nlevels = f$s.nlevels, g.nlevels = f$g.nlevels, h.nlevels = f$h.nlevels, names = rownames(f$beta), M = unname(as.matrix(f$M))[1:3, 1:3],
  print = capture.output(print(f)))
k <- dat.konstantopoulos2011
out$konst <- list(yi = k$yi, vi = k$vi, district = k$district, school = k$school, year = k$year, study = k$study)
for (m in c("REML", "ML")) {
  out[[paste0("konst", m)]] <- try1(info(rma.mv(yi, vi, random = ~ 1 | district/school, data = k, method = m)))
  out[[paste0("konst", m, "Tight")]] <- try1(info(tryCatch(rma.mv(yi, vi, random = ~ 1 | district/school, data = k, method = m, control = tight), error = function(e) rma.mv(yi, vi, random = ~ 1 | district/school, data = k, method = m))))
}
# the objective at given components (all fixed)
out$konstFixed <- lapply(list(c(0.01, 0.02), c(0.1, 0.001), c(0, 0.05), c(0.2, 0)), function(s2) list(s2 = s2,
  reml = try1(info(rma.mv(yi, vi, random = ~ 1 | district/school, data = k, sigma2 = s2))),
  ml = try1(info(rma.mv(yi, vi, random = ~ 1 | district/school, data = k, sigma2 = s2, method = "ML")))))
out$konstHalf <- try1(info(tryCatch(rma.mv(yi, vi, random = ~ 1 | district/school, data = k, sigma2 = c(NA, 0.03), control = tight), error = function(e) rma.mv(yi, vi, random = ~ 1 | district/school, data = k, sigma2 = c(NA, 0.03)))))
out$konstMods <- try1(info(tryCatch(rma.mv(yi, vi, mods = ~ year, random = ~ 1 | district/school, data = k, control = tight), error = function(e) rma.mv(yi, vi, mods = ~ year, random = ~ 1 | district/school, data = k))))
out$konstModsT <- try1(info(tryCatch(rma.mv(yi, vi, mods = ~ year, random = ~ 1 | district/school, data = k, test = "t", control = tight), error = function(e) rma.mv(yi, vi, mods = ~ year, random = ~ 1 | district/school, data = k, test = "t"))))
out$konstModsC <- try1(info(tryCatch(rma.mv(yi, vi, mods = ~ year, random = ~ 1 | district/school, data = k, dfs = "contain", control = tight), error = function(e) rma.mv(yi, vi, mods = ~ year, random = ~ 1 | district/school, data = k, dfs = "contain"))))
out$konstList <- try1(info(tryCatch(rma.mv(yi, vi, random = list(~ 1 | district, ~ 1 | study), data = k, control = tight), error = function(e) rma.mv(yi, vi, random = list(~ 1 | district, ~ 1 | study), data = k))))
out$konstInner <- try1(info(tryCatch(rma.mv(yi, vi, random = ~ school | district, data = k, control = tight), error = function(e) rma.mv(yi, vi, random = ~ school | district, data = k))))
# berkey: a V matrix and outcome | trial
b <- dat.berkey1998
V <- bldiag(lapply(split(b[, c("v1i", "v2i")], b$trial), as.matrix))
out$berkey <- list(yi = b$yi, V = unname(V), outcome = as.character(b$outcome), trial = b$trial, year = b$year)
for (s in c("UN", "CS", "HCS", "ID", "DIAG")) {
  out[[paste0("berkey", s)]] <- try1(info(tryCatch(rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = s, data = b, control = tight), error = function(e) rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = s, data = b))))
}
out$berkeyUNml <- try1(info(tryCatch(rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "UN", data = b, method = "ML", control = tight), error = function(e) rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "UN", data = b, method = "ML"))))
out$berkeyUNdefault <- try1(info(rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "UN", data = b)))
out$berkeyFixed <- try1(info(rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "UN", data = b, tau2 = c(0.02, 0.01), rho = 0.5)))
out$berkeyFixedRho <- try1(info(tryCatch(rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "UN", data = b, rho = 0.9, control = tight), error = function(e) rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "UN", data = b, rho = 0.9))))
out$berkeyFE <- try1(info(rma.mv(yi, V, mods = ~ outcome - 1, data = b)))
out$berkeyYear <- try1(info(tryCatch(rma.mv(yi, V, mods = ~ outcome + outcome:I(year - 1983) - 1, random = ~ outcome | trial, struct = "UN", data = b, btt = 3:4, control = tight), error = function(e) rma.mv(yi, V, mods = ~ outcome + outcome:I(year - 1983) - 1, random = ~ outcome | trial, struct = "UN", data = b, btt = 3:4))))
# ishak: four time points, AR and HAR
w <- dat.ishak2007
long <- data.frame(study = rep(w$study, each = 4), time = rep(1:4, nrow(w)), yi = as.vector(t(as.matrix(w[, c("y1i", "y2i", "y3i", "y4i")]))),
  vi = as.vector(t(as.matrix(w[, c("v1i", "v2i", "v3i", "v4i")]))))
long <- long[!is.na(long$yi), ]
out$ishak <- list(study = as.character(long$study), time = long$time, yi = long$yi, vi = long$vi)
for (s in c("AR", "HAR", "CS", "HCS", "UN")) out[[paste0("ishak", s)]] <- try1(info(tryCatch(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ time | study, struct = s, data = long, control = tight), error = function(e) rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ time | study, struct = s, data = long))))
out$ishakARfixed <- try1(info(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ time | study, struct = "AR", data = long, tau2 = 30, rho = 0.7)))
out$ishakARml <- try1(info(tryCatch(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ time | study, struct = "AR", data = long, method = "ML", control = tight), error = function(e) rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ time | study, struct = "AR", data = long, method = "ML"))))
# assink: three levels; and two inner | outer terms
a <- dat.assink2016
out$assink <- list(study = a$study, esid = a$esid, yi = a$yi, vi = a$vi, deltype = as.character(a$deltype), year = a$year)
out$assink3 <- try1(info(tryCatch(rma.mv(yi, vi, random = ~ 1 | study/esid, data = a, control = tight), error = function(e) rma.mv(yi, vi, random = ~ 1 | study/esid, data = a))))
out$assinkTwo <- try1(info(tryCatch(rma.mv(yi, vi, random = list(~ deltype | study, ~ esid | study), struct = c("CS", "ID"), data = a, control = tight), error = function(e) rma.mv(yi, vi, random = list(~ deltype | study, ~ esid | study), struct = c("CS", "ID"), data = a))))
out$assinkDel <- try1(info(tryCatch(rma.mv(yi, vi, mods = ~ deltype, random = ~ 1 | study/esid, data = a, dfs = "contain", control = tight), error = function(e) rma.mv(yi, vi, mods = ~ deltype, random = ~ 1 | study/esid, data = a, dfs = "contain"))))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
