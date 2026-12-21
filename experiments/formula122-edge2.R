# formula122-edge2.R: the axes experiment 5 left out (1.22.0, experiment 6). Each case records the value or the
# condition's message (errors and warnings).
# A. every entry point with calls of x at the scales 1, 1e300, 1e-300 and the common value 1e15 + x (the bases do not
#    change, so the coefficients of the other terms and the predictions should not either);
# B. arithmetic in I(): overflow (x^2, exp), cancellation (x - 1e15), log1p / expm1 of tiny values, a comparison at
#    the boundary (0.1 + 0.2 > 0.3);
# C. predictions far outside the data (x = 1e300) for poly, ns, bs, scale fitted at scale 1;
# D. weights of 1e300 and 1e-300 with poly;
# E. survival: times at 1e300 and 1e-300 with calls, poly of age at 1e300 in coxph and survreg, survfit groups
#    1e15 and 1e15 + 1, a response missing in some rows (the calls learn from every row);
# F. factor() of near numbers (0.1 + 0.2 and 0.3, -0 and 0, 1e15 and 1e15 + 1);
# G. a missing response with calls in glm, multinom, rq, geeglm, lmer, coxph.
# Output: JSON on stdout, 17 significant digits. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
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
set.seed(20261130)
n <- 60
e <- data.frame(x = round(runif(n, 1, 25), 2), z = round(runif(n, 0.5, 3.5), 2),
                g = rep(c("a", "b", "c"), length.out = n), id = rep(sprintf("s%02d", 1:15), each = 4), stringsAsFactors = FALSE)
e$y <- round(2 + 0.5 * log(e$x) + e$z + rnorm(n, sd = 0.4), 3)
e$cnt <- rpois(n, exp(0.2 + 0.08 * e$x))
e$yb <- rbinom(n, 1, plogis(-1 + 0.1 * e$x))
e$ord <- as.character(cut(e$y + rnorm(n, sd = 0.3), breaks = c(-Inf, 4, 5.2, Inf), labels = c("lo", "mid", "hi")))
e$pr <- round(plogis(-1 + 0.08 * e$x + rnorm(n, sd = 0.3)), 4)
e$cens <- pmax(e$y, 4.2)
e$time <- round(rexp(n, 0.05 * exp(0.03 * e$x)) + 0.5, 2)
e$status <- rbinom(n, 1, 0.75)
e$sex <- rep(c(1, 2), length.out = n)
out$data <- e
nd <- data.frame(x = c(2, 12.5, 24), z = c(1, 2, 3.4), g = c("a", "b", "c"), id = c("s01", "s02", "s03"), sex = c(1, 2, 1),
                 stringsAsFactors = FALSE)
out$newdata <- nd
cf <- function(f) unname(if (inherits(f, "merMod")) fixef(f) else coef(f))
fits <- list(
  k_glm = function(d) glm(cnt ~ poly(x, 2) + z, family = poisson, data = d),
  k_mnom = function(d) multinom(factor(ord) ~ ns(x, df = 2) + z, d, trace = FALSE),
  k_ordl = function(d) polr(factor(ord, levels = c("lo", "mid", "hi")) ~ scale(x) + z, d),
  k_rlmf = function(d) rlm(y ~ poly(x, 2) + z, d),
  k_rqf = function(d) rq(y ~ bs(x, df = 4) + z, data = d),
  k_gee = function(d) geeglm(y ~ ns(x, df = 2) + z, id = factor(id), data = d),
  k_beta = function(d) betareg(pr ~ poly(x, 2) + z, d),
  k_tob = function(d) tobit(cens ~ scale(x) + z, left = 4.2, data = d),
  k_lmix = function(d) lmer(y ~ poly(x, 2) + z + (1 | id), d),
  k_gmix = function(d) glmer(yb ~ scale(x) + (1 | id), family = binomial, data = d),
  k_cox = function(d) coxph(Surv(time, status) ~ poly(x, 2) + z + strata(sex), d),
  k_sreg = function(d) survreg(Surv(time, status) ~ ns(x, df = 2) + z, d)
)
pr <- function(name, f, ndd) {
  if (name %in% c("k_mnom", "k_ordl")) return(unname(predict(f, newdata = ndd, type = "probs")))
  if (name %in% c("k_tob", "k_cox")) return(NULL)
  unname(predict(f, newdata = ndd))
}
a <- list()
for (sc in list(list(k = "s1", f = function(v) v), list(k = "s1e300", f = function(v) v * 1e300),
                list(k = "s1e-300", f = function(v) v * 1e-300), list(k = "c1e15", f = function(v) 1e15 + v))) {
  d <- e; d$x <- sc$f(e$x)
  ndd <- nd; ndd$x <- sc$f(nd$x)
  for (nm in names(fits)) a[[paste0(nm, "_", sc$k)]] <- run({ f <- fits[[nm]](d); list(coef = cf(f), pred = pr(nm, f, ndd)) })
}
out$A <- a
b <- list()
d1 <- data.frame(y = c(1, 3, 2, 5, 4, 6), x = c(1, 2, 3, 4, 5, 6))
b$sq_overflow <- run(coef(lm(y ~ I(x^2), transform(d1, x = x * 1e200))))
b$exp_overflow <- run(coef(lm(y ~ exp(x), transform(d1, x = x * 200))))
b$cancel <- run(coef(lm(y ~ I(x - 1e15), transform(d1, x = 1e15 + x))))
b$cancel_pred <- run(unname(predict(lm(y ~ I(x - 1e15), transform(d1, x = 1e15 + x)), newdata = data.frame(x = 1e15 + 7))))
b$log1p_tiny <- run(coef(lm(y ~ log1p(x), transform(d1, x = x * 1e-20))))
b$expm1_tiny <- run(coef(lm(y ~ expm1(x), transform(d1, x = x * 1e-20))))
b$compare_boundary <- run(list(names = names(coef(lm(y ~ I(x > 0.3), data.frame(y = 1:4, x = c(0.1 + 0.2, 0.3, 0.2, 0.4))))),
                               coef = unname(coef(lm(y ~ I(x > 0.3), data.frame(y = 1:4, x = c(0.1 + 0.2, 0.3, 0.2, 0.4)))))))
b$pow_neg <- run(coef(lm(y ~ I(x^-1) + I((-x)^0.5), d1)))
b$mod <- run(coef(lm(y ~ I(x %% 2) + I(x %/% 2), transform(d1, x = x * 1e300))))
out$B <- b
cc <- list()
xb <- c(4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25)
yb <- c(2, 4, 16, 10, 18, 17, 24, 34, 26, 20, 32, 40, 42, 36, 48, 66, 54, 70, 85)
db <- data.frame(x = xb, y = yb)
far <- data.frame(x = c(1e300, -1e300, 1e150, 1e-300))
for (f in c("y ~ poly(x, 2)", "y ~ ns(x, df = 3)", "y ~ bs(x, df = 4)", "y ~ scale(x)", "y ~ log(x)"))
  cc[[f]] <- run(unname(predict(lm(as.formula(f), db), newdata = far)))
out$C <- cc
dd <- list()
w <- rep(c(1, 2, 3), length.out = 19)
dd$w1e300 <- run({ f <- lm(y ~ poly(x, 2), db, weights = w * 1e300); list(coef = unname(coef(f)), pred = unname(predict(f, newdata = data.frame(x = c(5, 30))))) })
dd$w1e_300 <- run({ f <- lm(y ~ poly(x, 2), db, weights = w * 1e-300); list(coef = unname(coef(f)), pred = unname(predict(f, newdata = data.frame(x = c(5, 30))))) })
dd$glm_w1e300 <- run(unname(coef(glm(y ~ ns(x, df = 2), data = db, weights = w * 1e300))))
out$D <- dd
s <- list()
for (k in c(1, 1e300, 1e-300)) {
  d <- e; d$time <- e$time * k
  s[[paste0("coxph_time_", format(k))]] <- run(unname(coef(coxph(Surv(time, status) ~ poly(x, 2) + strata(sex), d))))
  s[[paste0("survreg_time_", format(k))]] <- run({ f <- survreg(Surv(time, status) ~ log(x) + z, d); list(coef = unname(coef(f)), scale = f$scale) })
  s[[paste0("survfit_time_", format(k))]] <- run(survfit(Surv(time, status) ~ sex, d)$surv)
}
d <- e; d$x <- e$x * 1e300
s$coxph_poly_1e300 <- run(unname(coef(coxph(Surv(time, status) ~ poly(x, 2) + z, d))))
s$survreg_poly_1e300 <- run(unname(coef(survreg(Surv(time, status) ~ poly(x, 2) + z, d))))
dg <- data.frame(time = c(5, 3, 8, 1, 9, 4), status = c(1, 1, 0, 1, 0, 1), g = c(1e15, 1e15 + 1, 1e15, 1e15 + 1, 2, 2))
s$survfit_near_groups <- run({ f <- survfit(Surv(time, status) ~ g, dg); list(strata = names(f$strata), surv = f$surv) })
de <- e; de$time[c(2, 5)] <- NA
s$coxph_na_time <- run(unname(coef(coxph(Surv(time, status) ~ poly(x, 2) + z, de))))
out$E <- s
ff <- list()
ff$near <- run({ f <- lm(y ~ factor(v), data.frame(y = 1:6, v = c(0.1 + 0.2, 0.3, -0, 0, 1e15, 1e15 + 1))); list(names = names(coef(f)), coef = unname(coef(f))) })
out$F <- ff
gg <- list()
dm <- e; dm$y[c(1, 7)] <- NA; dm$cnt[c(1, 7)] <- NA; dm$ord[c(1, 7)] <- NA
gg$glm <- run(unname(coef(glm(cnt ~ poly(x, 2) + z, family = poisson, data = dm))))
gg$multinom <- run(unname(coef(multinom(factor(ord) ~ ns(x, df = 2) + z, dm, trace = FALSE))))
gg$rq <- run(unname(coef(rq(y ~ bs(x, df = 4) + z, data = dm))))
gg$geeglm <- run(unname(coef(geeglm(y ~ ns(x, df = 2) + z, id = factor(id), data = dm[!is.na(dm$y), ]))))
gg$lmer <- run(unname(fixef(lmer(y ~ poly(x, 2) + z + (1 | id), dm))))
out$G <- gg
cat(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "string", pretty = FALSE, dataframe = "columns"))
