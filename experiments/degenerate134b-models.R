# 1.34.0 X3b (experiments/check134-X3b-log.md): the owner's decisions on X3's findings, R's behaviour: polr's and
# clm's warnings on separated data (which binary split polr's starting values come from: data separated at one split
# only), rq's "Solution may be nonunique" and its nid standard errors for small n (the covariance's Hinv and J), tobit
# with one uncensored observation, lmer with a response fitted exactly by the fixed and random effects, glmnet with a
# constant column. Each call records R's value, its warnings, or its error (time limit 60 s; printed output to stderr).
# One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(MASS); library(ordinal); library(quantreg); library(AER)
  library(lme4); library(glmnet) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
out <- list(version = R.version.string)
# polr and clm: data separated at exactly one binary split (3, 4 and 5 levels), and not at all
od <- list(
  l3_s1 = c("a", "a", "a", "b", "c", "b", "c", "c", "b"),
  l3_s2 = c("a", "b", "a", "b", "b", "a", "c", "c", "c"),
  l3_none = c("a", "b", "a", "c", "b", "a", "c", "b", "c"),
  l4_s1 = c("a", "a", "a", "b", "c", "d", "b", "c", "d", "b", "c", "d"),
  l4_s2 = c("a", "b", "a", "b", "b", "a", "c", "d", "c", "d", "d", "c"),
  l4_s3 = c("a", "b", "c", "a", "b", "c", "b", "a", "c", "d", "d", "d"),
  l5_s2 = c("a", "b", "a", "b", "a", "b", "c", "d", "e", "c", "d", "e", "c", "d", "e"),
  l5_s3 = c("a", "b", "c", "a", "b", "c", "a", "b", "c", "d", "e", "d", "e", "d", "e"),
  sep = c("a", "a", "a", "b", "b", "c", "c", "c"))
polrv <- function(f) { s <- summary(f); list(coef = unname(coef(f)), zeta = unname(f$zeta), se = unname(s$coefficients[, 2]), deviance = f$deviance, convergence = f$convergence) }
clmv <- function(f) { s <- summary(f); list(coef = unname(coef(f)), se = unname(s$coefficients[, 2]), logLik = as.numeric(logLik(f)), code = f$convergence$code, niter = unname(f$niter[1]), maxGradient = f$maxGradient) }
message("polr")
out$polr <- lapply(od, function(v) run(polrv(polr(y ~ x, data = data.frame(y = factor(v), x = seq_along(v)), Hess = TRUE))))
message("clm")
out$clm <- lapply(od, function(v) run(clmv(clm(y ~ x, data = data.frame(y = factor(v), x = seq_along(v))))))
# polr with starting values given (no starting glm)
out$polr_start <- list(sep = run(polrv(polr(y ~ x, data = data.frame(y = factor(od$sep), x = 1:8), start = c(1, 2, 5), Hess = TRUE))))
# rq: small n (the nid sparsity, with its Hinv and J), other quantiles, the solutions over tau for n = 3, nonunique cases
yr <- c(1.2, 1.9, 3.2, 3.8, 5.1, 6.3, 6.8, 8.4, 9.1, 9.7)
rqn <- function(f, ...) { s <- summary(f, se = "nid", covariance = TRUE, ...)
  list(coef = unname(coef(f)), se = unname(s$coefficients[, 2]), Hinv = as.vector(s$Hinv), J = as.vector(s$J)) }
message("rq")
out$rq <- list()
for (n in 3:10) out$rq[[paste0("n", n)]] <- run(rqn(rq(y ~ x, data = data.frame(y = yr[1:n], x = 1:n))))
out$rq$n3_bofinger <- run(rqn(rq(y ~ x, data = data.frame(y = yr[1:3], x = 1:3)), hs = FALSE))
out$rq$n3_tau03 <- run(rqn(rq(y ~ x, tau = 0.3, data = data.frame(y = yr[1:3], x = 1:3))))
out$rq$n3_tau07 <- run(rqn(rq(y ~ x, tau = 0.7, data = data.frame(y = yr[1:3], x = 1:3))))
out$rq$n4_tau02 <- run(rqn(rq(y ~ x, tau = 0.2, data = data.frame(y = yr[1:4], x = 1:4))))
taus <- c(0.05, 0.1, 0.2, 0.25, 0.3, 0.33, 0.34, 0.4, 0.5, 0.6, 0.66, 0.67, 0.7, 0.75, 0.8, 0.9, 0.95)
out$rq_path <- lapply(setNames(taus, paste0("t", taus * 100)), function(t) run(list(coef = unname(coef(rq(y ~ x, tau = t, data = data.frame(y = yr[1:3], x = 1:3)))))))
rqc <- function(f) list(coef = unname(coef(f)))
out$rq_unique <- list(
  median4 = run(rqc(rq(y ~ 1, data = data.frame(y = c(1, 2, 3, 4))))),
  median5 = run(rqc(rq(y ~ 1, data = data.frame(y = c(1, 2, 3, 4, 5))))),
  q25_4 = run(rqc(rq(y ~ 1, tau = 0.25, data = data.frame(y = c(1, 2, 3, 4))))),
  q30_4 = run(rqc(rq(y ~ 1, tau = 0.3, data = data.frame(y = c(1, 2, 3, 4))))),
  line4 = run(rqc(rq(y ~ x, data = data.frame(y = yr[1:4], x = 1:4)))),
  line5 = run(rqc(rq(y ~ x, data = data.frame(y = yr[1:5], x = 1:5)))),
  line6 = run(rqc(rq(y ~ x, data = data.frame(y = yr[1:6], x = 1:6)))),
  line6_q25 = run(rqc(rq(y ~ x, tau = 0.25, data = data.frame(y = yr[1:6], x = 1:6)))),
  line7_q30 = run(rqc(rq(y ~ x, tau = 0.3, data = data.frame(y = yr[1:7], x = 1:7)))),
  ties = run(rqc(rq(y ~ x, data = data.frame(y = c(1, 1, 2, 2, 3, 3, 4, 5), x = c(1, 1, 2, 2, 3, 3, 4, 4))))),
  perfect = run(rqc(rq(y ~ x, data = data.frame(y = 1 + 2 * (1:6), x = 1:6)))),
  two_x = run(rqc(rq(y ~ x1 + x2, data = data.frame(y = yr[1:8], x1 = 1:8, x2 = c(2, 1, 4, 3, 6, 5, 8, 7))))))
# tobit: one uncensored observation (unbounded likelihood) at other places, right censoring
tv <- function(f) { s <- summary(f); list(coef = unname(coef(f)), scale = f$scale, se = unname(s$coefficients[, 2]), loglik = unname(f$loglik[2]), iter = unname(f$iter)) }
message("tobit")
xt <- 1:8
out$tobit <- list(
  one = run(tv(tobit(y ~ x, data = data.frame(y = c(0, 0, 0, 0, 0, 0, 0, 1.5), x = xt)))),
  one_mid = run(tv(tobit(y ~ x, data = data.frame(y = c(0, 0, 0, 2, 0, 0, 0, 0), x = xt)))),
  one_right = run(tv(tobit(y ~ x, left = -Inf, right = 1, data = data.frame(y = c(1, 1, 1, 1, 1, 1, 1, 0.2), x = xt)))),
  two = run(tv(tobit(y ~ x, data = data.frame(y = c(0, 0, 0, 0, 0, 0, 1.1, 1.5), x = xt)))))
# lmer: a response fitted exactly by the fixed and the random effects (the REML criterion unbounded), ML, controls
lv <- function(f) list(fixef = unname(fixef(f)), theta = unname(getME(f, "theta")), sigma = sigma(f), logLik = as.numeric(logLik(f)))
g <- c("a", "a", "b", "b", "c", "c", "d", "d")
x <- 1:8
message("lmer")
out$lmer <- list(
  no_between = run(lv(lmer(y ~ x + (1 | g), data.frame(y = x + c(0.1, -0.1, 0.1, -0.1, 0.1, -0.1, 0.1, -0.1), x = x, g = g)))),
  no_between_ml = run(lv(lmer(y ~ x + (1 | g), REML = FALSE, data.frame(y = x + c(0.1, -0.1, 0.1, -0.1, 0.1, -0.1, 0.1, -0.1), x = x, g = g)))),
  within_const = run(lv(lmer(y ~ 1 + (1 | g), data.frame(y = c(1, 1, 3, 3, 2, 2, 5, 5), g = g)))),
  shift = run(lv(lmer(y ~ x + (1 | g), data.frame(y = x + c(0, 0, 1, 1, -1, -1, 2, 2), x = x, g = g)))),
  within_const3 = run(lv(lmer(y ~ 1 + (1 | g), data.frame(y = c(1, 1, 1, 3, 3, 3, 2, 2, 2), g = rep(c("a", "b", "c"), each = 3))))),
  near = run(lv(lmer(y ~ 1 + (1 | g), data.frame(y = c(1, 1.001, 3, 3.001, 2, 2.002, 5, 5.001), g = g)))))
# glmnet: a constant column (gaussian, binomial, poisson, ridge, multinomial), every column but one constant
X2 <- cbind(x, c(2, 1, 4, 3, 6, 5, 8, 7))
yg <- c(1.2, 1.9, 3.2, 3.8, 5.1, 6.3, 6.8, 8.4)
gnv <- function(f) list(a0 = unname(f$a0), beta = as.vector(as.matrix(f$beta)), df = unname(f$df), dev = unname(f$dev.ratio))
gmv <- function(f) list(a0 = as.vector(f$a0), beta = unlist(lapply(f$beta, function(b) as.vector(as.matrix(b)))), dev = unname(f$dev.ratio))
x12 <- cbind(1:12, c(3, 1, 2, 6, 4, 5, 9, 7, 8, 12, 10, 11), 1)
ym <- rep(c("a", "b", "c"), 4)
message("glmnet")
out$glmnet <- list(
  const_first = run(gnv(glmnet(cbind(1, X2), yg, lambda = c(0.5, 0.1)))),
  const_ridge = run(gnv(glmnet(cbind(X2, 3), yg, alpha = 0, lambda = c(0.5, 0.1)))),
  const_binom = run(gnv(glmnet(cbind(X2, 1), c(0, 1, 0, 0, 1, 1, 0, 1), family = "binomial", lambda = c(0.1, 0.01)))),
  const_pois = run(gnv(glmnet(cbind(X2, 1), c(1, 0, 2, 3, 1, 4, 3, 6), family = "poisson", lambda = c(0.1, 0.01)))),
  const_pf = run(gnv(glmnet(cbind(X2, 1), yg, penalty.factor = c(1, 2, 3), lambda = c(0.5, 0.1)))),
  one_varying = run(gnv(glmnet(cbind(x, 1), yg, lambda = c(0.5, 0.1)))),
  multinom_const = run(gmv(glmnet(x12, ym, family = "multinomial", lambda = c(0.2, 0.05)))),
  # the same fits without the constant column (whether R's fits with it are the fits without it)
  ref_ridge = run(gnv(glmnet(X2, yg, alpha = 0, lambda = c(0.5, 0.1)))),
  ref_binom = run(gnv(glmnet(X2, c(0, 1, 0, 0, 1, 1, 0, 1), family = "binomial", lambda = c(0.1, 0.01)))),
  ref_pois = run(gnv(glmnet(X2, c(1, 0, 2, 3, 1, 4, 3, 6), family = "poisson", lambda = c(0.1, 0.01)))),
  ref_multinom = run(gmv(glmnet(x12[, 1:2], ym, family = "multinomial", lambda = c(0.2, 0.05)))),
  ref_pf = run(gnv(glmnet(X2, yg, penalty.factor = c(1, 2), lambda = c(0.5, 0.1)))))
# rq: a quantile near 0 with n = 10 (the bandwidth halved twice), and its fit
out$rq$n10_tau02 <- run(rqn(rq(y ~ x, tau = 0.02, data = data.frame(y = yr, x = 1:10))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null"), "\n")
