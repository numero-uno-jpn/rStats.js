# 1.31.0 experiment 10: stats4::mle (coef, vcov, logLik, AIC, BIC, nobs, summary, fixed parameters, bounds, method,
# start from defaults, profile and confint). Public calls only.
suppressPackageStartupMessages(library(stats4))
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) {
  warns <- character(0)
  val <- withCallingHandlers(
    tryCatch(expr, error = function(e) structure(list(message = conditionMessage(e)), class = "caught")),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (inherits(val, "caught")) list(error = val$message, warnings = I(warns)) else list(value = val, warnings = I(warns))
}
info <- function(fit) {
  s <- summary(fit)
  list(coef = as.list(coef(fit)), vcov = unname(vcov(fit)), vcov_names = rownames(vcov(fit)), logLik = as.numeric(logLik(fit)), df = attr(logLik(fit), "df"),
       nobs_attr = attr(logLik(fit), "nobs"), AIC = AIC(fit), minuslogl = fit@min, m2logL = s@m2logL, se = as.vector(s@coef[, 2]), summary_names = rownames(s@coef),
       details_conv = fit@details$convergence, counts = as.vector(fit@details$counts), method = fit@method, fullcoef = as.list(fit@fullcoef), nobs = tryCatch(nobs(fit), error = function(e) "error"))
}
ec50 <- data.frame(x = 0:10, y = c(26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8))
nLL <- function(lambda) with(ec50, -sum(stats::dpois(y, lambda, log = TRUE)))
mll1 <- function(ymax = 15, xhalf = 6) {
  if (ymax > 0 && xhalf > 0) with(ec50, -sum(stats::dpois(y, lambda = ymax / (1 + x / xhalf), log = TRUE))) else NA
}
mll2 <- function(ymax = 15, xhalf = 6) with(ec50, -sum(stats::dpois(y, lambda = ymax / (1 + x / xhalf), log = TRUE)))
mll3 <- function(lymax = log(15), lxhalf = log(6)) with(ec50, -sum(stats::dpois(y, lambda = exp(lymax) / (1 + x / exp(lxhalf)), log = TRUE)))
out <- list()
fit0 <- mle(nLL, start = list(lambda = 5), nobs = NROW(ec50))
out$fit0 <- cap(info(fit0))
out$fit0_nonobs <- cap(info(mle(nLL, start = list(lambda = 5))))
out$fit0_bic <- cap(list(bic = BIC(fit0), aic = AIC(fit0), aic_k = AIC(fit0, k = 3)))
out$fit1_brent <- cap(info(mle(nLL, start = list(lambda = 5), nobs = NROW(ec50), method = "Brent", lower = 1, upper = 20)))
fit <- mle(mll1, nobs = NROW(ec50))
out$fit_mll1 <- cap(info(fit))
out$fit_mll1_fixed <- cap(info(mle(mll1, fixed = list(xhalf = 6))))
out$fit_mll2_lower <- cap(info(mle(mll2, lower = rep(0, 2))))
out$fit_mll2_lower0 <- cap(info(mle(mll2, lower = c(0, 0))))
out$fit_mll3 <- cap(info(mle(mll3)))
out$fit4_boundary <- cap(info(mle(mll1, lower = c(0, 4))))
out$fit_fixed_bounds <- cap(info(mle(mll1, lower = c(0, 4), fixed = list(ymax = 23))))
out$fit_nm <- cap(info(mle(mll1, method = "Nelder-Mead")))
out$fit_cg <- cap(info(mle(mll1, method = "CG")))
out$fit_start <- cap(info(mle(mll2, start = list(ymax = 20, xhalf = 3))))
out$fit_start_vec <- cap(info(mle(mll2, start = c(ymax = 20, xhalf = 3))))
out$fit_start_partial <- cap(info(mle(mll2, start = list(xhalf = 3))))
out$fit_optim_args <- cap(info(mle(mll2, control = list(maxit = 3))))
out$fit_hessian_only <- cap({ f <- mle(mll2); list(h = unname(f@details$hessian), vcov = unname(f@vcov)) })
out$all_fixed <- cap(info(mle(mll2, fixed = list(ymax = 20, xhalf = 3))))
out$fixed_unknown <- cap(info(mle(mll2, fixed = list(zzz = 1))))
out$start_unknown <- cap(info(mle(mll2, start = list(zzz = 1))))
out$start_missing_default <- cap(info(mle(function(a, b) sum((c(a, b) - 1)^2))))
out$start_missing_ok <- cap(info(mle(function(a, b) sum((c(a, b) - 1)^2), start = list(a = 0, b = 0))))
# multi-element vector parameters
LM_mll <- function(formula, data) {
  y <- model.response(model.frame(formula, data)); X <- model.matrix(formula, data)
  b0 <- numeric(NCOL(X)); names(b0) <- colnames(X)
  function(b = b0, sigma = 1) -sum(dnorm(y, X %*% b, sigma, log = TRUE))
}
lr <- data.frame(x = 1:10, y = c(0.48, 2.24, 2.22, 5.15, 4.64, 5.53, 7, 8.8, 7.67, 9.23))
mll_lm <- LM_mll(y ~ x, lr)
out$lm_mle <- cap(info(mle(mll_lm, lower = c(-Inf, -Inf, 0.01))))
out$lm_mle_list <- cap(info(mle(mll_lm, lower = list(sigma = 0.01))))
out$lm_ols <- list(coef = as.vector(coef(lm(y ~ x, lr))), sigma_ml = sqrt(mean(residuals(lm(y ~ x, lr))^2)))
Binom_mll <- function(x, n) { force(x); force(n); function(p = .5) -dbinom(x, n, p, log = TRUE) }
out$binom4 <- cap(info(mle(Binom_mll(4, 10), lower = 1e-16, upper = 1 - 1e-16)))
out$binom0 <- cap(info(mle(Binom_mll(0, 10), lower = .005, upper = .995)))
out$binom4_nolim <- cap(info(mle(Binom_mll(4, 10))))
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
