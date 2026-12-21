# B3 item 1: lmer's weights and offset, from the outputs of public calls only
suppressPackageStartupMessages({ library(lme4); library(lmerTest) })
cat("lme4", as.character(packageVersion("lme4")), "lmerTest", as.character(packageVersion("lmerTest")), "\n")
d <- data.frame(
  y = c(9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2),
  x = c(1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3),
  w = c(1, 2, 0.5, 1, 3, 1, 2, 1, 1, 0.25, 1, 4),
  o = c(0.1, -0.2, 0, 0.3, 0.1, 0, -0.1, 0.2, 0.05, 0, 0, 0.4),
  g = rep(c("a", "b", "c", "d"), each = 3)
)
p <- function(label, v) cat(label, paste(sprintf("%.15g", v), collapse = " "), "\n")
show <- function(fit, label) {
  cat("==", label, "\n")
  p("theta", getME(fit, "theta")); p("fixef", fixef(fit)); p("sigma", sigma(fit))
  p("logLik", logLik(fit)); p("df", attr(logLik(fit), "df")); p("deviance", deviance(fit))
  p("REMLcrit", REMLcrit(fit)); p("devML", deviance(fit, REML = FALSE))
  p("AIC", AIC(fit)); p("BIC", BIC(fit))
  p("se", sqrt(diag(as.matrix(vcov(fit)))))
  p("fitted", fitted(fit)); p("resid", residuals(fit))
  p("resid.pearson", residuals(fit, type = "pearson"))
  p("resid.working", residuals(fit, type = "working"))
  p("ranef", unlist(ranef(fit)))
  p("weights", weights(fit))
  p("predict", predict(fit)); p("predict0", predict(fit, re.form = NA))
  p("vc", as.data.frame(VarCorr(fit))$sdcor)
}
for (reml in c(TRUE, FALSE)) {
  f0 <- lme4::lmer(y ~ x + (1 | g), d, REML = reml)
  show(f0, paste("unweighted REML", reml))
  fw <- lme4::lmer(y ~ x + (1 | g), d, weights = w, REML = reml)
  show(fw, paste("weights REML", reml))
  # the criterion by hand on the transformed data: y* = sqrt(w) y, X* = sqrt(w) X, Z* = sqrt(w) Z
  fo <- lme4::lmer(y ~ x + (1 | g), d, offset = o, REML = reml)
  show(fo, paste("offset REML", reml))
  fwo <- lme4::lmer(y ~ x + (1 | g), d, weights = w, offset = o, REML = reml)
  show(fwo, paste("weights+offset REML", reml))
  ff <- lme4::lmer(y ~ x + offset(o) + (1 | g), d, REML = reml)
  show(ff, paste("formula offset REML", reml))
}
# weights scaled by 2: what changes
fw2 <- lme4::lmer(y ~ x + (1 | g), d, weights = 2 * w)
show(fw2, "weights*2 REML")
# lmerTest
lw <- lmerTest::lmer(y ~ x + (1 | g), d, weights = w)
print(coef(summary(lw)), digits = 15)
print(anova(lw), digits = 15)
print(coef(summary(lw, ddf = "Kenward-Roger")), digits = 15)
lo <- lmerTest::lmer(y ~ x + (1 | g), d, offset = o)
print(coef(summary(lo)), digits = 15)
print(coef(summary(lo, ddf = "Kenward-Roger")), digits = 15)
# predict with newdata and offset
nd <- data.frame(x = c(1.5, 2.5), g = c("a", "e"), o = c(1, 2), w = c(1, 1))
print(tryCatch(predict(fwo, newdata = nd, allow.new.levels = TRUE), error = function(e) conditionMessage(e)))
print(tryCatch(predict(ff, newdata = nd, allow.new.levels = TRUE), error = function(e) conditionMessage(e)))
print(tryCatch(predict(fo, newdata = nd, allow.new.levels = TRUE), error = function(e) conditionMessage(e)))
# zero and negative weights
d0 <- d; d0$w[2] <- 0
print(tryCatch({ f <- lme4::lmer(y ~ x + (1 | g), d0, weights = w); show(f, "zero weight"); "ok" }, error = function(e) conditionMessage(e), warning = function(w) paste("W:", conditionMessage(w))))
d1 <- d; d1$w[2] <- -1
print(tryCatch(lme4::lmer(y ~ x + (1 | g), d1, weights = w), error = function(e) conditionMessage(e)))
d2 <- d; d2$w[2] <- NA
print(tryCatch({ f <- lme4::lmer(y ~ x + (1 | g), d2, weights = w); c(nobs(f), fixef(f)) }, error = function(e) conditionMessage(e)))
d3 <- d; d3$o[2] <- NA
print(tryCatch({ f <- lme4::lmer(y ~ x + (1 | g), d3, offset = o); c(nobs(f), fixef(f)) }, error = function(e) conditionMessage(e)))
