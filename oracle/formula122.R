# issue: 572
# oracle-platform: amd64
# Public outputs of model formulas with calls (transformations, I(), poly, scale, ns, bs, factor, offset, the dot,
# transformed responses) in lm, glm and the other formula entry points, with predictions on new data, and of the
# Surv() formulas of coxph, survfit, survreg and cox.zph (R 4.6.2) for test/fixtures/formula122.json (1.22.0). The
# cases are those of experiments/formula122-bases.R, -terms.R and -surv.R (experiments 1-3 of
# experiments/formula122-log.md), whose behaviour they fix, and the same formulas in each entry point.
library(jsonlite)
library(splines)
library(survival)
library(MASS)
library(nnet)
library(quantreg)
library(geepack)
library(betareg)
library(lme4)
library(AER)
out <- list(R = R.version.string, arch = R.version$arch)
run <- function(expr) {
  warns <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (is.list(val) && !is.null(val$error)) return(list(error = val$error, warnings = warns))
  list(value = val, warnings = warns)
}
lmInfo <- function(f, newdata) list(names = names(coef(f)), coef = unname(coef(f)), fitted = unname(fitted(f)),
                                    pred = unname(predict(f, newdata = newdata)))

# 1. bases (experiment 1)
x <- c(4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25)
y <- c(2, 4, 16, 10, 18, 17, 24, 34, 26, 20, 32, 40, 42, 36, 48, 66, 54, 70, 85)
d1 <- data.frame(x = x, y = y)
nd1 <- data.frame(x = c(2, 4, 10.5, 25, 30))
out$bases <- list(data = d1, newdata = nd1, models = list(
  list(formula = "y ~ poly(x, 2)", r = run(lmInfo(lm(y ~ poly(x, 2), d1), nd1))),
  list(formula = "y ~ poly(x, 3, raw = TRUE)", r = run(lmInfo(lm(y ~ poly(x, 3, raw = TRUE), d1), nd1))),
  list(formula = "y ~ scale(x)", r = run(lmInfo(lm(y ~ scale(x), d1), nd1))),
  list(formula = "y ~ scale(x, center = FALSE)", r = run(lmInfo(lm(y ~ scale(x, center = FALSE), d1), nd1))),
  list(formula = "y ~ ns(x, df = 3)", r = run(lmInfo(lm(y ~ ns(x, df = 3), d1), nd1))),
  list(formula = "y ~ ns(x, knots = c(10, 15), intercept = TRUE) - 1", r = run(lmInfo(lm(y ~ ns(x, knots = c(10, 15), intercept = TRUE) - 1, d1), nd1))),
  list(formula = "y ~ ns(x, df = 3, Boundary.knots = c(0, 30))", r = run(lmInfo(lm(y ~ ns(x, df = 3, Boundary.knots = c(0, 30)), d1), nd1))),
  list(formula = "y ~ bs(x, df = 5)", r = run(lmInfo(lm(y ~ bs(x, df = 5), d1), nd1))),
  list(formula = "y ~ bs(x, knots = c(10, 15), degree = 2)", r = run(lmInfo(lm(y ~ bs(x, knots = c(10, 15), degree = 2), d1), nd1))),
  list(formula = "log(y) ~ log(x) + sqrt(x)", r = run(lmInfo(lm(log(y) ~ log(x) + sqrt(x), d1), nd1))),
  list(formula = "y ~ x + I(x^2) + I((x - 10) * (x > 10))", r = run(lmInfo(lm(y ~ x + I(x^2) + I((x - 10) * (x > 10)), d1), nd1))),
  list(formula = "y ~ poly(x, 2) + ns(x, df = 2)", r = run(lmInfo(lm(y ~ poly(x, 2) + ns(x, df = 2), d1), nd1)))
))
out$bases$glm <- run({
  f <- glm(y ~ poly(x, 2), family = poisson, data = d1)
  list(names = names(coef(f)), coef = unname(coef(f)), fitted = unname(fitted(f)),
       link = unname(predict(f, newdata = nd1)), response = unname(predict(f, newdata = nd1, type = "response")))
})

# 2. terms (experiment 2)
d2 <- data.frame(
  y = c(3.1, 4.5, 2.2, 6.8, 5.0, 7.7, 3.9, 8.1, 6.2, 9.4, 4.4, 7.0),
  x = c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12),
  z = c(0.5, 1.5, 0.2, 2.5, 1.1, 3.0, 0.9, 2.2, 1.8, 3.3, 0.7, 2.9),
  cyl = c(4, 6, 8, 4, 6, 8, 4, 6, 8, 4, 6, 8),
  g = c("b", "a", "c", "b", "a", "c", "b", "a", "c", "b", "a", "c"),
  cnt = c(2, 5, 1, 7, 4, 9, 3, 8, 6, 12, 4, 10),
  t = c(1, 2, 1, 3, 2, 3, 1, 2, 2, 4, 1, 3),
  stringsAsFactors = FALSE)
nd2 <- data.frame(x = c(2.5, 13), z = c(1, 4), cyl = c(6, 8), g = c("a", "c"), t = c(2, 5), stringsAsFactors = FALSE)
f2 <- c("y ~ log(x)", "y ~ log(x+1) + sqrt( z ) + exp(z/4)", "y ~ log(x, base = 2) + log10(x) + log1p(z) + abs(z - 1)",
        "y ~ I(x^2) + I(x*z) + I(x/2 + 1)", "y ~ I(x * 1e3) + I(z + 0.50)", "y ~ I(x > 6)", "y ~ x^2",
        "y ~ log(sqrt(x)) + I(log(x)^2)", "y ~ log(x) * g", "y ~ log(x):z", "log(y) ~ x", "I(y / 10) ~ x", "y / 10 ~ x",
        "y ~ factor(cyl)", "y ~ factor(g)", "y ~ factor(g, levels = c(\"c\", \"a\", \"b\"))", "y ~ x * factor(cyl)",
        "y ~ x + offset(2 * z)", "y ~ I(x %% 3) + I(x %/% 4)", "y ~ I(g == \"a\") + I(x >= 5 & z < 2)",
        "y ~ exp(-z) + I(-x + 1)")
out$terms <- list(data = d2, newdata = nd2, lm = lapply(f2, function(f) list(formula = f, r = run(lmInfo(lm(as.formula(f), d2), nd2)))))
d3 <- d2[, c("y", "x", "z", "g")]
f3 <- c("y ~ .", "y ~ . - z", "y ~ . + log(x)", "y ~ .^2", "log(y) ~ .", "I(y + x) ~ .", "y ~ . * g")
out$terms$dot <- list(data = d3, lm = lapply(f3, function(f) list(formula = f, r = run(lmInfo(lm(as.formula(f), d3), nd2)))))
glmInfo <- function(f) list(names = names(coef(f)), coef = unname(coef(f)), fitted = unname(fitted(f)),
                            link = unname(predict(f, newdata = nd2)), response = unname(predict(f, newdata = nd2, type = "response")))
out$terms$glm <- list(
  list(formula = "cnt ~ x + offset(log(t))", r = run(glmInfo(glm(cnt ~ x + offset(log(t)), family = poisson, data = d2)))),
  list(formula = "cnt ~ x + offset(log(t)) + offset(z)", r = run(glmInfo(glm(cnt ~ x + offset(log(t)) + offset(z), family = poisson, data = d2)))),
  list(formula = "cnt ~ offset(log(t))", r = run(glmInfo(glm(cnt ~ offset(log(t)), family = poisson, data = d2)))),
  list(formula = "cnt ~ ns(x, df = 2) + factor(cyl)", r = run(glmInfo(glm(cnt ~ ns(x, df = 2) + factor(cyl), family = poisson, data = d2)))),
  list(formula = "sqrt(cnt) ~ x", r = run(glmInfo(glm(sqrt(cnt) ~ x, data = d2))))
)
out$terms$glm_offset_arg <- run({
  f <- glm(cnt ~ x, family = poisson, data = d2, offset = log(t))
  list(names = names(coef(f)), coef = unname(coef(f)), fitted = unname(fitted(f)))
})
out$terms$errors <- list(
  log_zero = run(coef(lm(y ~ log(x), transform(d2, x = ifelse(seq_along(x) == 3, 0, x))))),
  log_neg = run(list(coef = unname(coef(lm(y ~ log(z), transform(d2, z = ifelse(seq_along(z) == 5, -1, z))))), n = 11)),
  new_level = run(predict(lm(y ~ factor(cyl), d2), newdata = data.frame(cyl = 5))),
  poly_na = run(coef(lm(y ~ poly(x, 2), transform(d2, x = ifelse(seq_along(x) == 2, NA, x))))),
  poly_degree = run(coef(lm(y ~ poly(x, 3), d2[1:3, ])))
)

# 3. the other entry points: the same kinds of calls, coefficients and predictions on new data
set.seed(20261129)
n <- 60
e <- data.frame(x = round(runif(n, 1, 25), 2), z = round(runif(n, 0.5, 3.5), 2),
                g = rep(c("a", "b", "c"), length.out = n), id = rep(sprintf("s%02d", 1:15), each = 4), stringsAsFactors = FALSE)
e$y <- round(2 + 0.5 * log(e$x) + e$z + rnorm(n, sd = 0.4), 3)
e$cnt <- rpois(n, exp(0.2 + 0.08 * e$x))
e$yb <- rbinom(n, 1, plogis(-1 + 0.1 * e$x))
e$ord <- cut(e$y + rnorm(n, sd = 0.3), breaks = c(-Inf, 4, 5.2, Inf), labels = c("lo", "mid", "hi"))
e$ord <- as.character(e$ord)
e$pr <- round(plogis(-1 + 0.08 * e$x + rnorm(n, sd = 0.3)), 4)
e$cens <- pmax(e$y, 4.2)
e$y2 <- round(0.5 * e$y + e$z + rnorm(n, sd = 0.2), 3)
ne <- data.frame(x = c(2, 12.5, 26), z = c(1, 2, 3.4), g = c("a", "b", "c"), id = c("s01", "s02", "s03"), stringsAsFactors = FALSE)
ep <- list()
ep$rlm <- run({ f <- rlm(y ~ poly(x, 2) + log(z), e); list(names = names(coef(f)), coef = unname(coef(f)), pred = unname(predict(f, newdata = ne))) })
ep$rq <- run({ f <- rq(y ~ ns(x, df = 2) + z, data = e); list(names = names(coef(f)), coef = unname(coef(f)), pred = unname(predict(f, newdata = ne))) })
ep$multinom <- run({ f <- multinom(factor(ord) ~ log(x) + scale(z), e, trace = FALSE)
  list(names = colnames(coef(f)), coef = unname(coef(f)), probs = unname(predict(f, newdata = ne, type = "probs"))) })
ep$polr <- run({ f <- polr(factor(ord, levels = c("lo", "mid", "hi")) ~ log(x) + I(z^2), e, Hess = TRUE)
  list(names = names(coef(f)), coef = unname(coef(f)), zeta = unname(f$zeta), probs = unname(predict(f, newdata = ne, type = "probs"))) })
ep$geeglm <- run({ f <- geeglm(y ~ bs(x, df = 4) + z, id = factor(id), data = e)
  list(names = names(coef(f)), coef = unname(coef(f)), pred = unname(predict(f, newdata = ne))) })
ep$betareg <- run({ f <- betareg(pr ~ log(x) + scale(z), e)
  list(names = names(coef(f)), coef = unname(coef(f)), pred = unname(predict(f, newdata = ne))) })
ep$tobit <- run({ f <- tobit(cens ~ log(x) + z, left = 4.2, data = e); list(names = names(coef(f)), coef = unname(coef(f))) })
ep$lmer <- run({ f <- lmer(y ~ poly(x, 2) + z + (1 | id), e)
  list(names = names(fixef(f)), coef = unname(fixef(f)), pred = unname(predict(f, newdata = ne))) })
ep$glmer <- run({ f <- glmer(cnt ~ log(x) + offset(log(z)) + (1 | id), family = poisson, data = e)
  list(names = names(fixef(f)), coef = unname(fixef(f)), pred = unname(predict(f, newdata = ne))) })
ep$aov <- run({ f <- aov(y ~ g + scale(x), e); s <- summary(f)[[1]]; list(names = names(coef(f)), coef = unname(coef(f)), F = unname(s[["F value"]])) })
ep$manova <- run({ f <- manova(cbind(y, y2) ~ g + log(x), e); s <- summary(f, test = "Pillai"); list(stats = unname(s$stats[, "Pillai"])) })
ep$lda <- run({ f <- lda(factor(g) ~ log(x) + scale(z), e); list(scaling = unname(f$scaling), means = unname(f$means)) })
ep$ttest <- run(unname(t.test(log(y) ~ factor(yb), data = e)$statistic))
out$entries <- list(data = e, newdata = ne, results = ep)

# 4. Surv formulas (experiment 3)
lng <- lung[!is.na(lung$ph.ecog), c("time", "status", "age", "sex", "ph.ecog", "inst")]
lng <- lng[!is.na(lng$inst), ]
lng$grp <- c("a", "b", "c")[(seq_len(nrow(lng)) %% 3) + 1]
rownames(lng) <- NULL
cox <- function(f) list(names = names(coef(f)), coef = unname(coef(f)), var = unname(f$var), n = f$n, nevent = f$nevent,
                        loglik = f$loglik)
sv <- list()
cf <- c("Surv(time, status) ~ age + sex", "Surv(time, status - 1) ~ age + sex", "Surv(time, status == 2) ~ age + sex",
        "Surv(time, status) ~ age + strata(sex)", "Surv(time, status) ~ age + strata(sex, ph.ecog)",
        "Surv(time, status) ~ age + sex + cluster(inst)", "Surv(time, status) ~ age + strata(sex) + cluster(inst)",
        "Surv(time, status) ~ factor(ph.ecog) + grp", "Surv(time, status) ~ log(age) + poly(age, 2)",
        "Surv(time, status) ~ ns(age, df = 2) + sex")
sv$coxph <- lapply(cf, function(f) list(formula = f, r = run(cox(coxph(as.formula(f), lng)))))
sv$coxph_breslow <- run(cox(coxph(Surv(time, status) ~ age, lng, ties = "breslow")))
sv$coxph_dot <- run(cox(coxph(Surv(time, status) ~ ., lng[, c("time", "status", "age", "sex")])))
cp <- survSplit(Surv(time, status) ~ age + sex, data = lng, cut = 200, episode = "ep")
sv$counting <- list(data = cp[, c("tstart", "time", "status", "age", "sex")], r = run(cox(coxph(Surv(tstart, time, status) ~ age + sex, cp))))
sfit <- function(f) list(strata = if (is.null(f$strata)) NULL else names(f$strata), sizes = if (is.null(f$strata)) NULL else unname(f$strata),
                         time = f$time, surv = f$surv, n.risk = f$n.risk, n = f$n)
sff <- c("Surv(time, status) ~ 1", "Surv(time, status) ~ sex", "Surv(time, status) ~ grp", "Surv(time, status) ~ sex + ph.ecog",
         "Surv(time, status) ~ strata(sex)", "Surv(time, status) ~ factor(sex)")
sv$survfit <- lapply(sff, function(f) list(formula = f, r = run(sfit(survfit(as.formula(f), lng)))))
sv$survfit_cox <- run({ f <- survfit(coxph(Surv(time, status) ~ age + sex, lng), newdata = data.frame(age = c(50, 70), sex = c(1, 2)))
  list(time = f$time, surv = unname(f$surv)) })
sr <- function(f) list(names = names(coef(f)), coef = unname(coef(f)), scale = unname(f$scale), scale_names = names(f$scale), loglik = f$loglik)
srf <- c("Surv(time, status) ~ age + sex", "Surv(time, status) ~ age + strata(sex)", "Surv(time, status) ~ age + sex + strata(sex)",
         "Surv(time, status) ~ poly(age, 2) + factor(ph.ecog)")
sv$survreg <- lapply(srf, function(f) list(formula = f, r = run(sr(survreg(as.formula(f), lng)))))
sv$survreg_lognormal <- run(sr(survreg(Surv(time, status) ~ log(age) + sex, lng, dist = "lognormal")))
sv$survreg_cluster <- run({ f <- survreg(Surv(time, status) ~ age + sex + cluster(inst), lng); list(var = unname(f$var)) })
sv$survreg_pred <- run(unname(predict(survreg(Surv(time, status) ~ poly(age, 2) + sex, lng), newdata = data.frame(age = c(50, 70), sex = c(1, 2)))))
zph <- function(z) list(table = unname(z$table), rows = rownames(z$table))
zf <- c("Surv(time, status) ~ age + sex", "Surv(time, status) ~ age + factor(ph.ecog)", "Surv(time, status) ~ age + strata(sex)",
        "Surv(time, status) ~ poly(age, 2) + sex")
sv$coxzph <- lapply(zf, function(f) list(formula = f, r = run(zph(cox.zph(coxph(as.formula(f), lng))))))
sv$coxzph_terms_false <- run(zph(cox.zph(coxph(Surv(time, status) ~ age + factor(ph.ecog), lng), terms = FALSE)))
out$survival <- list(data = lng, results = sv)
writeLines(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "null", pretty = FALSE, dataframe = "columns"), file.path("/out", "formula122.json"))
