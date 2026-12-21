# 1.35.1 P3 (tests group B, model selection): how R's drop1/add1/step/extractAIC use scale for glm fits, a negative
# scale, a fractional steps and test "F" for binomial/poisson (experiments/check1351-bsel-log.md). Black-box probes.
# Run: Rscript --vanilla - < experiments/check1351-bsel-probe1.R
suppressPackageStartupMessages({ library(jsonlite); library(MASS) })
rec <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") })
  if (is.data.frame(v)) v <- c(list(rows = rownames(v)), as.list(v))
  list(value = v, warnings = I(w))
}
d <- data.frame(
  y = c(0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 0, 1, 1),
  cnt = c(2, 5, 1, 7, 4, 3, 6, 9, 2, 5, 8, 6, 1, 3, 7, 10),
  x1 = c(0.3, 1.2, -0.5, 2.1, 0.8, -0.2, 1.5, 2.4, -1.1, 0.9, 1.7, 1.1, -0.7, 0.1, 1.9, 2.6),
  x2 = c(1.4, -0.3, 0.6, 0.2, -1.2, 0.9, 0.4, -0.8, 1.1, -0.1, 0.7, -0.6, 0.3, 1.6, -0.9, 0.5),
  x3 = c(-0.4, 0.8, 1.3, -1.0, 0.2, 0.5, -0.7, 1.1, 0.0, -0.3, 0.9, 1.4, -1.2, 0.6, 0.4, -0.2))
out <- list()
fb <- glm(y ~ x1 + x2, binomial, d)
fp <- glm(cnt ~ x1 + x2, poisson, d)
fl <- lm(cnt ~ x1 + x2, d)
out$dev_b <- c(deviance(fb), deviance(glm(y ~ x2, binomial, d)), deviance(glm(y ~ x1, binomial, d)), fb$aic)
out$dev_p <- c(deviance(fp), deviance(glm(cnt ~ x2, poisson, d)), deviance(glm(cnt ~ x1, poisson, d)), fp$aic)
for (s in c(0, 2, 0.5, -1)) for (tst in c("none", "Chisq", "F")) {
  out[[sprintf("drop_b_%g_%s", s, tst)]] <- rec(drop1(fb, scale = s, test = tst))
  out[[sprintf("drop_p_%g_%s", s, tst)]] <- rec(drop1(fp, scale = s, test = tst))
  out[[sprintf("add_p_%g_%s", s, tst)]] <- rec(add1(glm(cnt ~ x1, poisson, d), ~ x1 + x2 + x3, scale = s, test = tst))
}
for (s in c(-1, 2)) out[[sprintf("drop_l_%g", s)]] <- rec(drop1(fl, scale = s, test = "F"))
for (s in c(0, 2, -1)) {
  out[[sprintf("eaic_b_%g", s)]] <- rec(extractAIC(fb, scale = s))
  out[[sprintf("eaic_l_%g", s)]] <- rec(extractAIC(fl, scale = s))
}
fp3 <- glm(cnt ~ x1 + x2 + x3, poisson, d)
for (st in c(0, 0.5, 1, 1.5, 2.5)) {
  out[[sprintf("step_%g", st)]] <- rec(step(fp3, steps = st, trace = 0)$anova)
  out[[sprintf("stepAIC_%g", st)]] <- rec(stepAIC(fp3, steps = st, trace = 0)$anova)
}
for (s in c(2, 0.5, -1)) {
  out[[sprintf("step_s%g", s)]] <- rec(step(fp3, scale = s, trace = 0)$anova)
  out[[sprintf("stepAIC_s%g", s)]] <- rec(stepAIC(fp3, scale = s, trace = 0)$anova)
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
