# 1.34.0 X3 (experiments/check134-X3-log.md): the other regression fits on degenerate data: rlm, rq, nls, polr, clm,
# multinom, geeglm, glmnet, betareg, tobit, aov and TukeyHSD, loglm. A constant response or predictor, an exact fit,
# separation, an empty or single-observation level, one cluster or clusters of one, all censored, a zero margin. Each
# call records R's value, its warnings, or its error. One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(MASS); library(quantreg); library(nnet); library(geepack)
  library(glmnet); library(betareg); library(AER); library(ordinal) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  # what the fits print (polr: "Re-fitting to get fitted values") goes to stderr, so that stdout is the JSON only
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
x <- c(1, 2, 3, 4, 5, 6, 7, 8)
y <- c(1.2, 1.9, 3.2, 3.8, 5.1, 6.3, 6.8, 8.4)
out <- list(version = R.version.string)
# rlm (Huber, M-estimation) and summary
rlmv <- function(f) { s <- summary(f); list(coef = unname(coef(f)), scale = f$s, se = unname(s$coefficients[, 2]), converged = f$converged) }
message("rlm")
out$rlm <- list(
  const_y = run(rlmv(rlm(y ~ x, data = data.frame(y = rep(2, 8), x = x)))),
  perfect = run(rlmv(rlm(y ~ x, data = data.frame(y = 1 + 2 * x, x = x)))),
  const_x = run(rlmv(rlm(y ~ x, data = data.frame(y = y, x = rep(1, 8))))),
  half_exact = run(rlmv(rlm(y ~ x, data = data.frame(y = c(1 + 2 * x[1:5], 30, -4, 12), x = x)))),
  n_eq_p = run(rlmv(rlm(y ~ x, data = data.frame(y = y[1:2], x = x[1:2])))),
  n3 = run(rlmv(rlm(y ~ x, data = data.frame(y = y[1:3], x = x[1:3])))))
# rq (median) and summary
rqv <- function(f, se) { s <- summary(f, se = se); list(coef = unname(coef(f)), se = unname(s$coefficients[, 2])) }
message("rq")
out$rq <- list(
  const_y_nid = run(rqv(rq(y ~ x, data = data.frame(y = rep(2, 8), x = x)), "nid")),
  const_y_iid = run(rqv(rq(y ~ x, data = data.frame(y = rep(2, 8), x = x)), "iid")),
  perfect_nid = run(rqv(rq(y ~ x, data = data.frame(y = 1 + 2 * x, x = x)), "nid")),
  perfect_iid = run(rqv(rq(y ~ x, data = data.frame(y = 1 + 2 * x, x = x)), "iid")),
  n_eq_p_iid = run(rqv(rq(y ~ x, data = data.frame(y = y[1:2], x = x[1:2])), "iid")),
  n3_nid = run(rqv(rq(y ~ x, data = data.frame(y = y[1:3], x = x[1:3])), "nid")),
  n3_iid = run(rqv(rq(y ~ x, data = data.frame(y = y[1:3], x = x[1:3])), "iid")),
  const_x = run(list(coef = unname(coef(rq(y ~ x, data = data.frame(y = y, x = rep(1, 8))))))))
# nls on an exact fit, and with as many points as parameters
nlsv <- function(f) { s <- summary(f); list(coef = unname(coef(f)), se = unname(s$coefficients[, 2]), sigma = s$sigma) }
xe <- c(1, 2, 3, 4, 5, 6)
message("nls")
out$nls <- list(
  exact = run(nlsv(nls(y ~ a * exp(b * x), data = data.frame(y = 2 * exp(0.3 * xe), x = xe), start = list(a = 1.5, b = 0.25)))),
  n_eq_p = run(nlsv(nls(y ~ a * exp(b * x), data = data.frame(y = c(2.6, 3.7), x = c(1, 2)), start = list(a = 1.5, b = 0.25)))),
  noisy = run(nlsv(nls(y ~ a * exp(b * x), data = data.frame(y = 2 * exp(0.3 * xe) + c(0.1, -0.1, 0.05, -0.02, 0.08, -0.06), x = xe), start = list(a = 1.5, b = 0.25)))))
# polr and clm (logistic): separation, two levels, an empty level, a constant predictor
yo <- factor(c("a", "a", "b", "b", "c", "c", "a", "c"), levels = c("a", "b", "c"))
xo <- c(1, 2, 3, 4, 5, 6, 2.5, 5.5)
polrv <- function(f) { s <- summary(f); list(coef = unname(coef(f)), zeta = unname(f$zeta), se = unname(s$coefficients[, 2]), deviance = f$deviance) }
clmv <- function(f) { s <- summary(f); list(coef = unname(coef(f)), se = unname(s$coefficients[, 2]), logLik = as.numeric(logLik(f))) }
pd <- list(
  ordinary = data.frame(y = yo, x = xo),
  sep = data.frame(y = factor(c("a", "a", "a", "b", "b", "c", "c", "c")), x = c(1, 2, 3, 4, 5, 6, 7, 8)),
  two = data.frame(y = factor(c("a", "b", "a", "b", "b", "a", "b", "a")), x = xo),
  empty = data.frame(y = factor(c("a", "c", "a", "c", "c", "a", "c", "a"), levels = c("a", "b", "c")), x = xo),
  const_x = data.frame(y = yo, x = rep(3, 8)))
message("polr")
out$polr <- lapply(pd, function(d) run(polrv(polr(y ~ x, data = d, Hess = TRUE))))
message("clm")
out$clm <- lapply(pd, function(d) run(clmv(clm(y ~ x, data = d))))
# multinom: separation, a level with one row, a constant predictor, two levels
mnv <- function(f) { s <- summary(f); list(coef = as.vector(t(coef(f))), se = as.vector(t(s$standard.errors)), deviance = f$deviance) }
md <- list(
  ordinary = data.frame(y = yo, x = xo),
  sep = pd$sep,
  one_row = data.frame(y = factor(c("a", "a", "b", "a", "c", "c", "a", "c")), x = xo),
  const_x = data.frame(y = yo, x = rep(3, 8)),
  two = pd$two)
message("multinom")
out$multinom <- lapply(md, function(d) run(mnv(multinom(y ~ x, data = d, trace = FALSE))))
# geeglm (gaussian, exchangeable and independence): one cluster, clusters of one, a constant response
gd <- data.frame(y = y, x = x, id = c(1, 1, 2, 2, 3, 3, 4, 4))
geev <- function(f) { s <- summary(f); list(coef = unname(coef(f)), se = unname(s$coefficients[, 2]), alpha = unname(f$geese$alpha), scale = unname(f$geese$gamma)) }
message("gee")
out$gee <- list(
  ordinary_ex = run(geev(geeglm(y ~ x, id = id, data = gd, corstr = "exchangeable"))),
  one_cluster_ind = run(geev(geeglm(y ~ x, id = rep(1, 8), data = gd, corstr = "independence"))),
  one_cluster_ex = run(geev(geeglm(y ~ x, id = rep(1, 8), data = gd, corstr = "exchangeable"))),
  singletons_ex = run(geev(geeglm(y ~ x, id = 1:8, data = gd, corstr = "exchangeable"))),
  singletons_ar1 = run(geev(geeglm(y ~ x, id = 1:8, data = gd, corstr = "ar1"))),
  const_y = run(geev(geeglm(y ~ x, id = id, data = data.frame(y = rep(2, 8), x = x, id = gd$id), corstr = "exchangeable"))),
  binom_sep = run(geev(geeglm(y ~ x, id = id, data = data.frame(y = c(0, 0, 0, 0, 1, 1, 1, 1), x = x, id = gd$id), family = binomial, corstr = "exchangeable"))))
# glmnet: a constant column, a constant response, a class with one row, lambda given
X2 <- cbind(x, c(2, 1, 4, 3, 6, 5, 8, 7))
gnv <- function(f) list(a0 = unname(f$a0), beta = as.vector(as.matrix(f$beta)), df = unname(f$df), dev = unname(f$dev.ratio))
message("glmnet")
out$glmnet <- list(
  const_col = run(gnv(glmnet(cbind(X2, 1), y, lambda = c(0.5, 0.1)))),
  const_y = run(gnv(glmnet(X2, rep(2, 8), lambda = c(0.5, 0.1)))),
  binom_one = run(gnv(glmnet(X2, c(0, 0, 0, 0, 0, 0, 0, 1), family = "binomial", lambda = c(0.1, 0.01)))),
  binom_sep = run(gnv(glmnet(X2, c(0, 0, 0, 0, 1, 1, 1, 1), family = "binomial", lambda = c(0.1, 0.01)))),
  pois0 = run(gnv(glmnet(X2, rep(0, 8), family = "poisson", lambda = c(0.1, 0.01)))),
  all_const_x = run(gnv(glmnet(cbind(rep(1, 8), rep(2, 8)), y, lambda = c(0.5, 0.1)))))
# betareg: a constant response, three observations
bv <- function(f) { s <- summary(f); list(coef = unname(c(coef(f))), se = unname(c(s$coefficients$mean[, 2], s$coefficients$precision[, 2])), loglik = f$loglik) }
yb <- c(0.21, 0.33, 0.29, 0.45, 0.52, 0.48, 0.61, 0.7)
message("betareg")
out$betareg <- list(
  const_y = run(bv(betareg(y ~ x, data = data.frame(y = rep(0.4, 8), x = x)))),
  n3 = run(bv(betareg(y ~ x, data = data.frame(y = yb[1:3], x = x[1:3])))),
  const_x = run(bv(betareg(y ~ x, data = data.frame(y = yb, x = rep(1, 8))))))
# tobit (left 0): all censored, none censored, one uncensored
tv <- function(f) { s <- summary(f); list(coef = unname(coef(f)), scale = f$scale, se = unname(s$coefficients[, 2]), loglik = unname(f$loglik[2])) }
message("tobit")
out$tobit <- list(
  none = run(tv(tobit(y ~ x, data = data.frame(y = y, x = x)))),
  all = run(tv(tobit(y ~ x, data = data.frame(y = rep(0, 8), x = x)))),
  one = run(tv(tobit(y ~ x, data = data.frame(y = c(0, 0, 0, 0, 0, 0, 0, 1.5), x = x)))),
  const_y = run(tv(tobit(y ~ x, data = data.frame(y = rep(2, 8), x = x)))))
# aov and TukeyHSD: a group of one, all values equal, groups constant within
tk <- function(v, g) { t <- TukeyHSD(aov(v ~ g, data = data.frame(v = v, g = factor(g))))$g
  list(diff = unname(t[, 1]), lwr = unname(t[, 2]), upr = unname(t[, 3]), p = unname(t[, 4])) }
gg <- c("a", "a", "a", "b", "b", "b", "c", "c")
message("tukey")
out$tukey <- list(
  ordinary = run(tk(y, gg)),
  single = run(tk(y[1:7], c("a", "a", "a", "b", "b", "b", "c"))),
  equal = run(tk(rep(2, 8), gg)),
  within_const = run(tk(c(1, 1, 1, 2, 2, 2, 4, 4), gg)),
  two_rows = run(tk(c(1, 2), c("a", "b"))))
# loglm: a zero cell, a zero margin (independence model of a 2 x 3 table)
llv <- function(f) list(lrt = f$lrt, pearson = f$pearson, df = f$df, fitted = as.vector(fitted(f)))
message("loglm")
out$loglm <- list(
  zero_cell = run(llv(loglm(~ A + B, data = as.table(matrix(c(10, 0, 5, 7, 3, 9), 2, dimnames = list(A = c("a1", "a2"), B = c("b1", "b2", "b3"))))))),
  zero_margin = run(llv(loglm(~ A + B, data = as.table(matrix(c(10, 4, 0, 0, 3, 9), 2, dimnames = list(A = c("a1", "a2"), B = c("b1", "b2", "b3"))))))),
  saturated = run(llv(loglm(~ A * B, data = as.table(matrix(c(10, 4, 2, 6, 3, 9), 2, dimnames = list(A = c("a1", "a2"), B = c("b1", "b2", "b3"))))))))
cat(toJSON(out, auto_unbox = TRUE, null = "null", digits = NA), "\n")
