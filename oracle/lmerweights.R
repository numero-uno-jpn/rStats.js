# oracle-platform: amd64
# lmer's weights and offset (1.48.0 B3; experiments/w148/b3/01-lmer-weights.R, 02-lmer-weights-downstream.R): lme4's
# fit and lmerTest's tests of weighted fits and fits with an offset, from public calls only. Fixture lmerWeights.
# Each case: formula, REML, weights (a column name or null), offset (a column name or null), the data's name, and
#   theta, fixef, stdError, sigma, logLik, REMLcrit, devML (deviance(fit, REML = FALSE)), fitted, residuals, ranef
#   (unlist(ranef(fit))), satDf (lmerTest's summary df), anovaF and anovaDenDF (Type III, Satterthwaite), krStdError and
#   krDf (summary with ddf "Kenward-Roger", REML fits only), predictNew (predict on newdata with allow.new.levels),
#   predictSe (se.fit at the fit's rows), emmean (emmeans over A where the model has A), waldLower and waldUpper
#   (confint Wald of the fixed effects), and for the first case simU (simulate with use.u = TRUE, seed 2).
suppressPackageStartupMessages({ library(lme4); library(lmerTest); library(emmeans); library(jsonlite); library(pbkrtest) })
d1 <- data.frame(
  y = c(9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2, 9.1, 9.9, 10.8, 12.2),
  x = c(1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 4, 4, 4, 4),
  A = c("p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "q", "p"),
  w = c(1, 2, 0.5, 1, 3, 1, 2, 1, 1, 0.25, 1, 4, 2, 1, 1, 0.5),
  o = c(0.1, -0.2, 0, 0.3, 0.1, 0, -0.1, 0.2, 0.05, 0, 0, 0.4, 0.2, -0.3, 0, 0.1),
  g = c(rep(c("a", "b", "c", "d"), each = 3), "a", "b", "c", "d")
)
set.seed(148003)
d2 <- data.frame(g = rep(sprintf("s%02d", 1:8), each = 5), t = rep(0:4, 8))
d2$w <- round(runif(40, 0.3, 3), 2)
d2$o <- round(rnorm(40, sd = 0.3), 2)
u0 <- rep(rnorm(8, sd = 1), each = 5); u1 <- rep(rnorm(8, sd = 0.4), each = 5)
d2$y <- round(5 + u0 + (0.8 + u1) * d2$t + d2$o + rnorm(40, sd = 0.6) / sqrt(d2$w), 3)
data <- list(d1 = d1, d2 = d2)
nd <- list(d1 = data.frame(x = c(1.5, 2.5), A = c("p", "q"), g = c("a", "e"), o = c(1, 2), w = c(1, 1)),
           d2 = data.frame(t = c(1.5, 3), g = c("s02", "new"), o = c(1, 2), w = c(1, 1)))
cases <- list(
  list(formula = "y ~ x * A + (1 | g)", data = "d1", REML = TRUE, weights = "w", offset = NULL),
  list(formula = "y ~ x * A + (1 | g)", data = "d1", REML = FALSE, weights = "w", offset = NULL),
  list(formula = "y ~ x * A + (1 | g)", data = "d1", REML = TRUE, weights = NULL, offset = "o"),
  list(formula = "y ~ x * A + (1 | g)", data = "d1", REML = FALSE, weights = "w", offset = "o"),
  list(formula = "y ~ x * A + offset(o) + (1 | g)", data = "d1", REML = TRUE, weights = NULL, offset = NULL),
  list(formula = "y ~ t + (t | g)", data = "d2", REML = TRUE, weights = "w", offset = NULL),
  list(formula = "y ~ t + (t | g)", data = "d2", REML = FALSE, weights = "w", offset = "o"),
  list(formula = "y ~ t + (t | g)", data = "d2", REML = TRUE, weights = NULL, offset = "o")
)
out <- lapply(cases, function(cs) {
  dd <- data[[cs$data]]
  args <- list(formula = as.formula(cs$formula), data = dd, REML = cs$REML)
  if (!is.null(cs$weights)) args$weights <- dd[[cs$weights]]
  if (!is.null(cs$offset)) args$offset <- dd[[cs$offset]]
  f <- do.call(lmerTest::lmer, args)
  cf <- coef(summary(f))
  r <- c(cs, list(
    theta = unname(getME(f, "theta")), fixef = unname(fixef(f)), stdError = unname(cf[, "Std. Error"]), sigma = sigma(f),
    logLik = as.numeric(logLik(f)), REMLcrit = REMLcrit(f), devML = deviance(f, REML = FALSE),
    fitted = unname(fitted(f)), residuals = unname(residuals(f)), ranef = unname(unlist(ranef(f))),
    satDf = unname(cf[, "df"]), anovaF = unname(anova(f)[, "F value"]), anovaDenDF = unname(anova(f)[, "DenDF"]),
    predictNew = unname(predict(f, newdata = nd[[cs$data]], allow.new.levels = TRUE)),
    predictSe = unname(predict(f, se.fit = TRUE)$se.fit),
    waldLower = unname(confint(f, method = "Wald")[-seq_len(length(getME(f, "theta")) + 1), 1]),
    waldUpper = unname(confint(f, method = "Wald")[-seq_len(length(getME(f, "theta")) + 1), 2])
  ))
  if (cs$REML) {
    ck <- coef(summary(f, ddf = "Kenward-Roger"))
    r$krStdError <- unname(ck[, "Std. Error"]); r$krDf <- unname(ck[, "df"])
  }
  if ("A" %in% all.vars(as.formula(cs$formula))) r$emmean <- summary(emmeans(f, ~ A))$emmean
  r
})
# lmerTest's ddf "Kenward-Roger" for a joint test of two rows (experiments/w148/b3/03-lmertest-kr-f.R): anova's F is
# pbkrtest's scaled F (F.scaling times the Wald F of vcovAdj), its Mean Sq F sigma^2
set.seed(3)
d3 <- data.frame(g = rep(letters[1:6], each = 4), B = rep(c("u", "v", "w", "u"), 6), x = round(rnorm(24), 2))
d3$y <- round(2 + 0.5 * d3$x + c(u = 0, v = 0.4, w = -0.3)[d3$B] + rep(rnorm(6, sd = 0.7), each = 4) + rnorm(24, sd = 0.5), 2)
data$d3 <- d3
f3 <- lmerTest::lmer(y ~ x + B + (1 | g), d3)
a3 <- anova(f3, ddf = "Kenward-Roger"); a1 <- anova(f3, ddf = "Kenward-Roger", type = 1)
ck3 <- coef(summary(f3, ddf = "Kenward-Roger"))
L3 <- matrix(0, 2, 4); L3[1, 3] <- 1; L3[2, 4] <- 1
ct3 <- contest(f3, L3, ddf = "Kenward-Roger", rhs = c(0.2, -0.1))
kr3 <- list(formula = "y ~ x + B + (1 | g)", anovaF = unname(a3[, "F value"]), anovaDenDF = unname(a3[, "DenDF"]),
  anovaMeanSq = unname(a3[, "Mean Sq"]), anovaIF = unname(a1[, "F value"]), anovaIDenDF = unname(a1[, "DenDF"]),
  krStdError = unname(ck3[, "Std. Error"]), krDf = unname(ck3[, "df"]), krP = unname(ck3[, "Pr(>|t|)"]),
  contestF = ct3[["F value"]], contestDenDF = ct3[["DenDF"]],
  fScaling = pbkrtest::KRmodcomp(f3, lmerTest::lmer(y ~ x + (1 | g), d3))$stats$F.scaling)
set.seed(2); out[[1]]$simU <- unname(simulate(lme4::lmer(y ~ x * A + (1 | g), d1, weights = w), nsim = 1, use.u = TRUE)[[1]])
write_json(list(data = data, newdata = nd, cases = out, kr = kr3), "/out/lmerWeights.json", digits = NA, auto_unbox = TRUE, null = "null", dataframe = "columns")
