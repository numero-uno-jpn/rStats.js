# oracle-platform: amd64
# issue: 595
# Public outputs of MASS's negative.binomial, theta.ml, theta.md, theta.mm and glm.nb, and of the generics on the fits
# (stats, car, emmeans, sandwich, lmtest), for test/fixtures/glmnb142.json (1.42.0). The behaviour is in
# oracle/glmnb-behaviour.md; the experiments behind it in experiments/glmnb142-*. Public calls only. The fits use a
# tight control, so that R is near the maximum that rStats.js goes to; `loose` holds R's default.
library(jsonlite)
suppressPackageStartupMessages({ library(MASS); library(emmeans); library(sandwich); library(lmtest) })
run <- function(expr) {
  warns <- character(0)
  value <- withCallingHandlers(
    tryCatch(expr, error = function(e) structure(list(message = conditionMessage(e)), class = "caught")),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
    message = function(m) invokeRestart("muffleMessage"))
  if (inherits(value, "caught")) return(list(error = value$message, warnings = warns))
  list(value = value, warnings = unique(warns))
}
tight <- glm.control(epsilon = 1e-14, maxit = 500)
out <- list(R = R.version.string, arch = R.version$arch, MASS = as.character(packageVersion("MASS")))

d <- quine
d$w <- rep(c(1, 2, 0.5, 3, 0), length.out = nrow(d))
d$lo <- log(rep(c(1, 2, 3, 4), length.out = nrow(d)))
d$z <- (seq_len(nrow(d)) %% 7) / 3
d$big <- d$Days * 1e6
d$dup <- as.numeric(d$Age)
dz <- data.frame(y = c(0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 12, 0, 0, 1, 0, 0, 30, 0, 0, 2), x = 1:20)
du <- data.frame(y = c(2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 3, 2), x = 1:12)
ds <- data.frame(y = c(1, 5, 20, 0, 3, 44, 2, 9), x = c(1, 2, 3, 1.5, 2.5, 4, 0.5, 3.5))
assign("d", d, envir = globalenv())
chr <- function(df) as.list(as.data.frame(lapply(df, function(v) if (is.factor(v)) as.character(v) else v), stringsAsFactors = FALSE))
out$data <- list(d = chr(d), dz = chr(dz), du = chr(du), ds = chr(ds))
mat <- function(m) if (is.null(m)) NULL else unname(matrix(as.numeric(m), nrow(m)))

glm_out <- function(f, full = FALSE) {
  s <- summary(f)
  o <- list(coefficients = unname(coef(f)), names = names(coef(f)), deviance = deviance(f), null_deviance = f$null.deviance,
       aic = f$aic, df_residual = f$df.residual, df_null = f$df.null, rank = f$rank, converged = f$converged,
       dispersion = s$dispersion, table = mat(s$coefficients), table_cols = colnames(s$coefficients), vcov = mat(vcov(f)),
       fitted = unname(fitted(f)), nobs = nobs(f))
  if (full) {
    for (ty in c("deviance", "pearson", "working", "response")) o[[paste0("resid_", ty)]] <- unname(residuals(f, ty))
    nd <- d[c(1, 20, 47, 90, 146), ]
    pl <- predict(f, newdata = nd, se.fit = TRUE); pr <- predict(f, newdata = nd, type = "response", se.fit = TRUE)
    o$predict <- list(rows = c(1, 20, 47, 90, 146), link = unname(pl$fit), link_se = unname(pl$se.fit), response = unname(pr$fit),
                      response_se = unname(pr$se.fit), scale = pl$residual.scale)
    o$hat <- unname(hatvalues(f)); o$rstandard_deviance <- unname(rstandard(f, type = "deviance"))
    o$rstandard_pearson <- unname(rstandard(f, type = "pearson")); o$rstudent <- unname(rstudent(f))
    o$cooks <- unname(cooks.distance(f)); o$dffits <- unname(dffits(f)); o$covratio <- unname(covratio(f))
    o$dfbeta <- mat(dfbeta(f)[1:5, , drop = FALSE]); o$dfbetas <- mat(dfbetas(f)[1:5, , drop = FALSE])
  }
  o
}
nb_out <- function(f, full = FALSE, ci = FALSE) {
  o <- glm_out(f, full)
  ll <- logLik(f)
  o <- c(o, list(theta = f$theta, se_theta = f$SE.theta, twologlik = f$twologlik, logLik = as.numeric(ll), logLik_df = attr(ll, "df"),
                 AIC = AIC(f), BIC = BIC(f), extractAIC = extractAIC(f), extractAIC_bic = extractAIC(f, k = log(nobs(f)))))
  if (ci) { o$confint <- mat(run(confint(f))$value); o$confint_90 <- mat(run(confint(f, level = 0.9))$value); o$confint_default <- mat(confint.default(f)) }
  o
}
wrap <- function(r, f) if (is.null(r$error)) c(f(r$value), list(warnings = r$warnings)) else r

## 1. the family under glm (theta known)
fam <- list()
fam$log2 <- wrap(run(glm(Days ~ Sex + Age, family = negative.binomial(2), data = d, control = tight)), function(f) glm_out(f, TRUE))
fam$w05 <- wrap(run(glm(Days ~ Sex + Age + z, family = negative.binomial(0.5), data = d, weights = w, control = tight)), glm_out)
fam$sqrt <- wrap(run(glm(Days ~ Age, family = negative.binomial(3, link = "sqrt"), data = d, control = tight)), glm_out)
fam$identity <- wrap(run(glm(Days ~ Age, family = negative.binomial(3, link = "identity"), data = d, control = tight)), glm_out)
fam$offset <- wrap(run(glm(Days ~ Sex + z + offset(lo), family = negative.binomial(1.3), data = d, control = tight)), glm_out)
fam$default <- wrap(run(glm(Days ~ Sex + Age, family = negative.binomial(2), data = d)), function(f) c(glm_out(f), list(iter = f$iter)))
fam$theta1e6 <- wrap(run(glm(Days ~ Sex + Age, family = negative.binomial(1e6), data = d, control = tight)), glm_out)
fam$theta1em3 <- wrap(run(glm(Days ~ Sex + Age, family = negative.binomial(1e-3), data = d, control = tight)), glm_out)
out$family <- fam

## 2. theta.ml, theta.md, theta.mm
gp <- glm(Days ~ Sex + Age, family = poisson, data = d, control = tight)
gw <- glm(Days ~ Sex + Age, family = poisson, data = d, weights = w, control = tight)
th <- function(y, mu, dfr, w = NULL) {
  n <- if (is.null(w)) length(y) else sum(w)
  ww <- if (is.null(w)) rep(1, length(y)) else w
  ml <- run(theta.ml(y, mu, n, weights = ww, limit = 200, eps = 1e-14)); mld <- run(theta.ml(y, mu, n, weights = ww))
  md <- run(theta.md(y, mu, dfr, weights = ww, limit = 200, eps = 1e-14)); mm <- run(theta.mm(y, mu, dfr, weights = ww, limit = 200, eps = 1e-14))
  list(y = y, mu = unname(mu), dfr = dfr, weights = w, ml = as.numeric(ml$value), ml_se = attr(ml$value, "SE"), ml_warnings = ml$warnings,
       ml_default = as.numeric(mld$value), ml_default_se = attr(mld$value, "SE"),
       md = as.numeric(md$value), md_warnings = md$warnings, mm = as.numeric(mm$value), mm_warnings = mm$warnings)
}
gz <- glm(y ~ x, family = poisson, data = dz, control = tight); gu <- glm(y ~ x, family = poisson, data = du, control = tight)
gs <- glm(y ~ x, family = poisson, data = ds, control = tight)
out$theta <- list(quine = th(d$Days, fitted(gp), gp$df.residual), weighted = th(d$Days, fitted(gw), gw$df.residual, d$w),
                  zeros = th(dz$y, fitted(gz), gz$df.residual), under = th(du$y, fitted(gu), gu$df.residual),
                  small = th(ds$y, fitted(gs), gs$df.residual),
                  fit = list(ml = as.numeric(theta.ml(gp, limit = 200, eps = 1e-14)), md = as.numeric(theta.md(gp, limit = 200, eps = 1e-14)),
                             mm = as.numeric(theta.mm(gp, limit = 200, eps = 1e-14))))

## 3. glm.nb (tight control)
nb <- list()
m1 <- glm.nb(Days ~ Sex + Age, data = d, control = tight)
m0 <- glm.nb(Days ~ Sex, data = d, control = tight)
m2 <- glm.nb(Days ~ Sex * Age, data = d, control = tight)
mE <- glm.nb(Days ~ Eth, data = d, control = tight)
nb$m1 <- c(nb_out(m1, TRUE, TRUE), list(formula = "Days ~ Sex + Age"))
nb$m0 <- c(nb_out(m0), list(formula = "Days ~ Sex"))
nb$m2 <- c(nb_out(m2, FALSE, TRUE), list(formula = "Days ~ Sex * Age"))
nb$weights <- wrap(run(glm.nb(Days ~ Sex + Age, data = d, weights = w, control = tight)), function(f) nb_out(f, FALSE, TRUE))
nb$offset <- wrap(run(glm.nb(Days ~ Sex + Age + offset(lo), data = d, control = tight)), nb_out)
nb$sqrt <- wrap(run(glm.nb(Days ~ Age + z, data = d, link = sqrt, control = tight)), nb_out)
nb$identity <- wrap(run(glm.nb(Days ~ Age, data = d, link = identity, control = tight)), nb_out)
nb$intercept <- wrap(run(glm.nb(Days ~ 1, data = d, control = tight)), nb_out)
# (R's default control: with epsilon = 1e-14 its QR no longer finds the aliased column)
nb$aliased <- wrap(run(glm.nb(Days ~ Age + dup, data = d)), nb_out)
nb$big <- wrap(run(glm.nb(big ~ Sex + Age, data = d, control = tight)), nb_out)
nb$zeros_init <- wrap(run(glm.nb(y ~ x, data = dz, init.theta = 0.1, control = tight)), nb_out)
nb$small <- wrap(run(glm.nb(y ~ x, data = ds, control = tight)), nb_out)
nb$numeric <- wrap(run(glm.nb(Days ~ z, data = d, control = tight)), nb_out)
out$nb <- nb
# R's default control, and the cases where R does not reach the maximum (recorded, compared loosely or not at all)
lo <- function(r) if (is.null(r$error)) list(coefficients = unname(coef(r$value)), theta = r$value$theta, se_theta = r$value$SE.theta,
                                              twologlik = r$value$twologlik, converged = r$value$converged, warnings = r$warnings) else r
out$loose <- list(m1 = lo(run(glm.nb(Days ~ Sex + Age, data = d))), zeros = lo(run(glm.nb(y ~ x, data = dz))),
                  under = lo(run(glm.nb(y ~ x, data = du))), allzero = lo(run(glm.nb(rep(0, 12) ~ x, data = du))),
                  negative = lo(run(glm.nb(I(y - 3) ~ x, data = du))), nonint = lo(run(glm.nb(I(y + 0.5) ~ x, data = ds))),
                  big12 = lo(run(glm.nb(I(Days * 1e12) ~ Sex + Age, data = d))))
out$poisson <- list(under = list(coefficients = unname(coef(gu)), twologlik = 2 * as.numeric(logLik(gu)), deviance = deviance(gu)),
                    zeros = list(twologlik = 2 * as.numeric(logLik(gz))))

## 4. anova
av <- function(a) list(theta = a$theta, df_residual = a[["Resid. df"]], twologlik = a[["   2 x log-lik."]], df = a[["   df"]], lr = a[["LR stat."]], p = a[["Pr(Chi)"]])
a1 <- run(anova(m1))
out$anova <- list(three = av(anova(m0, m1, m2)), reversed = av(anova(m2, m1, m0)), same_df = av(anova(m0, mE)),
                  single = list(df = a1$value$Df, deviance = a1$value$Deviance, df_residual = a1$value[["Resid. Df"]],
                                resid_dev = a1$value[["Resid. Dev"]], p = a1$value[["Pr(>Chi)"]], warnings = a1$warnings))

## 5. the generics on the fits
tab <- function(a) c(as.list(as.data.frame(a)), list(rows = rownames(a)))
mf <- glm.nb(Days ~ Sex + Age + Eth + Lrn, data = d, control = tight)
st <- run(step(mf, trace = 0)); sf <- run(step(glm.nb(Days ~ 1, data = d, control = tight), scope = ~ Sex + Age + Eth + Lrn, direction = "forward", trace = 0))
sb <- run(step(mf, trace = 0, k = log(nrow(d))))
stp <- function(r) list(terms = attr(terms(r$value), "term.labels"), theta = r$value$theta, anova = tab(r$value$anova), warnings = r$warnings,
                        coefficients = unname(coef(r$value)))
e1 <- emmeans(m1, ~ Age); e2 <- emmeans(m2, ~ Sex | Age, type = "response")
out$generics <- list(
  full = c(nb_out(mf), list(formula = "Days ~ Sex + Age + Eth + Lrn")),
  drop1 = tab(drop1(m1, test = "Chisq")), drop1_none = tab(drop1(m1)), drop1_full = tab(drop1(mf, test = "Chisq")),
  add1 = tab(add1(m0, ~ Sex + Age + Eth + Lrn, test = "Chisq")),
  step = stp(st), step_forward = stp(sf), step_bic = stp(sb),
  Anova2 = tab(car::Anova(m2, type = 2)), Anova3 = tab(car::Anova(m2, type = 3)), Anova2_wald = tab(car::Anova(m2, type = 2, test.statistic = "Wald")),
  Anova2_F = tab(car::Anova(m2, type = 2, test.statistic = "F")),
  emmeans = tab(as.data.frame(e1)), emmeans_response = tab(as.data.frame(emmeans(m1, ~ Age, type = "response"))),
  emmeans_pairs = tab(as.data.frame(pairs(e1))), emmeans_by = tab(as.data.frame(e2)),
  emmeans_fixed = tab(as.data.frame(emmeans(glm(Days ~ Sex + Age, family = negative.binomial(2), data = d, control = tight), ~ Age))),
  vcovHC0 = mat(vcovHC(m1, type = "HC0")), vcovHC3 = mat(vcovHC(m1, type = "HC3")), sandwich = mat(sandwich(m1)),
  coeftest = mat(coeftest(m1)[, ]), coeftest_HC = mat(coeftest(m1, vcov. = vcovHC(m1, type = "HC1"))[, ]))

writeLines(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "null", dataframe = "columns", pretty = FALSE),
           file.path("/out", "glmnb142.json"))
