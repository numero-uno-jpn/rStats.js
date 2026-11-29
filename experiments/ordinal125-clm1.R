# 1.25.0 experiment 1: clm on the wine data: the parameters, names, covariance, structures, nominal and scale parts,
# weights and offsets, predict, anova, nominal_test, scale_test, confint and convergence (log 1)
suppressPackageStartupMessages({ library(ordinal); library(MASS); library(jsonlite) })
out <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { out$warnings[[length(out$warnings) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
tight <- clm.control(gradTol = 1e-13, relTol = 1e-13, maxIter = 1000L)
info <- function(f) list(coef = as.list(coef(f)), names = names(coef(f)), vcov = unname(vcov(f)),
  vcovNames = rownames(vcov(f)), logLik = as.numeric(logLik(f)), df = attr(logLik(f), "df"),
  niter = as.numeric(f$niter), maxGradient = f$maxGradient, condH = f$cond.H, convergence = f$convergence$code,
  message = f$convergence$messages, alpha = as.list(f$alpha), beta = as.list(f$beta), zeta = as.list(f$zeta),
  tJac = unname(f$tJac), Theta = f$Theta, alphaMat = f$alpha.mat, aliased = f$aliased, edf = f$edf, nobs = f$nobs,
  n = f$n, AIC = AIC(f), BIC = BIC(f), summary = unname(coef(summary(f))), summaryCols = colnames(coef(summary(f))),
  summaryRows = rownames(coef(summary(f))), fitted = unname(fitted(f)))
m1 <- clm(rating ~ temp + contact, data = wine)
out$m1 <- try1(info(m1))
out$m1tight <- try1(info(clm(rating ~ temp + contact, data = wine, control = tight)))
for (l in c("probit", "cloglog", "loglog", "cauchit")) {
  out[[paste0("link_", l)]] <- try1(info(clm(rating ~ temp + contact, data = wine, link = l, control = tight)))
}
w4 <- wine; w4$r4 <- factor(as.integer(wine$rating) %/% 2 + 1, ordered = TRUE)
w6 <- wine; w6$r6 <- cut(wine$response, c(-1, 15, 30, 45, 60, 75, 101), ordered_result = TRUE)
for (th in c("symmetric", "symmetric2", "equidistant")) {
  out[[paste0("th5_", th)]] <- try1(info(clm(rating ~ temp + contact, data = wine, threshold = th, control = tight)))
  out[[paste0("th4_", th)]] <- try1(info(clm(r4 ~ temp + contact, data = w4, threshold = th, control = tight)))
  out[[paste0("th6_", th)]] <- try1(info(clm(r6 ~ temp + contact, data = w6, threshold = th, control = tight)))
}
out$levels4 <- as.list(table(w4$r4)); out$levels6 <- as.list(table(w6$r6))
out$nom <- try1(info(clm(rating ~ temp, nominal = ~ contact, data = wine, control = tight)))
out$nomBoth <- try1(info(clm(rating ~ temp + contact, nominal = ~ contact, data = wine, control = tight)))
wn <- wine; wn$x <- wine$response / 50 - 1
out$nomNum <- try1(info(clm(rating ~ temp, nominal = ~ contact + x, data = wn, control = tight)))
out$nomEqui <- try1(info(clm(rating ~ temp, nominal = ~ contact, data = wine, threshold = "equidistant", control = tight)))
out$sca <- try1(info(clm(rating ~ temp + contact, scale = ~ temp, data = wine, control = tight)))
out$scaNomSym <- try1(info(clm(rating ~ temp, scale = ~ contact, nominal = ~ contact, data = wine,
  threshold = "symmetric", control = tight)))
out$housing <- try1(info(clm(Sat ~ Infl + Type + Cont, weights = Freq, data = housing, control = tight)))
pol <- polr(Sat ~ Infl + Type + Cont, weights = Freq, data = housing, Hess = TRUE)
out$housingPolr <- list(coef = coef(pol), zeta = pol$zeta, logLik = as.numeric(logLik(pol)))
wo <- wine; wo$o <- seq(-1, 1, length.out = 72)
out$offset <- try1(info(clm(rating ~ temp + contact + offset(o), data = wo, control = tight)))
out$scaleOffset <- try1(info(clm(rating ~ temp + contact, scale = ~ temp + offset(o), data = wo, control = tight)))
nd <- expand.grid(temp = c("cold", "warm"), contact = c("no", "yes"))
for (ty in c("prob", "class", "cum.prob", "linear.predictor")) {
  p <- predict(m1, newdata = nd, type = ty)
  out[[paste0("pred_", ty)]] <- lapply(p, function(v) if (is.factor(v)) as.character(v) else unname(v))
  if (ty != "class") {
    p2 <- predict(m1, newdata = nd, type = ty, se.fit = TRUE, interval = TRUE, level = 0.9)
    out[[paste0("predse_", ty)]] <- lapply(p2, unname)
  }
}
p3 <- predict(m1, se.fit = TRUE, interval = TRUE)
out$predFitted <- lapply(p3, unname)
out$predWithResponse <- try1(lapply(predict(m1, newdata = wine[1:5, ], type = "cum.prob"), unname))
out$predClassNone <- as.character(predict(m1, type = "class")$fit)
mi <- clm(rating ~ temp * contact, scale = ~ contact, data = wine, control = tight)
for (ty in c("I", "II", "III")) { a <- anova(mi, type = ty); out[[paste0("anova", ty)]] <- list(rows = rownames(a), cols = colnames(a), v = unname(as.matrix(a))) }
m0 <- clm(rating ~ temp, data = wine, control = tight)
a <- anova(m0, m1); out$anovaLR <- list(rows = rownames(a), cols = colnames(a), v = lapply(a, function(x) unname(x)))
nt <- nominal_test(m1); out$nominalTest <- list(rows = rownames(nt), cols = colnames(nt), v = lapply(nt, unname))
st <- scale_test(m1); out$scaleTest <- list(rows = rownames(st), cols = colnames(st), v = lapply(st, unname))
nth <- nominal_test(clm(Sat ~ Infl + Type + Cont, weights = Freq, data = housing))
out$nominalTestHousing <- list(rows = rownames(nth), v = lapply(nth, unname))
sth <- scale_test(clm(Sat ~ Infl + Type + Cont, weights = Freq, data = housing))
out$scaleTestHousing <- list(rows = rownames(sth), v = lapply(sth, unname))
ci <- confint(m1); out$confint <- list(rows = rownames(ci), cols = colnames(ci), v = unname(ci))
ci2 <- confint(m1, type = "Wald", level = 0.9); out$confintWald <- list(rows = rownames(ci2), cols = colnames(ci2), v = unname(ci2))
ci3 <- confint(out$scaMod <- clm(rating ~ temp + contact, scale = ~ temp, data = wine)); out$confintSca <- list(rows = rownames(ci3), v = unname(ci3))
out$scaMod <- NULL
cv <- convergence(m1); out$convergence <- capture.output(print(cv))
out$print <- capture.output(print(summary(m1)))
out$printNom <- capture.output(print(summary(clm(rating ~ temp + contact, nominal = ~ contact, data = wine))))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
