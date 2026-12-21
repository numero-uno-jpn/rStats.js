# B3 item 1: what follows from lmer's weights and offset (lmerTest, Kenward-Roger, emmeans, predict, simulate,
# confint, anova), from the outputs of public calls only
suppressPackageStartupMessages({ library(lme4); library(lmerTest); library(emmeans); library(pbkrtest) })
d <- data.frame(
  y = c(9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2, 9.1, 9.9, 10.8, 12.2),
  x = c(1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 4, 4, 4, 4),
  A = c("p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "q", "p"),
  w = c(1, 2, 0.5, 1, 3, 1, 2, 1, 1, 0.25, 1, 4, 2, 1, 1, 0.5),
  o = c(0.1, -0.2, 0, 0.3, 0.1, 0, -0.1, 0.2, 0.05, 0, 0, 0.4, 0.2, -0.3, 0, 0.1),
  g = c(rep(c("a", "b", "c", "d"), each = 3), "a", "b", "c", "d")
)
p <- function(label, v) cat(label, paste(sprintf("%.15g", v), collapse = " "), "\n")
fw <- lmerTest::lmer(y ~ x * A + (1 | g), d, weights = w)
fo <- lmerTest::lmer(y ~ x * A + (1 | g), d, offset = o)
fwo <- lmerTest::lmer(y ~ x * A + (1 | g), d, weights = w, offset = o)
fits <- list(fw = fw, fo = fo, fwo = fwo)
for (nm in names(fits)) {
  f <- fits[[nm]]
  cat("==", nm, "\n")
  p("theta", getME(f, "theta")); p("fixef", fixef(f)); p("sigma", sigma(f))
  cs <- coef(summary(f)); p("sat.df", cs[, "df"]); p("sat.p", cs[, "Pr(>|t|)"])
  ck <- coef(summary(f, ddf = "Kenward-Roger")); p("kr.se", ck[, "Std. Error"]); p("kr.df", ck[, "df"]); p("kr.p", ck[, "Pr(>|t|)"])
  for (ty in c("I", "II", "III")) {
    a <- anova(f, type = ty); p(paste("anova", ty, "F"), a[, "F value"]); p(paste("anova", ty, "DenDF"), a[, "DenDF"])
    a <- anova(f, type = ty, ddf = "Kenward-Roger"); p(paste("anovaKR", ty, "F"), a[, "F value"]); p(paste("anovaKR", ty, "DenDF"), a[, "DenDF"])
  }
  e <- summary(emmeans(f, ~ A)); p("emm.A", e$emmean); p("emm.A.se", e$SE); p("emm.A.df", e$df)
  e <- summary(emmeans(f, ~ A, lmer.df = "satterthwaite")); p("emm.A.sat", e$emmean); p("emm.A.sat.df", e$df)
  e <- summary(emmeans(f, ~ x | A, at = list(x = c(1, 3)))); p("emm.xA", e$emmean)
  nd <- data.frame(x = c(1.5, 2.5), A = c("p", "q"), g = c("a", "e"), o = c(1, 2), w = c(1, 1))
  pr <- predict(f, newdata = nd, allow.new.levels = TRUE); p("pred.new", pr)
  pr <- predict(f, se.fit = TRUE); p("pred.se", pr$se.fit[1:4])
  p("confint.Wald", confint(f, method = "Wald")[3:6, ])
  p("confint.profile", suppressWarnings(confint(f, method = "profile", oldNames = FALSE)))
}
# lmerTest's ranova and lme4's anova comparison of weighted fits
fw0 <- lmerTest::lmer(y ~ x + A + (1 | g), d, weights = w)
print(anova(fw0, fw), digits = 12)
print(ranova(fw), digits = 12)
# emmeans of an offset fit: the offset argument versus offset() in the formula
ff <- lmerTest::lmer(y ~ x * A + offset(o) + (1 | g), d)
p("emm.ff", summary(emmeans(ff, ~ A))$emmean)
p("emm.fo", summary(emmeans(fo, ~ A))$emmean)
p("emm.fo.offset0", summary(emmeans(fo, ~ A, offset = 0))$emmean)
p("mean.o", mean(d$o))
# simulate: the residual noise of a weighted fit (its sd per row over many simulations)
set.seed(1); s <- simulate(fw, nsim = 4000)
m <- as.matrix(s); mu <- fitted(fw)
p("sim.mean", rowMeans(m)[1:6]); p("sim.sd", apply(m, 1, sd)[1:6])
# the sd expected from sigma/sqrt(w) and the random intercept: sqrt(sigma^2 / w + sigma^2 theta^2)
p("sim.sd.expected", sqrt(sigma(fw)^2 / d$w + (sigma(fw) * getME(fw, "theta"))^2)[1:6])
set.seed(2); s1 <- simulate(fw, nsim = 1, use.u = TRUE); p("sim.useu", s1[[1]][1:6])
set.seed(2); p("rnorm16", rnorm(16))
p("fitted.fw", fitted(fw)[1:6]); p("w", d$w[1:6])
