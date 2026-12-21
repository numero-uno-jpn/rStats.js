# 1.34.0 X3b (experiments/check134-X3b-log.md): the follow-up functions of models on degenerate data: clmm with no
# between-group variance (summary, vcov, anova against clm), coxme with no between-group variance (predict, anova);
# the self-starting models at degenerate parameters (a scale of 0, x at the midpoint) and getInitial on a constant
# response, on too few points and on a line; stats4's mle with a parameter the likelihood does not use, and with two
# observations (summary, confint); model.tables, proj, se.contrast, replications, alias and dummy.coef of aov fits with
# a group of one, one observation per group, a constant response, an aliased column and a factor of one level. Each
# call records R's value, its warnings, or its error (time limit 60 s; printed output to stderr). One JSON document
# on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(ordinal); library(survival); library(coxme); library(stats4) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
out <- list(version = R.version.string)
# clmm: the groups' distributions equal (no between-group variance)
yo <- factor(c("a", "b", "c", "a", "b", "c", "b", "a", "c", "c", "b", "a", "a", "c", "b", "b"))
xo <- c(1.2, 2.5, 3.1, 0.8, 2.2, 3.6, 1.9, 1.1, 2.8, 3.3, 2.0, 0.9, 1.4, 3.0, 2.4, 1.7)
go <- rep(c("g1", "g2", "g3", "g4"), each = 4)
dco <- data.frame(y = yo, x = xo, g = go)
message("clmm")
out$clmm <- list(
  no_between = run({ f <- clmm(y ~ x + (1 | g), data = dco); s <- summary(f)
    list(coef = unname(coef(f)), se = unname(s$coefficients[, 2]), stDev = unname(f$stDev), logLik = as.numeric(logLik(f))) }),
  no_between_vcov = run(list(vcov = as.vector(vcov(clmm(y ~ x + (1 | g), data = dco))))),
  no_between_anova = run({ a <- anova(clm(y ~ x, data = dco), clmm(y ~ x + (1 | g), data = dco))
    list(logLik = a$logLik, LR = a$LR.stat, df = a$df, p = a[["Pr(>Chisq)"]]) }))
# (the data above are in fact separated in x: a below 1.5, c from 2.8; kept under their name) the same groups with a
# response not separated, whose groups differ little (the variance at or near 0)
dco2 <- data.frame(y = factor(c("a", "c", "b", "b", "a", "c", "c", "b", "a", "b", "c", "a", "b", "a", "c", "b")), x = xo, g = go)
out$clmm$mixed <- run({ f <- clmm(y ~ x + (1 | g), data = dco2); s <- summary(f)
  list(coef = unname(coef(f)), se = unname(s$coefficients[, 2]), stDev = unname(f$stDev), logLik = as.numeric(logLik(f))) })
out$clmm$mixed_vcov <- run(list(vcov = as.vector(vcov(clmm(y ~ x + (1 | g), data = dco2)))))
out$clmm$mixed_anova <- run({ a <- anova(clm(y ~ x, data = dco2), clmm(y ~ x + (1 | g), data = dco2))
  list(logLik = a$logLik, LR = a$LR.stat, df = a$df, p = a[["Pr(>Chisq)"]]) })
# coxme: no between-group variance, and clusters of one
tt <- c(5, 8, 3, 9, 12, 4, 7, 10, 6, 11, 2, 13)
st <- c(1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0)
xc <- c(0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1)
gc <- rep(c("c1", "c2", "c3"), 4)
dcx <- data.frame(time = tt, status = st, x = xc, g = gc)
message("coxme")
out$coxme <- list(
  predict_lp = run(list(lp = unname(predict(coxme(Surv(time, status) ~ x + (1 | g), data = dcx), type = "lp")))),
  predict_risk = run(list(risk = unname(predict(coxme(Surv(time, status) ~ x + (1 | g), data = dcx), type = "risk")))),
  anova = run({ a <- anova(coxme(Surv(time, status) ~ x + (1 | g), data = dcx)); list(loglik = a$loglik, chisq = a$Chisq, df = a$Df, p = a[["P(>|Chi|)"]]) }),
  anova_cox = run({ a <- anova(coxph(Surv(time, status) ~ x, data = dcx), coxme(Surv(time, status) ~ x + (1 | g), data = dcx))
    list(loglik = a$loglik, chisq = a$Chisq, df = a$Df, p = a[["P(>|Chi|)"]]) }))
# the self-starting models at degenerate parameters: value and gradient (by columns)
ssv <- function(v) list(value = as.vector(v), gradient = as.vector(attr(v, "gradient")))
message("selfstart")
out$ss <- list(
  logis_scal0 = run(ssv(SSlogis(c(-1, 0, 1), 1, 0, 0))),
  micmen_k0 = run(ssv(SSmicmen(c(0, 1, 2), 2, 0))),
  asymp_x_big = run(ssv(SSasymp(c(0, 1e3), 1, 0, 1))),
  weibull_x0 = run(ssv(SSweibull(c(0, 1), 2, 1, 0.5, 2))),
  gompertz_b3_0 = run(ssv(SSgompertz(c(0, 1, 2), 3, 1, 0))),
  fpl_scal0 = run(ssv(SSfpl(c(-1, 0, 1), 0, 1, 0, 0))))
xs <- c(1, 2, 3, 4, 5, 6, 7, 8)
message("getInitial")
out$getInitial <- list(
  logis_const = run(as.list(getInitial(y ~ SSlogis(x, Asym, xmid, scal), data = data.frame(x = xs, y = rep(2, 8))))),
  micmen_two = run(as.list(getInitial(y ~ SSmicmen(x, Vm, K), data = data.frame(x = c(1, 2), y = c(1, 1.5))))),
  micmen_line = run(as.list(getInitial(y ~ SSmicmen(x, Vm, K), data = data.frame(x = xs, y = 0.5 * xs)))),
  asymp_line = run(as.list(getInitial(y ~ SSasymp(x, Asym, R0, lrc), data = data.frame(x = xs, y = 1 + 0.5 * xs)))),
  logis_three = run(as.list(getInitial(y ~ SSlogis(x, Asym, xmid, scal), data = data.frame(x = c(1, 2, 3), y = c(1, 2, 2.5))))))
# stats4::mle: a parameter the likelihood does not use; a normal with two observations
message("mle")
y2 <- c(1.2, 2.0)
nll_flat <- function(m, b) -sum(dnorm(c(1.2, 2.0, 1.7), m, 1, log = TRUE))
nll_norm <- function(m, lsd) -sum(dnorm(y2, m, exp(lsd), log = TRUE))
out$mle <- list(
  flat = run({ f <- mle(nll_flat, start = list(m = 1, b = 0)); list(coef = unname(coef(f)), se = unname(sqrt(diag(vcov(f))))) }),
  flat_summary = run({ s <- summary(mle(nll_flat, start = list(m = 1, b = 0))); list(est = unname(s@coef[, 1]), se = unname(s@coef[, 2]), m2logL = s@m2logL) }),
  two = run({ f <- mle(nll_norm, start = list(m = 1, lsd = 0)); s <- summary(f); list(est = unname(s@coef[, 1]), se = unname(s@coef[, 2]), m2logL = s@m2logL) }),
  two_confint = run({ ci <- confint(mle(nll_norm, start = list(m = 1, lsd = 0))); list(lower = unname(ci[, 1]), upper = unname(ci[, 2])) }))
# aov helpers
message("aov")
g1 <- c("a", "a", "a", "b", "b", "b", "c")
y1 <- c(5.1, 4.8, 5.5, 6.2, 6.8, 6.1, 4.1)
mt <- function(fit, ...) { m <- model.tables(fit, ...); list(g = as.vector(m$tables$g)) }
dsat <- data.frame(y = c(1, 2, 4), g = c("a", "b", "c"))
dcon <- data.frame(y = rep(3, 6), g = c("a", "a", "b", "b", "c", "c"))
out$aov <- list(
  mt_one_means = run(mt(aov(y ~ g, data = data.frame(y = y1, g = g1)), "means")),
  mt_one_effects = run(mt(aov(y ~ g, data = data.frame(y = y1, g = g1)))),
  mt_sat_means = run(mt(aov(y ~ g, data = dsat), "means")),
  mt_sat_se = run({ m <- model.tables(aov(y ~ g, data = dsat), se = TRUE); list(se = unname(unlist(m$se))) }),
  mt_const = run(mt(aov(y ~ g, data = dcon))),
  mt_const_se = run({ m <- model.tables(aov(y ~ g, data = dcon), se = TRUE); list(se = unname(unlist(m$se))) }),
  proj_sat = run(list(proj = as.vector(proj(aov(y ~ g, data = dsat))))),
  proj_const = run(list(proj = as.vector(proj(aov(y ~ g, data = dcon))))),
  sec_sat = run(list(se = se.contrast(aov(y ~ g, data = dsat), list(dsat$g == "a", dsat$g == "b"), data = dsat))),
  sec_const = run(list(se = se.contrast(aov(y ~ g, data = dcon), list(dcon$g == "a", dcon$g == "b"), data = dcon))),
  rep_unbal = run(as.list(replications(~ g, data = data.frame(g = g1)))),
  rep_one_level = run(as.list(replications(~ g + h, data = data.frame(g = rep("a", 4), h = c("u", "v", "u", "v"))))),
  alias_dup = run({ a <- alias(lm(y ~ x + z, data = data.frame(y = y1, x = 1:7, z = 2 * (1:7)))); list(complete = as.vector(a$Complete)) }),
  alias_none = run({ a <- alias(lm(y ~ x, data = data.frame(y = y1, x = 1:7))); list(complete = if (is.null(a$Complete)) "none" else "some") }),
  dummy_alias = run({ dc <- dummy.coef(lm(y ~ g + h, data = data.frame(y = y1, g = g1, h = g1))); list(g = unname(dc$g), h = unname(dc$h)) }),
  dummy_sat = run({ dc <- dummy.coef(lm(y ~ g, data = dsat)); list(intercept = unname(dc[["(Intercept)"]]), g = unname(dc$g)) }))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null"), "\n")
