# issue: none (1.43.0, briefs/na-143.ja.md)
# oracle-platform: amd64
# R's na.action (na.omit, na.exclude, na.fail) on the fitting functions and the formula forms of the tests, and R's
# values with NA in a group label (the x, g forms), for test/fixtures/naaction143.json, which test/naaction143.test.ts
# compares with rStats.js's option naAction (oracle/naaction-behaviour.md). Data of 14 rows with NA in the response
# (row 3) and in a covariate (row 6). Per fitting function: the per-row outputs under na.exclude (length 14, NA at the
# rows left out), the number of rows used, and na.fail's message.
library(jsonlite)
suppressPackageStartupMessages({
  library(MASS); library(survival); library(lme4); library(ordinal); library(nnet); library(betareg)
  library(AER); library(quantreg); library(coxme)
})
out <- list(R = R.version.string, arch = R.version$arch)
d <- data.frame(x = c(0.5, 1.1, 1.9, 2.4, 3.2, 3.8, 4.1, 5.0, 5.6, 6.3, 7.1, 7.7, 2.8, 6.6))
d$y <- c(1.2, 2.0, 3.1, 3.3, 4.9, 5.2, 6.1, 6.4, 8.0, 8.3, 9.9, 10.1, 3.6, 9.0)
d$k <- c(1, 2, 2, 3, 4, 4, 6, 7, 9, 10, 13, 15, 3, 11)
d$k2 <- c(0, 5, 1, 9, 2, 14, 3, 1, 20, 4, 30, 2, 0, 12)
d$g <- rep(c("a", "b"), 7)
d$s <- rep(c("p", "q", "r", "u", "v", "w", "z"), 2)
d$t <- c(5, 8, 3, 9, 12, 4, 7, 10, 6, 11, 2, 13, 8, 5)
d$st <- c(1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1)
d$p <- c(0.1, 0.15, 0.2, 0.3, 0.35, 0.4, 0.5, 0.55, 0.6, 0.7, 0.8, 0.85, 0.25, 0.75)
d$o <- c(1, 2, 1, 1, 2, 3, 2, 2, 3, 3, 2, 3, 1, 3)
d$cat3 <- c("u", "u", "v", "u", "w", "v", "v", "w", "w", "u", "w", "v", "u", "w")
na <- d
for (v in c("y", "k", "k2", "t", "p", "o", "cat3")) na[[v]][3] <- NA
na$x[6] <- NA
naF <- transform(na, o = factor(o, ordered = TRUE), cat3 = factor(cat3))
out$data <- na
err <- function(expr) tryCatch({ expr; "no error" }, error = function(e) conditionMessage(e))
v <- function(x) unname(as.numeric(unlist(x)))
m <- function(x) unname(as.matrix(x))
tight <- glm.control(epsilon = 1e-14, maxit = 100)

f <- lm(y ~ x + g, na, na.action = na.exclude)
o <- lm(y ~ x + g, na)
out$lm <- list(coef = v(coef(f)), res = v(residuals(f)), fit = v(fitted(f)), rstandard = v(rstandard(f)),
  rstudent = v(rstudent(f)), hat = v(hatvalues(f)), cooks = v(cooks.distance(f)), dffits = v(dffits(f)),
  covratio = v(covratio(f)), dfbetas = m(dfbetas(f)), nOmit = length(residuals(o)), fail = err(lm(y ~ x + g, na, na.action = na.fail)))
# lm.influence() under na.exclude (1.43.0 stage 3): hat and coefficients 0, sigma the fit's, wt.res NA at the rows left out
inf <- function(i) list(hat = v(i$hat), coef = m(i$coefficients), sigma = v(i$sigma), wtres = v(i$wt.res))
out$lm$influence <- inf(lm.influence(f))
f <- glm(k ~ x, poisson, na, na.action = na.exclude, control = tight)
out$glm <- list(coef = v(coef(f)), deviance = v(residuals(f, "deviance")), pearson = v(residuals(f, "pearson")),
  working = v(residuals(f, "working")), response = v(residuals(f, "response")), fit = v(fitted(f)), link = v(predict(f)),
  rstandard = v(rstandard(f)), hat = v(hatvalues(f)), cooks = v(cooks.distance(f)),
  fail = err(glm(k ~ x, poisson, na, na.action = na.fail)))
out$glm$influence <- inf(influence(f))
f <- aov(y ~ g + x, na, na.action = na.exclude)
out$aov <- list(res = v(residuals(f)), fit = v(fitted(f)), fail = err(aov(y ~ g + x, na, na.action = na.fail)))
f <- glm.nb(k2 ~ x, na, na.action = na.exclude, control = tight)
out$glmNb <- list(res = v(residuals(f, "deviance")), fit = v(fitted(f)), fail = err(glm.nb(k2 ~ x, na, na.action = na.fail)))
f <- rlm(y ~ x, na, na.action = na.exclude)
out$rlm <- list(res = v(residuals(f)), fit = v(fitted(f)), fail = err(rlm(y ~ x, na, na.action = na.fail)))
f <- nls(y ~ b0 + b1 * x, na, start = list(b0 = 0, b1 = 1), na.action = na.exclude)
out$nls <- list(res = v(residuals(f)), fit = v(fitted(f)), fail = err(nls(y ~ b0 + b1 * x, na, start = list(b0 = 0, b1 = 1), na.action = na.fail)))
f <- loess(y ~ x, na, span = 0.9, na.action = na.exclude)
out$loess <- list(res = v(residuals(f)), fit = v(fitted(f)), fail = err(loess(y ~ x, na, span = 0.9, na.action = na.fail)))
f <- rq(y ~ x, data = na, na.action = na.exclude)
out$rq <- list(res = v(residuals(f)), fit = v(fitted(f)), fail = err(rq(y ~ x, data = na, na.action = na.fail)))
f <- betareg(p ~ x, na, na.action = na.exclude)
out$betareg <- list(res = v(residuals(f, "quantile")), fit = v(fitted(f)), fail = err(betareg(p ~ x, na, na.action = na.fail)))
f <- tobit(y ~ x, data = na, na.action = na.exclude)
out$tobit <- list(lp = v(predict(f, type = "lp")), fail = err(tobit(y ~ x, data = na, na.action = na.fail)))
f <- survreg(Surv(t, st) ~ x, na, na.action = na.exclude)
out$survreg <- list(lp = v(predict(f, type = "lp")), res = v(residuals(f, "response")), fail = err(survreg(Surv(t, st) ~ x, na, na.action = na.fail)))
f <- coxph(Surv(t, st) ~ x, na, na.action = na.exclude)
out$coxph <- list(lp = v(predict(f)), martingale = v(residuals(f)), fail = err(coxph(Surv(t, st) ~ x, na, na.action = na.fail)))
f <- polr(o ~ x, naF, na.action = na.exclude, Hess = TRUE)
out$polr <- list(fit = m(fitted(f)), fail = err(polr(o ~ x, naF, na.action = na.fail)))
f <- clm(o ~ x, data = naF, na.action = na.exclude)
out$clm <- list(fit = v(fitted(f)), fail = err(clm(o ~ x, data = naF, na.action = na.fail)))
f <- multinom(cat3 ~ x, naF, trace = FALSE, na.action = na.exclude)
out$multinom <- list(fit = m(fitted(f)), fail = err(multinom(cat3 ~ x, naF, trace = FALSE, na.action = na.fail)))
dl <- rbind(na, transform(na, y = y + 1, k = k + 1), transform(na, y = y - 0.5, k = k + 2))
f <- lmer(y ~ x + (1 | s), dl, na.action = na.exclude)
out$lmer <- list(res = v(residuals(f)), fit = v(fitted(f)), fail = err(lmer(y ~ x + (1 | s), dl, na.action = na.fail)))
f <- glmer(k ~ x + (1 | s), dl, poisson, na.action = na.exclude)
out$glmer <- list(fit = v(fitted(f)), fail = err(glmer(k ~ x + (1 | s), dl, poisson, na.action = na.fail)))
dlF <- transform(dl, o = factor(o, ordered = TRUE))
f <- clmm(o ~ x + (1 | s), data = dlF, na.action = na.exclude)
out$clmm <- list(fit = v(fitted(f)), fail = err(clmm(o ~ x + (1 | s), data = dlF, na.action = na.fail)))
f <- coxme(Surv(t, st) ~ x + (1 | s), dl, na.action = na.exclude)
out$coxme <- list(lp = v(predict(f)), fail = err(coxme(Surv(t, st) ~ x + (1 | s), dl, na.action = na.fail)))
f <- survfit(Surv(t, st) ~ 1, na, na.action = na.exclude)
out$survfit <- list(n = f$n, surv = v(f$surv), fail = err(survfit(Surv(t, st) ~ 1, na, na.action = na.fail)))
f <- manova(cbind(y, p) ~ g, na, na.action = na.exclude)
out$manova <- list(res = m(residuals(f)), fail = err(manova(cbind(y, p) ~ g, na, na.action = na.fail)))
f <- lda(cat3 ~ x, naF)
out$lda <- list(means = v(f$means), counts = v(f$counts), fail = err(lda(cat3 ~ x, naF, na.action = na.fail)))
out$naiveBayesFail <- err(e1071::naiveBayes(cat3 ~ x, naF, na.action = na.fail))
# the formula forms of the tests (an NA in the response of a row used)
two <- subset(na, g %in% c("a", "b"))
out$tests <- list(
  tTest = list(stat = v(t.test(y ~ g, two)$statistic), fail = err(t.test(y ~ g, two, na.action = na.fail))),
  wilcoxTest = list(stat = v(suppressWarnings(wilcox.test(y ~ g, two, exact = FALSE))$statistic), fail = err(wilcox.test(y ~ g, two, na.action = na.fail))),
  varTest = list(stat = v(var.test(y ~ g, two)$statistic), fail = err(var.test(y ~ g, two, na.action = na.fail))),
  ksTest = list(stat = v(ks.test(y ~ g, two)$statistic), fail = err(ks.test(y ~ g, two, na.action = na.fail))),
  ansariTest = list(stat = v(suppressWarnings(ansari.test(y ~ g, two, exact = FALSE))$statistic), fail = err(ansari.test(y ~ g, two, na.action = na.fail))),
  moodTest = list(stat = v(mood.test(y ~ g, two)$statistic), fail = err(mood.test(y ~ g, two, na.action = na.fail))),
  onewayTest = list(stat = v(oneway.test(y ~ g, two)$statistic), fail = err(oneway.test(y ~ g, two, na.action = na.fail))),
  corTest = list(stat = v(cor.test(~ x + y, na)$statistic), fail = err(cor.test(~ x + y, na, na.action = na.fail))),
  kruskalTest = list(stat = v(kruskal.test(y ~ g, two)$statistic), fail = err(kruskal.test(y ~ g, two, na.action = na.fail))),
  flignerTest = list(stat = v(fligner.test(y ~ g, two)$statistic), fail = err(fligner.test(y ~ g, two, na.action = na.fail))),
  bartlettTest = list(stat = v(bartlett.test(y ~ g, two)$statistic), fail = err(bartlett.test(y ~ g, two, na.action = na.fail))))
# the block designs (1.43.0 stage 3): an NA in a used row leaves a block incomplete under na.omit; na.fail errs first
bd <- data.frame(y = c(3.1, 4.2, 5.9, 2.2, NA, 7.3, 4.4, 5.5, 8.0, 3.3, 6.6, 7.7), w = rep(c("a", "b", "c"), 4), b = rep(1:4, each = 3))
out$blockTests <- list(data = bd,
  friedmanTest = list(omit = err(friedman.test(y ~ w | b, bd)), fail = err(friedman.test(y ~ w | b, bd, na.action = na.fail))),
  quadeTest = list(omit = err(quade.test(y ~ w | b, bd)), fail = err(quade.test(y ~ w | b, bd, na.action = na.fail))))
# NA in a group label (x, g forms): R's values
xg <- c(3.1, 4.7, 2.2, 5.9, 4.1, 6.3, 7.5, 5.8, 6.9, 8.2, 9.1, 7.7, 10.4, 8.8, 9.6, 4.4, 6.1, 8.5)
gg <- rep(c("a", "b", "c"), each = 6); gg[c(3, 10)] <- NA
out$groups <- list(x = xg, g = gg,
  kruskal = v(kruskal.test(xg, factor(gg))[c("statistic", "parameter")]),
  fligner = v(fligner.test(xg, factor(gg))[c("statistic", "parameter")]),
  oneway = v(oneway.test(xg ~ factor(gg))[c("statistic", "parameter")]),
  aovF = summary(aov(xg ~ factor(gg)))[[1]][1, "F value"],
  pairwiseT = v(pairwise.t.test(xg, gg)$p.value),
  pairwiseW = v(suppressWarnings(pairwise.wilcox.test(xg, gg, exact = FALSE))$p.value),
  tukey = v(TukeyHSD(aov(xg ~ factor(gg)))[[1]][, "p adj"]))
writeLines(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/naaction143.json")
