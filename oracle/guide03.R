# issue: 575
# oracle-platform: amd64
# The R results of the analysis guide's third chapter, "Ordinal responses" (docs/guide/03-ordinal-responses.md and
# docs/ja/guide/03-ordinal-responses.md, 1.25.0), for test/fixtures/guide03.json: the data (ordinal's wine) and every
# number the chapter shows, which test/guide03.test.ts compares with rStats.js.
library(jsonlite)
suppressPackageStartupMessages({ library(ordinal); library(emmeans) })
out <- list(R = R.version.string, arch = R.version$arch, ordinal = as.character(packageVersion("ordinal")),
  emmeans = as.character(packageVersion("emmeans")))
w <- wine
for (v in c("rating", "temp", "contact", "bottle", "judge")) w[[v]] <- as.character(w[[v]])
out$wine <- w[, c("rating", "temp", "contact", "judge")]
tight <- clm.control(gradTol = 1e-13, relTol = 1e-13, maxIter = 1000L)
df_ <- function(s) as.data.frame(s)
# 1. the proportional odds model
fit <- clm(rating ~ temp + contact, data = wine, control = tight)
out$coef <- unname(coef(fit)); out$names <- names(coef(fit))
out$summary <- unname(coef(summary(fit)))
out$logLik <- as.numeric(logLik(fit)); out$aic <- AIC(fit)
out$oddsRatios <- unname(exp(fit$beta))
out$confint <- unname(confint(fit))
# 2. the proportional odds assumption
nt <- nominal_test(clm(rating ~ temp + contact, data = wine)); out$nominalTest <- lapply(nt, unname)
st <- scale_test(clm(rating ~ temp + contact, data = wine)); out$scaleTest <- lapply(st, unname)
fn <- clm(rating ~ temp, nominal = ~ contact, data = wine, control = tight)
out$nomTheta <- unname(as.matrix(fn$Theta[, -1]))
a <- anova(fit, fn); out$anovaNom <- lapply(a, unname)
# 3. the probabilities of the categories
nd <- data.frame(temp = c("cold", "warm"), contact = c("no", "no"))
out$prob <- unname(predict(fit, newdata = nd, type = "prob")$fit)
out$emmProb <- df_(emmeans(fit, ~ rating | temp, mode = "prob"))
out$emmMean <- df_(emmeans(fit, ~ temp, mode = "mean.class"))
out$pairsLatent <- df_(pairs(emmeans(fit, ~ temp)))
out$exc <- df_(emmeans(fit, ~ temp, mode = "exc.prob", at = list(cut = "3|4")))
# 4. judges as random effects
mm <- clmm(rating ~ temp + contact + (1 | judge), data = wine)
out$mmCoef <- unname(coef(mm)); out$mmSd <- unname(attr(VarCorr(mm)$judge, "stddev")); out$mmLogLik <- as.numeric(logLik(mm))
out$mmSummary <- unname(coef(summary(mm)))
a2 <- anova(clm(rating ~ temp + contact, data = wine), mm); out$anovaMixed <- lapply(a2, unname)
out$mmRanef <- unname(as.matrix(ranef(mm)$judge))
out$mmEmm <- df_(emmeans(mm, ~ temp, mode = "mean.class"))
writeLines(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/guide03.json")
