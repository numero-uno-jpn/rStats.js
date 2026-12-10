# issue: 595
# oracle-platform: amd64
# The R results of the analysis guide's thirteenth chapter, "Counts: overdispersion and negative binomial regression"
# (docs/guide/13-counts-negative-binomial.md and docs/ja/guide/13-counts-negative-binomial.md, 1.42.0), for
# test/fixtures/guide13.json: the data (MASS's quine) and every number the chapter shows, which test/guide13.test.ts
# compares with rStats.js.
library(jsonlite)
suppressPackageStartupMessages({ library(MASS); library(emmeans) })
out <- list(R = R.version.string, arch = R.version$arch, MASS = as.character(packageVersion("MASS")),
  emmeans = as.character(packageVersion("emmeans")))
q <- quine
for (v in c("Eth", "Sex", "Age", "Lrn")) q[[v]] <- as.character(q[[v]])
out$quine <- q
tight <- glm.control(epsilon = 1e-14, maxit = 500)
df_ <- function(s) as.data.frame(s)
f <- Days ~ Eth + Sex + Age + Lrn
# 1. the Poisson model and its overdispersion
p <- glm(f, poisson, quine, control = tight)
out$names <- names(coef(p))
out$pCoef <- unname(coef(p))
out$pDeviance <- deviance(p); out$pDfResidual <- df.residual(p)
out$pPearson <- sum(residuals(p, "pearson")^2)
out$pAic <- AIC(p)
# 2. quasi-Poisson
qp <- glm(f, quasipoisson, quine, control = tight)
out$qpDispersion <- summary(qp)$dispersion
out$qpSummary <- unname(coef(summary(qp)))
# 3. the negative binomial model
nb <- glm.nb(f, quine, control = tight)
out$nbCoef <- unname(coef(nb)); out$nbTheta <- nb$theta; out$nbSeTheta <- nb$SE.theta; out$nbTwoLogLik <- nb$twologlik
out$nbAic <- AIC(nb); out$nbDeviance <- deviance(nb); out$nbDfResidual <- df.residual(nb)
out$nbSummary <- unname(coef(summary(nb)))
out$rateRatios <- unname(exp(coef(nb)))
out$confint <- unname(exp(confint(nb)))
# 4. tests of the terms
nb0 <- glm.nb(Days ~ Eth + Sex + Age, quine, control = tight)
a <- anova(nb0, nb)
out$anova <- list(theta = a$theta, dfResidual = a[["Resid. df"]], twoLogLik = a[["   2 x log-lik."]], df = a[["   df"]], lr = a[["LR stat."]], p = a[["Pr(Chi)"]])
d1 <- drop1(nb, test = "Chisq")
out$drop1 <- list(terms = rownames(d1), df = unname(d1$Df), deviance = unname(d1$Deviance), aic = unname(d1$AIC), lrt = unname(d1$LRT), p = unname(d1[["Pr(>Chi)"]]))
# 5. rates and their ratios
emm <- emmeans(nb, ~ Eth)
out$emmRates <- df_(summary(emm, type = "response"))
out$emmRatio <- df_(summary(pairs(emm), type = "response"))
# 6. theta at the Poisson fit's means
mu <- fitted(p)
out$thetaMl <- as.numeric(theta.ml(quine$Days, mu, limit = 100, eps = 1e-12))
out$thetaMlSe <- attr(theta.ml(quine$Days, mu, limit = 100, eps = 1e-12), "SE")
out$thetaMd <- as.numeric(theta.md(quine$Days, mu, df.residual(p), limit = 100, eps = 1e-12))
out$thetaMm <- as.numeric(theta.mm(quine$Days, mu, df.residual(p), limit = 100, eps = 1e-12))
writeLines(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/guide13.json")
