# 1.35.1 P3 (p3r): what cv.glmnet's nzero counts for a multinomial fit: its full fit's df ("the number of variables with
# a nonzero coefficient for any class", ?glmnet), its dfmat (per class) and the coefficients' nonzero pattern, on
# probe6's data set (seed 6) and on the fuzz cases 437 (x1 near 1e302 set to 0, as R does not fit it) and 537 of
# experiments/fuzz1351-regression-glmnet.json. Public calls only; run as cat <this> | Rscript --vanilla -.
suppressPackageStartupMessages({ library(glmnet); library(jsonlite) })
reset <- function() invisible(glmnet.control(factory = TRUE))
show <- function(label, fit, cv) {
  cat("==", label, "\n")
  cat("fit$df:", fit$df, "\n")
  cat("fit$dfmat:\n"); print(unname(fit$dfmat))
  cat("cv$nzero:", as.numeric(cv$nzero), "\n")
  for (k in names(fit$beta)) { cat("class", k, "nonzero by lambda (columns):\n"); print(unname(as.matrix(fit$beta[[k]]) != 0)) }
}
set.seed(6)
n <- 40
x <- matrix(round(rnorm(n * 3), 3), n, 3)
eta <- 0.2 + x %*% c(0.9, -0.6, 0.1)
yg <- round(1 + 2 * eta[, 1] + rnorm(n), 3)
yb <- as.numeric(runif(n) < plogis(eta[, 1]))
ym <- c("a", "b", "c")[findInterval(x[, 1] + rnorm(n, 0, 0.6), c(-Inf, -0.43, 0.43))]
fold <- rep(1:5, length.out = n)
lam <- c(0.4, 0.2, 0.1, 0.05, 0.02)
ctl <- list(thresh = 1e-14)
reset(); f <- glmnet(x, ym, family = "multinomial", lambda = lam, thresh = 1e-14)
reset(); cv <- cv.glmnet(x, ym, family = "multinomial", foldid = fold, lambda = lam, type.measure = "mae", control = ctl)
show("probe6 m_mae", f, cv)
reset(); f <- glmnet(x, ym, family = "multinomial", lambda = lam, thresh = 1e-14, type.multinomial = "grouped")
reset(); cv <- cv.glmnet(x, ym, family = "multinomial", foldid = fold, lambda = lam, type.multinomial = "grouped", control = ctl)
show("probe6 grouped", f, cv)
CASES <- fromJSON('{"437": {"x": [["9.5367432117462169e+301", "0.5", "-0"], ["9.5367433071136485e+301", "0", "-0.5"], ["9.5367431163787852e+301", "-0.5", "2.5"], ["9.5367432594299317e+301", "-1", "-0.5"], ["9.5367431163787852e+301", "-1", "-1.5"], ["9.5367432117462169e+301", "-0.5", "0.5"], ["9.5367432117462169e+301", "-1.5", "-0"], ["9.5367432594299317e+301", "-0.5", "0"], ["9.5367434024810802e+301", "-1", "0.5"], ["9.5367432117462169e+301", "1", "-0.5"], ["9.5367430686950685e+301", "0.5", "0"], ["9.5367432594299317e+301", "-2", "-0.5"], ["9.5367432594299317e+301", "0", "-1.5"], ["9.5367433547973634e+301", "-0", "0"], ["9.5367430686950685e+301", "-1", "-1"], ["9.5367478370666505e+301", "-0.5", "0.5"], ["9.5367432117462169e+301", "1.5", "-0.5"], ["9.5367431163787852e+301", "-0.5", "-1"], ["9.5367433071136485e+301", "-0", "-0.5"], ["9.5367431163787852e+301", "1", "0"], ["9.5367432594299317e+301", "-0.5", "0.5"], ["9.5367432117462169e+301", "-1", "-0.5"], ["9.5367432594299317e+301", "-0.5", "-1.5"], ["9.5367431640625001e+301", "0", "0.5"], ["9.5367432117462169e+301", "1", "-1"], ["9.5367431640625001e+301", "1", "1.5"], ["9.5367431640625001e+301", "1.5", "-1"], ["9.5367432594299317e+301", "-1.5", "0"], ["9.5367431640625001e+301", "-0", "0.5"], ["9.5367430686950685e+301", "-0.5", "-1"]], "y": ["b", "c", "c", "c", "b", "b", "a", "a", "b", "c", "b", "a", "c", "b", "c", "c", "a", "a", "a", "c", "c", "a", "c", "a", "c", "b", "b", "a", "c", "c"], "opts": {"type.measure": "deviance", "grouped": true, "family": "multinomial", "type.multinomial": "ungrouped", "nlambda": 2, "standardize": false, "intercept": true, "dfmax": 2, "fdev": 2, "devmax": 0.5, "lambda": ["0.5", "0.10000000000000001", "0.01"], "weights": ["1.786", "0.75800000000000001", "2.214", "0.55800000000000005", "2.8580000000000001", "0.372", "2.8730000000000002", "0.68799999999999994", "2.7010000000000001", "2.1240000000000001", "0.28599999999999998", "0.51100000000000001", "2.4769999999999999", "1.724", "1.1839999999999999", "1.476", "2.8079999999999998", "2.4500000000000002", "1.5740000000000001", "0.223", "0.152", "0.60999999999999999", "0.39800000000000002", "1.2889999999999999", "1.5880000000000001", "0.34699999999999998", "1.0009999999999999", "0.63600000000000001", "2.843", "2.266"], "penalty.factor": ["0.5", "1", "2"], "lower.limits": ["-1"], "foldid": ["1", "2", "3", "4", "5", "1", "2", "3", "4", "5", "1", "2", "3", "4", "5", "1", "2", "3", "4", "5", "1", "2", "3", "4", "5", "1", "2", "3", "4", "5"]}}, "537": {"x": [["1.5000000000000001e-300", "1", "-1"], ["-5.0000000000000001e-301", "-2.5", "-0.5"], ["-5.0000000000000001e-301", "0.5", "0"], ["-5.0000000000000001e-301", "-1", "3"], ["0", "1", "2"], ["-5.0000000000000001e-301", "1", "0.5"], ["5.0000000000000001e-301", "1.5", "-1"], ["-1e-300", "1", "-0.5"], ["-1.5000000000000001e-300", "-2", "-0.5"], ["0", "-1", "-1.5"], ["2.0000000000000001e-300", "-1", "0.5"], ["5.0000000000000001e-301", "0", "0.5"], ["1.5000000000000001e-300", "-0.5", "0"], ["5.0000000000000001e-301", "0", "-1"], ["5.0000000000000001e-301", "-0.5", "-0.5"], ["1e-300", "-0", "0.5"], ["5.0000000000000001e-301", "-0", "-0"], ["-5.0000000000000001e-301", "-1.5", "1.5"], ["1.5000000000000001e-300", "1", "-1"], ["0", "1.5", "-0.5"], ["-1.5000000000000001e-300", "1", "-0.5"], ["5.0000000000000001e-301", "1", "-0"], ["-0", "1", "-1.5"], ["-0", "-1.5", "-2"], ["2.0000000000000001e-300", "-0", "-2.5"], ["-2.5e-300", "-1", "0"], ["5.0000000000000001e-301", "0", "-1"], ["1e-300", "-1.5", "-1"], ["1.5000000000000001e-300", "1", "0.5"], ["1.5000000000000001e-300", "0", "-2"]], "y": ["a", "c", "c", "b", "c", "c", "b", "a", "b", "a", "c", "b", "b", "a", "a", "c", "a", "c", "a", "c", "c", "c", "c", "a", "c", "b", "a", "a", "b", "a"], "opts": {"grouped": true, "keep": true, "family": "multinomial", "type.multinomial": "grouped", "alpha": 0, "lambda.min.ratio": 0.5, "standardize": false, "intercept": false, "fdev": 0, "lambda": ["0.5", "0.10000000000000001", "0.01"], "penalty.factor": ["0.5", "1", "2"], "lower.limits": ["-0.5", "-Inf", "-1"], "upper.limits": ["0"]}}}', simplifyVector = FALSE)
num <- function(v) as.numeric(unlist(v))
for (key in names(CASES)) {
  c <- CASES[[key]]
  x <- do.call(rbind, lapply(c$x, num))
  if (key == "437") x[, 1] <- 0
  y <- unlist(c$y)
  o <- c$opts
  args <- list(x = x, y = y, family = "multinomial")
  for (k in c("type.multinomial")) if (!is.null(o[[k]])) args[[k]] <- o[[k]]
  for (k in c("alpha", "nlambda", "lambda.min.ratio", "dfmax", "pmax")) if (!is.null(o[[k]])) args[[k]] <- num(o[[k]])
  for (k in c("standardize", "intercept")) if (!is.null(o[[k]])) args[[k]] <- as.logical(o[[k]])
  for (k in c("lambda", "weights", "penalty.factor", "lower.limits", "upper.limits")) if (!is.null(o[[k]])) args[[k]] <- num(o[[k]])
  args$thresh <- 1e-14
  cvargs <- args
  for (k in c("type.measure")) if (!is.null(o[[k]])) cvargs[[k]] <- o[[k]]
  if (!is.null(o$grouped)) cvargs$grouped <- as.logical(o$grouped)
  if (!is.null(o$foldid)) cvargs$foldid <- num(o$foldid)
  ctl <- list(thresh = 1e-14)
  if (!is.null(o$fdev)) ctl$fdev <- num(o$fdev)
  if (!is.null(o$devmax)) ctl$devmax <- num(o$devmax)
  reset(); do.call(glmnet.control, ctl); f <- do.call(glmnet, args)
  reset(); do.call(glmnet.control, ctl); set.seed(1); cv <- do.call(cv.glmnet, cvargs)
  reset()
  show(paste("case", key), f, cv)
}
