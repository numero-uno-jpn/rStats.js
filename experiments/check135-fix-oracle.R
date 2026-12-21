# 1.35.0: R's values for the regression tests of the fixes of the models and survival errors (test/fix135-models.test.ts,
# test/fix135-survival.test.ts; experiments/check135-fix-log.md). The reproductions of the brief's reports
# (briefs/check-1.35/models-done.ja.md, survival-done.ja.md) and a few designed variants. Where R's own fit is not the
# maximum (a response near 1e-8 with the log link), the oracle is R's fit of the response times 2^27 iterated to
# epsilon 1e-14 (the intercept less 27 log 2). Public calls only.
suppressPackageStartupMessages({ library(jsonlite); library(survival) })
num <- function(v) I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", sprintf("%.17g", as.vector(v)))))
run <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "fzerr")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  if (inherits(v, "fzerr")) list(error = v[[1]], warnings = I(unique(w))) else list(value = v, warnings = I(unique(w)))
}
tab <- function(a) list(rows = I(rownames(a)), cols = I(colnames(a)), values = lapply(seq_len(ncol(a)), function(k) num(a[[k]])))
out <- list()

# BUG-models-1: anova of a glm with a factor of 3 levels
d1 <- data.frame(y = c(1, 3, 2, 5, 4, 6, 8, 7, 9, 6), g = c("a", "b", "c", "a", "b", "c", "a", "b", "c", "a"), x = 1:10)
out$m1 <- run(tab(anova(glm(y ~ g + x, family = poisson, data = d1), test = "Chisq")))
# BUG-models-7: poly() near 1e8 with Gamma (the formula), and its columns one at a time (p1, p2 as variables)
d7 <- data.frame(y = c(0.14, 0.661, 5.542, 0.068, 2.681, 0.271),
  x1 = c(100000000.995, 99999999.645, 100000000.483, 99999998.231, 100000000.181, 99999999.702),
  x2 = c(-2.304, -1.481, -0.969, -1.67, -0.203, 1.135))
out$m7 <- run(tab(anova(glm(y ~ poly(x1, 2) + x2, family = Gamma, data = d7, control = glm.control(epsilon = 1e-6, maxit = 50)), test = "Chisq")))
pm <- poly(d7$x1, 2); d7$p1 <- pm[, 1]; d7$p2 <- pm[, 2]
out$m7columns <- run(tab(anova(glm(y ~ p1 + p2 + x2, family = Gamma, data = d7, control = glm.control(epsilon = 1e-6, maxit = 50)), test = "Chisq")))
# BUG-models-2: anova(lm, lm) with the larger model at 0 residual df
d2 <- data.frame(y = c(0.517, -0.723, 1.087, 2.452, 2.082), x1 = c(17500000, 6900000.000000001, 157100000, -32100000, 54600000.00000001),
  g = c("a", "c", "d", "b", "d"))
out$m2 <- run(tab(anova(lm(y ~ x1, data = d2), lm(y ~ x1 + g, data = d2))))
# BUG-models-3: prediction interval of a weighted lm
d3 <- data.frame(y = c(1, 2, 4, 3, 6), x = 1:5, w = c(1, 2, 1, 2, 1))
out$m3 <- run({ p <- predict(lm(y ~ x, data = d3, weights = w), data.frame(x = 6), interval = "prediction"); list(fit = num(p[, 1]), lwr = num(p[, 2]), upr = num(p[, 3])) })
# BUG-models-4 and 5: profile limits (R's spline is within about 5e-4 standard errors of the profile's own limits, D0514)
d4 <- data.frame(y = c(0, 0, 1, 0, 1, 1, 1, 1, 1, 1),
  x1 = c(-5.73e-9, -5.56e-9, -1.154e-8, -4.11e-9, 1.125e-8, 1.662e-8, -3.02e-9, -4.6e-10, 1.037e-8, 5.19e-9),
  x3 = c(-0.00100000573, 0.00099999444, -1.154e-8, -4.11e-9, 0.00100001125, 0.00100001662, -0.00100000302, 0.00099999954, 1.037e-8, 0.00100000519))
out$m4 <- run({ f <- glm(y ~ x1 + x3, family = binomial(link = "cloglog"), data = d4, control = glm.control(maxit = 50))
  ci <- suppressMessages(confint(f)); list(coef = num(coef(f)), se = num(summary(f)$coefficients[, 2]), lower = num(ci[, 1]), upper = num(ci[, 2])) })
d5 <- data.frame(y = c(1, 1, 0, 0, 1, 1, 1, 1, 1, 0), x2 = c(1.843, -0.904, -1.231, 0.937, 1.057, 1.543, 0.485, 0.596, 0.025, 0.79),
  z = c(1.292, 2.548, 4.68, 0.738, 0.271, 0.337, 3.73, 3.886, 2.029, 0.851))
out$m5 <- run({ f <- glm(y ~ log(z) + x2, family = binomial(link = "probit"), data = d5, control = glm.control(maxit = 50))
  ci <- suppressMessages(confint(f)); list(coef = num(coef(f)), se = num(summary(f)$coefficients[, 2]), lower = num(ci[, 1]), upper = num(ci[, 2])) })
# BUG-models-6: a response near 1e-8 with the log link: R's fit (one iteration) and the maximum (the response times 2^27)
d6 <- data.frame(y = c(8.96e-09, 1.358e-08, 1.669e-08, 8.7e-09, 9.28e-09, 1.24e-08, 9.68e-09, 2.256e-08, 2.641e-08, 2.686e-08,
  1.321e-08, 1.684e-08, 3.645e-08, 1.154e-08, 1.901e-08, 2.406e-08, 2.195e-08, 8.65e-09, 1.25e-08, 1.472e-08, 9.42e-09, 1.51e-08,
  3.844e-08, 9.54e-09, 2.086e-08, 1.486e-08, 1.633e-08, 1.407e-08, 2.066e-08, 2.333e-08, 2.278e-08, 1.213e-08, 2.366e-08, 1.635e-08,
  1.797e-08, 2.638e-08, 1.462e-08, 1.047e-08, 1.671e-08, 5e-08),
  g = c("a", "b", "b", "a", "b", "a", "b", "b", "a", "a", "a", "c", "c", "c", "b", "c", "b", "a", "a", "b", "c", "a", "b", "a", "b",
    "b", "a", "c", "c", "b", "a", "c", "c", "a", "c", "a", "a", "c", "a", "b"))
out$m6 <- run({ f <- glm(y ~ g, family = gaussian(link = "log"), data = d6, control = glm.control(epsilon = 1e-10, maxit = 50))
  d6s <- d6; d6s$y <- d6$y * 2^27
  m <- glm(y ~ g, family = gaussian(link = "log"), data = d6s, control = glm.control(epsilon = 1e-14, maxit = 100))
  b <- coef(m); b[1] <- b[1] - 27 * log(2)
  list(rCoef = num(coef(f)), rIter = f$iter, maxCoef = num(b), maxIter = m$iter, maxDeviance = num(deviance(m) / 2^54)) })

# BUG-survival-1: offset() in coxph
s1 <- data.frame(t = c(5, 3, 8, 1, 9, 4, 6, 2), s = c(1, 1, 0, 1, 0, 1, 1, 1), x1 = c(0.1, 1, -0.3, 1.2, 0, 0.5, -1, 2), o = c(0, 1, 0, 1, 0, 1, 0, 0))
out$s1 <- run({ f <- coxph(Surv(t, s) ~ x1 + offset(o), data = s1)
  list(coef = num(coef(f)), var = num(f$var), loglik = num(f$loglik), lp = num(f$linear.predictors), score = num(f$score)) })
# BUG-survival-2: log-log limits of a Cox curve before its first event
s2 <- data.frame(t = 1:8, s = c(0, 1, 1, 0, 1, 1, 0, 1), x = c(0.5, -0.2, 1.1, 0.3, -0.7, 0.9, 0.1, -0.4))
out$s2 <- run({ sf <- survfit(coxph(Surv(t, s) ~ x, data = s2), conf.type = "log-log")
  list(time = num(sf$time), surv = num(sf$surv), lower = num(sf$lower), upper = num(sf$upper)) })
# BUG-survival-3: survreg with a response far from 1 (R is right from 1e-6 to 3e4)
s3 <- data.frame(t = c(1.2, 2.3, 2.9, 4.1, 5.5, 5.9, 7.4, 8.8), s = rep(1, 8), x = c(0, 1, 0, 1, 0, 1, 0, 1))
out$s3 <- list()
for (k in c(1e-6, 3e4)) for (dist in c("gaussian", "logistic")) {
  dk <- s3; dk$t <- s3$t * k
  out$s3[[paste(dist, k)]] <- run({ f <- survreg(Surv(t, s) ~ x, data = dk, dist = dist)
    list(k = num(k), dist = dist, coef = num(coef(f)), scale = num(f$scale), loglik = num(f$loglik), var = num(f$var)) })
}
# BUG-survival-4: the counting-process warning, the data of test/fixtures/coxphCounting.json case 31 (eps 0.01)
d <- data.frame(stop = c(0.25, 14.48, 6.4900000000000002, 1.3400000000000001, 5.1200000000000001, 7.6899999999999995, 1.0700000000000001, 3.3199999999999998, 2.6299999999999999, 2.25, 7.5199999999999996, 15.35, 6.9299999999999997, 1.9399999999999999, 32.129999999999995, 42.82, 0.080000000000000002, 0.27000000000000002, 17.530000000000001, 6.4299999999999997, 13.24, 10.26, 0.95999999999999996, 15.73, 2.0499999999999998, 7.1399999999999997, 12.449999999999999, 2.5099999999999998, 19.700000000000003, 0.52000000000000002, 2.1099999999999999, 2.6399999999999997, 6.3399999999999999, 5.0899999999999999, 10.470000000000001, 2.5299999999999998, 12.890000000000001, 19.260000000000002, 7.4699999999999998, 8.6899999999999995), status = c(1, 1, 0, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1),
  x1 = c(0.4777390367524062, 0.49618282281031051, -0.85958430160414645, -0.82905995571447699, -0.32157308336292961, -1.3037703977704314, -1.421486599203472, 1.7449149451713348, -0.28827936020347916, -1.3088657201175946, -0.069452188699546807, -1.2249266754184502, 0.80899626104314803, -0.49215033967514643, 0.45269393436665428, 0.99963309593416894, 0.46702960193583337, 0.37605199277789386, 1.7034909538181007, -1.0354615178970967, 1.3281220994947041, -0.59428710932031936, 1.6112845825654063, -1.1126738279370709, -1.4601829793918752, 0.7321559779653779, -1.6103394321341162, 0.33206736234963746, 0.7608561563781765, -1.8536695488737875, 0.79115156925641961, -1.2817403926606921, -0.77987733839724227, 1.4383422782957427, -0.23482954293938241, 0.6121971411035384, -1.4584706331034958, 0.24276906789146988, -0.31739211144513102, 0.85937333232274582),
  x2 = c(1.3441550710217878, 0.31555719552889416, 2.0454448581230573, -0.18247053416024242, -1.4839382345432042, 0.39716563373334463, 1.5696575540210924, 1.2702329616129899, -0.8714433453894308, 0.36088326071488713, 0.91588753178185578, 0.57451813240274596, -0.48540402547340222, 0.015742672434606475, 1.0142146822150786, 0.058149255299983917, 2.2682954880949922, 0.70865318761545959, 1.5724787849015902, 0.88720229725275512, -1.4116691394389294, 0.80377512792350392, -0.55238039511680848, 0.42573829847620759, -0.77047464274730082, -0.62858681846981179, -0.018389647934009153, -0.6599741255918955, -0.510428662416474, 0.6463704256044317, -0.4659716193976528, 1.3754603061003114, 1.1975995655463716, -0.61632978039659025, -1.0389462634589426, 0.39954948657870187, 0.22058087029476306, 0.3972910892113819, 0.027029700860651311, 1.2340728809564843))
d$start <- 0
out$s4 <- lapply(c(0.02, 0.01, 0.001), function(ti) run({ f <- coxph(Surv(start, stop, status) ~ x1 + x2, data = d,
  control = coxph.control(eps = 0.01, toler.inf = ti)); list(toler = num(ti), coef = num(coef(f))) }))
# BUG-survival-5: an aliased column on 3 observations
s5 <- data.frame(t = c(24.414, 4.455, 19.004), s = c(1, 0, 1), x2 = c(1, 1, 1))
out$s5 <- lapply(c("loglogistic", "weibull"), function(dist) run({ f <- survreg(Surv(t, s) ~ x2, data = s5, dist = dist)
  list(dist = dist, coef = num(coef(f)), scale = num(f$scale), loglik = num(f$loglik)) }))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
