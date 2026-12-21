# 1.34.0 X3 (experiments/check134-X3-log.md): lm and glm and their follow-up functions on degenerate data (a constant
# response or predictor, a perfect fit, as many observations as coefficients, one observation, a leverage of 1, all
# weight on two rows; glm: perfect and quasi separation, all successes, all-zero counts, a group of zero counts, a
# Gaussian perfect fit, a constant Gamma response, one observation). Each call records R's value, its warnings, or its
# error. One JSON document on stdout.
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
x <- c(1, 2, 3, 4, 5, 6)
y <- c(1.2, 1.9, 3.2, 3.8, 5.1, 6.3)
g <- factor(c("a", "a", "b", "b", "b", "c"))
lmdata <- list(
  const_y = list(y = rep(2.5, 6), x = x),
  const_y0 = list(y = rep(0, 6), x = x),
  const_x = list(y = y, x = rep(1, 6)),
  perfect = list(y = 1 + 2 * x, x = x),
  perfect3 = list(y = c(1, 2, 3), x = c(1, 2, 3)),
  n_eq_p = list(y = y[1:2], x = x[1:2]),
  n3 = list(y = y[1:3], x = x[1:3]),
  two_x = list(y = y, x = c(0, 0, 0, 1, 1, 1)))
lmsum <- function(f) {
  s <- summary(f)
  cf <- s$coefficients
  r <- list(coef = unname(coef(f)), est = unname(cf[, 1]), se = unname(cf[, 2]), t = unname(cf[, 3]), p = unname(cf[, 4]),
    sigma = s$sigma, r2 = s$r.squared, adjr2 = s$adj.r.squared, df = f$df.residual, rank = f$rank)
  if (!is.null(s$fstatistic)) { r$f <- unname(s$fstatistic); r$fp <- unname(pf(s$fstatistic[1], s$fstatistic[2], s$fstatistic[3], lower.tail = FALSE)) }
  r
}
infl <- function(f) list(hat = unname(hatvalues(f)), rstandard = unname(rstandard(f)), rstudent = unname(rstudent(f)),
  cooks = unname(cooks.distance(f)), dffits = unname(dffits(f)), covratio = unname(covratio(f)),
  dfbeta = as.vector(unname(dfbeta(f))), dfbetas = as.vector(unname(dfbetas(f))))
out <- list(version = R.version.string, x = num(x), y = num(y))
lmo <- list()
for (nm in names(lmdata)) {
  d <- as.data.frame(lmdata[[nm]])
  lmo[[nm]] <- list(
    summary = run(lmsum(lm(y ~ x, data = d))),
    confint = run({ ci <- confint(lm(y ~ x, data = d)); list(lower = unname(ci[, 1]), upper = unname(ci[, 2])) }),
    predict = run({ p <- predict(lm(y ~ x, data = d), data.frame(x = 7), interval = "prediction", se.fit = TRUE)
      list(fit = unname(p$fit[, 1]), lwr = unname(p$fit[, 2]), upr = unname(p$fit[, 3]), se = unname(p$se.fit)) }),
    anova = run({ a <- anova(lm(y ~ x, data = d)); list(df = a$Df, ss = a[["Sum Sq"]], f = a[["F value"]], p = a[["Pr(>F)"]]) }),
    influence = run(infl(lm(y ~ x, data = d))))
}
# intercept only: one and two observations
lmo$one <- list(summary = run(lmsum(lm(y ~ 1, data = data.frame(y = 1.2)))),
  confint = run({ ci <- confint(lm(y ~ 1, data = data.frame(y = 1.2))); list(lower = unname(ci[, 1]), upper = unname(ci[, 2])) }),
  influence = run(infl(lm(y ~ 1, data = data.frame(y = 1.2)))))
lmo$two_intercept <- list(summary = run(lmsum(lm(y ~ 1, data = data.frame(y = c(1.2, 1.9))))))
# a leverage of 1: a factor level with one observation
lmo$lev1 <- list(summary = run(lmsum(lm(y ~ g))), influence = run(infl(lm(y ~ g))),
  anova = run({ a <- anova(lm(y ~ g)); list(df = a$Df, ss = a[["Sum Sq"]], f = a[["F value"]], p = a[["Pr(>F)"]]) }))
# weight on two rows only
lmo$w2 <- list(summary = run(lmsum(lm(y ~ x, weights = c(1, 1, 0, 0, 0, 0)))),
  influence = run(infl(lm(y ~ x, weights = c(1, 1, 0, 0, 0, 0)))))
# a factor with one level, and a level without observations
lmo$factor1 <- list(summary = run(lmsum(lm(y ~ f, data = data.frame(y = y, f = factor(rep("a", 6)))))))
lmo$empty_level <- list(summary = run(lmsum(lm(y ~ f, data = data.frame(y = y, f = factor(c("a", "a", "a", "c", "c", "c"), levels = c("a", "b", "c")))))))
out$lm <- lmo

# glm
glmsum <- function(f) {
  s <- summary(f)
  cf <- s$coefficients
  list(coef = unname(coef(f)), se = unname(cf[, 2]), stat = unname(cf[, 3]), p = unname(cf[, 4]), dispersion = s$dispersion,
    deviance = f$deviance, null = f$null.deviance, aic = f$aic, df = f$df.residual, iter = f$iter, converged = f$converged,
    boundary = f$boundary, fitted = unname(fitted(f)))
}
ginfl <- function(f) list(hat = unname(hatvalues(f)), rstandard = unname(rstandard(f)), rstudent = unname(rstudent(f)),
  cooks = unname(cooks.distance(f)), dffits = unname(dffits(f)), covratio = unname(covratio(f)),
  dfbeta = as.vector(unname(dfbeta(f))), dfbetas = as.vector(unname(dfbetas(f))),
  deviance = unname(residuals(f, "deviance")), pearson = unname(residuals(f, "pearson")), working = unname(residuals(f, "working")),
  response = unname(residuals(f, "response")))
gpred <- function(f) { p <- predict(f, data.frame(x = 7), se.fit = TRUE); pr <- predict(f, data.frame(x = 7), type = "response", se.fit = TRUE)
  list(fit = unname(p$fit), se = unname(p$se.fit), fitr = unname(pr$fit), ser = unname(pr$se.fit)) }
gconf <- function(f) { ci <- confint(f); list(lower = unname(ci[, 1]), upper = unname(ci[, 2])) }
gdata <- list(
  sep = list(y = c(0, 0, 0, 1, 1, 1), x = x, family = "binomial"),
  quasi = list(y = c(0, 0, 0, 1, 1, 1), x = c(1, 2, 3, 3, 4, 5), family = "binomial"),
  all1 = list(y = rep(1, 6), x = x, family = "binomial"),
  pois0 = list(y = rep(0, 6), x = x, family = "poisson"),
  pois1 = list(y = c(0, 0, 0, 0, 0, 3), x = x, family = "poisson"),
  gauss_perfect = list(y = 1 + 2 * x, x = x, family = "gaussian"),
  gamma_const = list(y = rep(2, 6), x = x, family = "Gamma"),
  const_x = list(y = c(0, 1, 0, 1, 1, 0), x = rep(2, 6), family = "binomial"),
  n_eq_p = list(y = c(0, 1), x = c(1, 2), family = "binomial"),
  pois_n_eq_p = list(y = c(2, 5), x = c(1, 2), family = "poisson"))
fam <- function(nm) switch(nm, binomial = binomial(), poisson = poisson(), gaussian = gaussian(), Gamma = Gamma())
go <- list()
for (nm in names(gdata)) {
  d <- data.frame(y = gdata[[nm]]$y, x = gdata[[nm]]$x)
  fm <- fam(gdata[[nm]]$family)
  go[[nm]] <- list(
    fit = run(glmsum(glm(y ~ x, family = fm, data = d))),
    influence = run(suppressWarnings(ginfl(glm(y ~ x, family = fm, data = d)))),
    predict = run({ f <- suppressWarnings(glm(y ~ x, family = fm, data = d)); gpred(f) }),
    confint = run({ f <- suppressWarnings(glm(y ~ x, family = fm, data = d)); gconf(f) }),
    anova = run({ f <- suppressWarnings(glm(y ~ x, family = fm, data = d)); a <- anova(f, test = "Chisq")
      list(df = a$Df, dev = a$Deviance, rdf = a[["Resid. Df"]], rdev = a[["Resid. Dev"]], p = a[["Pr(>Chi)"]]) }))
}
# a group of zero counts (poisson), one observation (binomial, intercept only)
gz <- data.frame(y = c(3, 5, 4, 0, 0, 0), g = factor(c("a", "a", "a", "b", "b", "b")))
go$pois_group0 <- list(fit = run(glmsum(glm(y ~ g, family = poisson(), data = gz))),
  confint = run({ f <- glm(y ~ g, family = poisson(), data = gz); gconf(f) }))
go$one <- list(fit = run(glmsum(glm(y ~ 1, family = binomial(), data = data.frame(y = 1)))))
go$one_pois <- list(fit = run(glmsum(glm(y ~ 1, family = poisson(), data = data.frame(y = 3)))))
out$glm <- go
cat(toJSON(out, auto_unbox = TRUE, null = "null", digits = NA), "\n")
