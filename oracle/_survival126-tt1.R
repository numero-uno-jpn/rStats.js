# 1.26.0 experiment 7: coxph's tt (one and two time-transform terms, the names, against the expanded counting-process
# data), strata by covariate interactions and survfit of a stratified fit, the risk table and cumulative counts of
# summary.survfit at given times, and emmeans on coxph and coxme fits (log 7)
suppressPackageStartupMessages({ library(survival); library(coxme); library(emmeans); library(jsonlite) })
out <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { out$warnings[[length(out$warnings) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
cx <- function(f) list(coef = unname(coef(f)), names = names(coef(f)), var = unname(f$var), loglik = f$loglik,
  iter = f$iter, n = f$n, nevent = f$nevent, score = f$score, wald = f$wald.test, lp = unname(f$linear.predictors),
  summary = unname(summary(f)$coefficients), print = capture.output(print(f)))
v <- veteran
out$tt1 <- try1(cx(coxph(Surv(time, status) ~ trt + karno + tt(karno), data = v, tt = function(x, t, ...) x * log(t + 20))))
out$tt2 <- try1(cx(coxph(Surv(time, status) ~ trt + tt(karno) + tt(age), data = v,
  tt = list(function(x, t, ...) x * log(t + 20), function(x, t, ...) x * (t > 100)))))
out$ttStrata <- try1(cx(coxph(Surv(time, status) ~ karno + tt(karno) + strata(celltype), data = v, tt = function(x, t, ...) x * t / 100)))
out$ttBreslow <- try1(cx(coxph(Surv(time, status) ~ karno + tt(karno), data = v, ties = "breslow", tt = function(x, t, ...) x * t / 100)))
# the same model by survSplit at every event time (the expanded data)
et <- sort(unique(v$time[v$status == 1]))
v2 <- survSplit(Surv(time, status) ~ ., data = v, cut = et)
v2$ttk <- v2$karno * log(v2$time + 20)
out$ttSplit <- try1(cx(coxph(Surv(tstart, time, status) ~ trt + karno + ttk, data = v2)))
# a counting-process tt (the stop time is t)
h <- heart
out$ttCounting <- try1(cx(coxph(Surv(start, stop, event) ~ age + tt(age), data = h, tt = function(x, t, ...) x * t / 100)))
# strata interactions
l <- subset(lung, !is.na(ph.karno))
s1 <- coxph(Surv(time, status) ~ (age + ph.karno) * strata(sex), data = l)
out$strataInt <- try1(cx(s1))
s2 <- coxph(Surv(time, status) ~ age + strata(sex), data = l)
out$strataSimple <- try1(cx(s2))
sf <- survfit(s2, newdata = data.frame(age = c(50, 70)))
out$survfitStrata <- try1(list(time = sf$time, surv = unname(sf$surv), strata = sf$strata, nrisk = sf$n.risk, nevent = sf$n.event,
  ncensor = sf$n.censor, cumhaz = unname(sf$cumhaz), std = unname(sf$std.err), lower = unname(sf$lower), upper = unname(sf$upper)))
sf1 <- survfit(s1, newdata = data.frame(age = 60, ph.karno = 80, sex = 1))
out$survfitStrataInt <- try1(list(time = sf1$time, surv = unname(sf1$surv), strata = sf1$strata, std = unname(sf1$std.err)))
# the risk table and cumulative counts at given times
km <- survfit(Surv(time, status) ~ sex, data = lung)
sm <- summary(km, times = c(0, 100, 250, 500, 750, 1000), extend = TRUE)
out$riskTable <- try1(list(time = sm$time, strata = as.character(sm$strata), nrisk = sm$n.risk, nevent = sm$n.event,
  ncensor = sm$n.censor, surv = sm$surv, cumhaz = sm$cumhaz, lower = sm$lower, upper = sm$upper))
sm2 <- summary(km, times = c(0, 100, 250, 500, 750, 1000), extend = TRUE, censored = TRUE)
out$riskTableCens <- try1(list(nevent = sm2$n.event, ncensor = sm2$n.censor))
out$kmAll <- list(time = km$time, nrisk = km$n.risk, nevent = km$n.event, ncensor = km$n.censor, strata = km$strata,
  cumhaz = km$cumhaz, surv = km$surv)
# emmeans on coxph and coxme fits
l2 <- subset(lung, !is.na(ph.ecog) & !is.na(inst))
l2$ecog <- factor(l2$ph.ecog); l2$sexf <- factor(l2$sex)
c1 <- coxph(Surv(time, status) ~ ecog + sexf + age, data = l2)
e1 <- emmeans(c1, ~ ecog)
out$emmCoxph <- try1(list(s = as.data.frame(summary(e1)), r = as.data.frame(summary(e1, type = "response")),
  p = as.data.frame(summary(pairs(e1))), pr = as.data.frame(summary(pairs(e1), type = "response")), print = capture.output(print(e1))))
e1b <- emmeans(c1, ~ sexf | ecog)
out$emmCoxphBy <- try1(as.data.frame(summary(e1b)))
m1 <- coxme(Surv(time, status) ~ ecog + sexf + age + (1 | inst), data = l2, vfixed = 0.05)
out$m1 <- list(fixef = fixef(m1), vcov = unname(as.matrix(vcov(m1))))
e2 <- try1(emmeans(m1, ~ ecog))
out$emmCoxme <- try1(list(s = as.data.frame(summary(e2)), r = as.data.frame(summary(e2, type = "response")),
  p = as.data.frame(summary(pairs(e2))), print = capture.output(print(e2))))
c3 <- coxph(Surv(time, status) ~ ecog + strata(sexf) + age, data = l2)
out$emmStrata <- try1(as.data.frame(summary(emmeans(c3, ~ ecog))))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
