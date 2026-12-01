# check134-C2-misc.R: which warnings R gives in the functions whose rStats.js results have no `warnings` (1.34.0,
# group C2): stats4's summary, profile and confint of mle fits (a negative variance at a bound, a fit at a bound, a
# flat profile), uniroot (iterations exhausted, infinite and missing values of f, extendInt), optimize (missing and
# infinite values), integrate (stop.on.error = FALSE), powerSurvEpi's ssizeCT, cmprsk's timepoints
# (times beyond the data), quantreg's anova.rq, coxme's anova, BradleyTerry2's BTabilities and qvcalc, anova of loess
# fits, qcc's overdispersion test, tsdiag, spec.ar and spectrum of short and constant series, summary of free1way fits
# and power.free1way.test.
# Output: JSON on stdout (each call's warnings in order, or its error). Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages({
  library(stats4); library(powerSurvEpi); library(cmprsk); library(quantreg); library(survival)
  library(coxme); library(BradleyTerry2); library(qvcalc); library(qcc)
})
pdf(NULL)
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ expr; list(ok = TRUE) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") },
                                    message = function(c) invokeRestart("muffleMessage")),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(w)
  r
}
res <- list(R = R.version.string)
# stats4
y <- c(26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8)
nll <- function(lambda = 5) -sum(dpois(y, lambda, log = TRUE))
f0 <- mle(nll)
res$mle_summary <- grab(summary(f0))
res$mle_profile <- grab(profile(f0))
res$mle_confint <- grab(confint(f0))
negq <- function(p = 0.5) -(p - 2)^2
res$mle_negvar_fit <- grab(mle(negq, method = "L-BFGS-B", lower = 0, upper = 1))
fneg <- suppressWarnings(mle(negq, method = "L-BFGS-B", lower = 0, upper = 1))
res$mle_negvar_vcov <- list(vcov = unname(vcov(fneg)), coef = unname(coef(fneg)))
res$mle_negvar_summary <- grab(summary(fneg))
res$mle_negvar_profile <- grab(profile(fneg))
res$mle_negvar_confint <- grab(confint(fneg))
binom <- function(p = 0.5) -dbinom(0, 10, p, log = TRUE)
fb <- mle(binom, method = "L-BFGS-B", lower = 0.005, upper = 0.995)
res$mle_bound_summary <- grab(summary(fb))
res$mle_bound_profile <- grab(profile(fb))
res$mle_bound_confint <- grab(confint(fb))
ec50 <- data.frame(x = 0:10, y = y)
mll2 <- function(ymax = 15, xhalf = 6) with(ec50, -sum(dpois(y, lambda = ymax / (1 + x / xhalf), log = TRUE)))
f2 <- suppressWarnings(mle(mll2))
res$mle2_summary <- grab(summary(f2))
res$mle2_profile <- grab(profile(f2))
res$mle2_confint <- grab(confint(f2))
flat <- function(a = 1, b = 1) (a - 2)^2 + 0 * b
res$mle_flat_fit <- grab(mle(flat))
ff <- suppressWarnings(tryCatch(mle(flat), error = function(e) NULL))
if (!is.null(ff)) res$mle_flat_summary <- grab(summary(ff))
# uniroot
res$uniroot_ok <- grab(uniroot(function(x) x^2 - 2, c(0, 2)))
res$uniroot_maxiter <- grab(uniroot(function(x) x^2 - 2, c(0, 2), maxiter = 3))
res$uniroot_maxiter_value <- tryCatch(suppressWarnings(uniroot(function(x) x^2 - 2, c(0, 2), maxiter = 3))[c("root", "iter", "estim.prec")], error = function(e) conditionMessage(e))
res$uniroot_inf_lower <- grab(uniroot(function(x) if (x <= 0) -Inf else x - 1, c(0, 2)))
res$uniroot_inf_upper <- grab(uniroot(function(x) if (x >= 2) Inf else x - 1, c(0, 2)))
res$uniroot_nan_inside <- grab(uniroot(function(x) if (abs(x - 1.3) < 0.2) NaN else x - 1, c(0, 2)))
res$uniroot_inf_inside <- grab(uniroot(function(x) if (x > 0.9 && x < 1) Inf else x - 1, c(0, 2)))
res$uniroot_extend <- grab(uniroot(function(x) x - 10, c(0, 2), extendInt = "yes"))
res$uniroot_extend_maxiter <- grab(uniroot(function(x) x - 1e6, c(0, 2), extendInt = "yes", maxiter = 5))
res$uniroot_tol0 <- grab(uniroot(function(x) x^3 - 2, c(0, 2), tol = 1e-300))
# optimize
res$optimize_ok <- grab(optimize(function(x) (x - 1)^2, c(0, 3)))
res$optimize_na <- grab(optimize(function(x) if (x > 2) NA else (x - 1)^2, c(0, 3)))
res$optimize_inf <- grab(optimize(function(x) if (x > 2) Inf else (x - 1)^2, c(0, 3)))
res$optimize_ninf <- grab(optimize(function(x) if (x > 2.5) -Inf else (x - 1)^2, c(0, 3)))
# integrate
res$integrate_ok <- grab(integrate(dnorm, -Inf, Inf))
res$integrate_subdiv <- grab(integrate(function(x) sin(1 / x), 0.001, 1, subdivisions = 3, stop.on.error = FALSE))
res$integrate_divergent <- grab(integrate(function(x) 1 / x, 0, 1, stop.on.error = FALSE))
res$integrate_roundoff <- grab(integrate(function(x) x^-0.999, 0, 1, rel.tol = 1e-12, stop.on.error = FALSE))
# powerSurvEpi::ssizeCT.default
res$ssizect <- grab(ssizeCT.default(power = 0.8, k = 1, pE = 0.3, pC = 0.4, RR = 0.6, alpha = 0.05))
res$ssizect_rr1 <- grab(ssizeCT.default(power = 0.8, k = 1, pE = 0.3, pC = 0.4, RR = 1, alpha = 0.05))
res$ssizect_p0 <- grab(ssizeCT.default(power = 0.8, k = 2, pE = 0, pC = 0, RR = 0.5, alpha = 0.05))
res$ssizect_power1 <- grab(ssizeCT.default(power = 0.99999, k = 0.5, pE = 0.9, pC = 0.95, RR = 2, alpha = 0.05))
# cmprsk::timepoints
ftime <- c(1.2, 2.3, 3.1, 4.0, 4.4, 5.6, 6.1, 7.3, 8.8, 9.0, 2.2, 3.8)
fstatus <- c(1, 2, 1, 0, 1, 2, 1, 0, 2, 1, 1, 0)
grp <- c(1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2)
ci <- cuminc(ftime, fstatus, grp)
res$timepoints_in <- grab(timepoints(ci, c(2, 5)))
res$timepoints_beyond <- grab(timepoints(ci, c(0.5, 20)))
res$timepoints_one <- grab(timepoints(cuminc(ftime, fstatus), 3))
# quantreg::anova.rq
dq <- data.frame(x = c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12), z = c(2, 1, 4, 3, 6, 5, 8, 7, 10, 9, 12, 11),
                 y = c(1.2, 2.1, 2.9, 4.3, 5.1, 5.8, 7.4, 8.0, 8.8, 10.4, 11.1, 11.8))
res$anova_rq_taus <- grab({ fq <- rq(y ~ x, tau = c(0.25, 0.5, 0.75), data = dq); anova(fq) })
res$anova_rq_taus_sep <- grab({ fq <- rq(y ~ x + z, tau = c(0.25, 0.75), data = dq); anova(fq, joint = FALSE) })
res$anova_rq_nested <- grab({ f1 <- rq(y ~ x, data = dq); f2 <- rq(y ~ x + z, data = dq); anova(f2, f1) })
dtie <- data.frame(x = c(1, 1, 2, 2, 3, 3, 4, 4), y = c(1, 2, 2, 3, 3, 4, 4, 5))
res$anova_rq_ties <- grab({ f1 <- rq(y ~ 1, data = dtie); f2 <- rq(y ~ x, data = dtie); anova(f2, f1) })
res$anova_rq_ties_taus <- grab({ fq <- rq(y ~ x, tau = c(0.25, 0.5), data = dtie); anova(fq) })
# coxme anova
f1 <- coxme(Surv(time, status) ~ rx + (1 | litter), data = rats)
c0 <- coxph(Surv(time, status) ~ rx, data = rats)
res$coxme_anova_two <- grab(anova(c0, f1))
res$coxme_anova_one <- grab(anova(f1))
f3 <- coxme(Surv(time, status) ~ rx + sex + (1 | litter), data = rats)
res$coxme_anova_nested <- grab(anova(f1, f3))
# BradleyTerry2: BTabilities, qvcalc
cit <- countsToBinomial(citations)
names(cit)[1:2] <- c("journal1", "journal2")
bt <- BTm(cbind(win1, win2), journal1, journal2, ~ journal, id = "journal", data = cit)
res$btabilities <- grab(BTabilities(bt))
res$qvcalc <- grab(qvcalc(BTabilities(bt)))
sep <- data.frame(p1 = factor(c("a", "a", "b", "a", "b", "c"), levels = c("a", "b", "c", "d")),
                  p2 = factor(c("b", "c", "c", "d", "d", "d"), levels = c("a", "b", "c", "d")),
                  win1 = c(3, 2, 1, 4, 2, 1), win2 = c(0, 1, 2, 0, 1, 2))
bts <- suppressWarnings(BTm(cbind(win1, win2), p1, p2, data = sep))
res$btabilities_sep <- grab(BTabilities(bts))
res$qvcalc_sep <- grab(qvcalc(BTabilities(bts)))
res$qvcalc_neg <- grab(qvcalc(diag(c(1, 1, 1)) - 0.9 * (matrix(1, 3, 3) - diag(3)) * 0.5, estimates = c(0, 1, 2)))
# loess anova
dl <- data.frame(x = 1:30, y = sin((1:30) / 4) + ((1:30) %% 3) / 10)
res$anova_loess <- grab(anova(loess(y ~ x, dl, span = 0.9), loess(y ~ x, dl, span = 0.5)))
res$anova_loess_same <- grab(anova(loess(y ~ x, dl, span = 0.5), loess(y ~ x, dl, span = 0.5)))
# qcc overdispersion test
res$qcc_od_binom <- grab(qcc.overdispersion.test(c(12, 15, 8, 10, 4, 7, 16, 9, 14, 10), size = rep(50, 10), type = "binomial"))
res$qcc_od_pois <- grab(qcc.overdispersion.test(c(12, 15, 8, 10, 4, 7, 16, 9, 14, 10), type = "poisson"))
res$qcc_od_zero <- grab(qcc.overdispersion.test(rep(0, 10), type = "poisson"))
res$qcc_od_binom_zero <- grab(qcc.overdispersion.test(rep(0, 10), size = rep(50, 10), type = "binomial"))
# tsdiag, spec.ar, spectrum
lh <- as.numeric(LakeHuron)
res$tsdiag_arima <- grab(tsdiag(arima(lh, order = c(1, 0, 0))))
res$tsdiag_structts <- grab(tsdiag(StructTS(lh, type = "level")))
res$specar_short <- grab(spec.ar(c(1, 3, 2, 5, 4), plot = FALSE))
res$specar_const <- grab(spec.ar(rep(2, 20), plot = FALSE))
res$specpgram_const <- grab(spectrum(rep(2, 20), plot = FALSE))
res$specpgram_short <- grab(spectrum(c(1, 3, 2), plot = FALSE))
res$specpgram_spans <- grab(spectrum(lh, spans = c(3, 5), plot = FALSE))
res$spectrum_ar <- grab(spectrum(lh, method = "ar", plot = FALSE))
# free1way (R 4.6's stats)
v <- c(1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 7.1, 2.2, 3.8, 5.9, 6.4, 8.0, 8.8, 9.5)
g <- factor(strsplit("aaaaaaaabbbbbbb", "")[[1]])
fw <- free1way(v ~ g)
for (tt in c("Permutation", "Wald", "LRT", "Rao")) res[[paste0("free1way_summary_", tt)]] <- grab(summary(fw, test = tt))
res$free1way_summary <- grab(summary(fw))
res$power_free1way <- grab(power.free1way.test(n = 20, delta = 0.5))
res$power_free1way_n <- grab(power.free1way.test(power = 0.8, delta = 0.5))
res$power_free1way_small <- grab(power.free1way.test(n = 2, delta = 0.1))
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null", force = TRUE))
