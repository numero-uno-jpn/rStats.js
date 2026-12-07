# 1.35.1 P3 (p3p): R's values for the regression tests of p3p's glmnet fixes (test/check1351Fixes-p3b.test.ts), on one
# data set written out: cv.glmnet with weights (gaussian mse grouped and not, binomial mse and mae), multinomial mae
# and nzero, a gaussian "class" measure (R's warning and mse), lambda.1se; a grouped multinomial fit with an upper
# limit of 0. Public calls only; run as cat <this> | Rscript --vanilla -.
suppressPackageStartupMessages({ library(glmnet); library(jsonlite) })
set.seed(6)
n <- 40
x <- matrix(round(rnorm(n * 3), 3), n, 3)
eta <- 0.2 + x %*% c(0.9, -0.6, 0.1)
yg <- round(1 + 2 * eta[, 1] + rnorm(n), 3)
yb <- as.numeric(runif(n) < plogis(eta[, 1]))
ym <- c("a", "b", "c")[findInterval(x[, 1] + rnorm(n, 0, 0.6), c(-Inf, -0.43, 0.43))]
w <- sample(1:5, n, TRUE)
fold <- rep(1:5, length.out = n)
lam <- c(0.4, 0.2, 0.1, 0.05, 0.02)
rec <- function(cv) list(cvm = cv$cvm, cvsd = cv$cvsd, nzero = as.numeric(cv$nzero), lambda_min = cv$lambda.min, lambda_1se = cv$lambda.1se)
out <- list(x = x, yg = yg, yb = yb, ym = ym, w = w, fold = fold, lambda = lam)
ctl <- list(thresh = 1e-14)
reset <- function() invisible(glmnet.control(factory = TRUE))
reset(); out$g_mse_grouped <- rec(cv.glmnet(x, yg, weights = w, foldid = fold, lambda = lam, type.measure = "mse", control = ctl))
reset(); out$g_mse_ungrouped <- rec(cv.glmnet(x, yg, weights = w, foldid = fold, lambda = lam, type.measure = "mse", grouped = FALSE, control = ctl))
reset(); out$b_mse <- rec(cv.glmnet(x, yb, family = "binomial", weights = w, foldid = fold, lambda = lam, type.measure = "mse", control = ctl))
reset(); out$b_mae <- rec(cv.glmnet(x, yb, family = "binomial", foldid = fold, lambda = lam, type.measure = "mae", control = ctl))
reset(); out$m_mae <- rec(cv.glmnet(x, ym, family = "multinomial", foldid = fold, lambda = lam, type.measure = "mae", control = ctl))
reset(); out$g_auto <- rec(cv.glmnet(x, yg, foldid = fold, control = ctl))
reset()
wcls <- character(0)
cvc <- withCallingHandlers(cv.glmnet(x, yg, foldid = fold, lambda = lam, type.measure = "class", control = ctl),
  warning = function(cnd) { wcls <<- c(wcls, conditionMessage(cnd)); invokeRestart("muffleWarning") })
out$g_class <- c(rec(cvc), list(warnings = wcls, name = unname(cvc$name)))
reset()
fm <- glmnet(x, ym, family = "multinomial", type.multinomial = "grouped", upper.limits = 0, lambda = c(0.1, 0.02), control = ctl)
out$m_grouped_upper0 <- list(beta = unlist(lapply(fm$beta, function(b) as.vector(as.matrix(b)))), dev_ratio = fm$dev.ratio)
cat(toJSON(out, digits = NA, auto_unbox = TRUE))
