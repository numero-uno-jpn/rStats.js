# issue: 576
# oracle-platform: amd64
# The R results of the analysis guide's fourth chapter, "Survival, continued" (docs/guide/04-survival.md and
# docs/ja/guide/04-survival.md, 1.26.0), for test/fixtures/guide04.json: every number the chapter shows, which
# test/guide04.test.ts compares with rStats.js (the data are survival's lung, veteran and rats).
library(jsonlite)
suppressPackageStartupMessages({ library(survival); library(coxme); library(emmeans) })
out <- list(R = R.version.string, arch = R.version$arch, survival = as.character(packageVersion("survival")),
  coxme = as.character(packageVersion("coxme")), emmeans = as.character(packageVersion("emmeans")))
df <- function(d) lapply(d, function(v) if (is.factor(v)) as.character(v) else v)
# 1. Kaplan-Meier curves and the risk table
km <- survfit(Surv(time, status) ~ sex, data = lung)
s <- summary(km, times = c(0, 180, 365, 730), extend = TRUE)
out$km <- list(nrisk = s$n.risk, nevent = s$n.event, ncensor = s$n.censor, surv = s$surv, lower = s$lower,
  upper = s$upper, strata = as.character(s$strata), median = unname(summary(km)$table[, "median"]))
sd <- survdiff(Surv(time, status) ~ sex, data = lung)
out$logrank <- list(chisq = sd$chisq, p = pchisq(sd$chisq, 1, lower.tail = FALSE))
# 2. hazard ratios
l <- subset(lung, !is.na(ph.ecog))
l$ecog <- factor(l$ph.ecog); l$sexf <- factor(l$sex)
fit <- coxph(Surv(time, status) ~ age + sexf + ecog, data = l)
out$cox <- list(coef = unname(coef(fit)), names = names(coef(fit)), se = unname(sqrt(diag(vcov(fit)))),
  hr = unname(exp(coef(fit))), lower = unname(summary(fit)$conf.int[, 3]), upper = unname(summary(fit)$conf.int[, 4]),
  p = unname(summary(fit)$coefficients[, 5]), n = fit$n, nevent = fit$nevent)
e <- emmeans(fit, ~ ecog)
out$emm <- as.data.frame(summary(e, type = "response"))
out$emmPairs <- as.data.frame(summary(pairs(e, adjust = "tukey"), type = "response"))
# 3. effects that change over time
v <- veteran
fv <- coxph(Surv(time, status) ~ karno + age + trt, data = v)
z <- cox.zph(fv)
out$zph <- list(table = unname(z$table), rows = rownames(z$table))
ft <- coxph(Surv(time, status) ~ karno + tt(karno) + age + trt, data = v, tt = function(x, t, ...) x * log(t + 20))
out$tt <- list(coef = unname(coef(ft)), names = names(coef(ft)), se = unname(sqrt(diag(vcov(ft)))),
  loglik = ft$loglik)
v2 <- survSplit(Surv(time, status) ~ ., data = v, cut = c(60, 120), episode = "timegroup")
out$split <- list(nrow = nrow(v2), head = df(v2[1:6, c("time", "status", "karno", "tstart", "timegroup")]))
fs <- coxph(Surv(tstart, time, status) ~ karno * strata(timegroup) + age + trt, data = v2)
out$splitFit <- list(coef = unname(coef(fs)), names = names(coef(fs)), se = unname(sqrt(diag(vcov(fs)))))
# 4. clustered data: frailty and coxme
r <- rats
fg <- coxph(Surv(time, status) ~ rx + frailty(litter), data = r)
out$gammaFrailty <- list(coef = unname(coef(fg)), se = unname(sqrt(diag(fg$var))), theta = fg$history[[1]]$theta,
  history = fg$history[[1]]$history, ilik = fg$history[[1]]$c.loglik, df = fg$df, loglik = fg$loglik)
fn <- coxph(Surv(time, status) ~ rx + frailty(litter, distribution = "gaussian"), data = r)
out$gaussFrailty <- list(coef = unname(coef(fn)), se = unname(sqrt(diag(fn$var))), theta = fn$history[[1]]$theta,
  df = fn$df)
fm <- coxme(Surv(time, status) ~ rx + (1 | litter), data = r, sparse = c(1000, 0.02),
  optpar = list(method = "BFGS", control = list(reltol = 1e-13)))
out$coxme <- list(fixef = unname(fixef(fm)), vcov = unname(as.matrix(vcov(fm))), varcorr = unname(unlist(VarCorr(fm))),
  loglik = unname(fm$loglik), df = unname(fm$df), print = capture.output(print(fm)))
fm0 <- coxph(Surv(time, status) ~ rx, data = r)
a <- anova(fm0, fm)
out$anova <- lapply(as.data.frame(a), unname)
# 5. time-dependent covariates with tmerge
base <- data.frame(id = 1:4, futime = c(10, 20, 15, 8), status = c(1, 0, 1, 0))
lab <- data.frame(id = c(1, 2, 2, 3), day = c(4, 3, 12, 6), dose = c(1, 2, 3, 1))
t1 <- tmerge(base, base, id = id, death = event(futime, status))
t2 <- tmerge(t1, lab, id = id, dose = tdc(day, dose, 0))
out$tmerge <- df(t2)
writeLines(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "null"), "/out/guide04.json")
