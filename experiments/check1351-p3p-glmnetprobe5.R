# 1.35.1 P3 (p3p): glmnet's rules where rStats.js and R differ in fuzz1351-regression-glmnet (designed probes, factory
# control before each fit). (1) The messages of limits of the wrong sign. (2) Which sizes of a column R fits: x1 times
# a scale s, standardize TRUE and FALSE: is x1's coefficient ever nonzero, and (standardize TRUE) its coefficient
# times s against the unscaled fit's. (3) cv.glmnet with weights: R's cvm and cvsd against weighted formulas from
# fit.preval (grouped and not). (4) The multinomial mae and mse: per observation summed or averaged over classes.
# (5) type.measure that a family has not: R's warning and the measure it uses. (6) The df of a ridge path's first
# lambda. Public calls only; run as cat <this> | Rscript --vanilla -.
suppressPackageStartupMessages(library(glmnet))
set.seed(1)
n <- 30
x <- matrix(round(rnorm(n * 3), 3), n, 3)
eta <- 0.3 + x %*% c(0.8, -0.5, 0)
yg <- round(1 + 2 * eta[, 1] + rnorm(n), 3)
yb <- as.numeric(runif(n) < plogis(eta[, 1]))
ym <- c("a", "b", "c")[findInterval(x[, 1] + rnorm(n, 0, 0.7), c(-Inf, -0.43, 0.43))]
w <- sample(1:5, n, TRUE)
fold <- rep(1:5, length.out = n)
reset <- function() invisible(glmnet.control(factory = TRUE))
cat("(1) limits of the wrong sign\n")
for (a in list(list(lower.limits = 0.5), list(upper.limits = -0.5), list(lower.limits = c(0.1, -1, -1)))) {
  reset(); r <- tryCatch({ do.call(glmnet, c(list(x, yg), a)); "ok" }, error = function(e) conditionMessage(e))
  cat("  ", paste(names(a), sapply(a, paste, collapse = ","), sep = "=", collapse = " "), "->", r, "\n")
}
cat("(2) a column times s: x1's coefficients\n")
reset(); ref <- glmnet(x, yg, lambda = c(0.5, 0.1, 0.01))
for (s in c(1e100, 1e150, 1e153, 1e154, 1e155, 1e160, 1e200, 1e300, 1e-100, 1e-150, 1e-153, 1e-154, 1e-155, 1e-160, 1e-200, 1e-300)) {
  xs <- x; xs[, 1] <- x[, 1] * s
  for (st in c(TRUE, FALSE)) for (fam in c("gaussian", "binomial")) {
    reset()
    y <- if (fam == "gaussian") yg else yb
    f <- tryCatch(glmnet(xs, y, family = fam, standardize = st, lambda = c(0.5, 0.1, 0.01)), error = function(e) conditionMessage(e))
    if (is.character(f)) { cat(sprintf("  s=%g std=%s %s: error %s\n", s, st, fam, f)); next }
    b1 <- as.numeric(f$beta[1, ])
    cat(sprintf("  s=%-6g std=%-5s %-8s b1*s = %s; b2 = %s; dev.ratio %s\n", s, st, fam, paste(signif(b1 * s, 6), collapse = " "),
      paste(signif(as.numeric(f$beta[2, ]), 6), collapse = " "), paste(signif(f$dev.ratio, 6), collapse = " ")))
  }
}
cat("  reference (s = 1, gaussian, standardize TRUE): b1 =", signif(as.numeric(ref$beta[1, ]), 6), "\n")
cat("(3) cv.glmnet with weights\n")
for (fam in c("gaussian", "binomial")) for (tm in c("mse", "mae", "deviance")) for (gr in c(TRUE, FALSE)) {
  reset()
  y <- if (fam == "gaussian") yg else yb
  cv <- cv.glmnet(x, y, family = fam, weights = w, foldid = fold, type.measure = tm, grouped = gr, keep = TRUE, lambda = c(0.3, 0.1, 0.03))
  p <- cv$fit.preval
  loss <- switch(tm, mse = (y - p)^2, mae = abs(y - p),
    deviance = if (fam == "gaussian") (y - p)^2 else -2 * (y * log(p) + (1 - y) * log(1 - p)))
  if (gr) {
    fw <- tapply(w, fold, sum)
    fm <- apply(loss, 2, function(l) tapply(w * l, fold, sum)) / as.numeric(fw)
    m <- apply(fm, 2, weighted.mean, w = fw)
    sd <- sqrt(apply(sweep(fm, 2, m)^2, 2, weighted.mean, w = fw) / (5 - 1))
  } else {
    m <- apply(loss, 2, weighted.mean, w = w)
    sd <- sqrt(apply(sweep(loss, 2, m)^2, 2, weighted.mean, w = w) / (n - 1))
  }
  cat(sprintf("  %-8s %-8s grouped=%-5s R cvm %s cvsd %s | weighted cvm %s cvsd %s\n", fam, tm, gr,
    paste(signif(cv$cvm, 8), collapse = " "), paste(signif(cv$cvsd, 8), collapse = " "), paste(signif(m, 8), collapse = " "), paste(signif(sd, 8), collapse = " ")))
}
cat("(4) multinomial mae and mse (no weights)\n")
for (tm in c("mae", "mse")) {
  reset()
  cv <- cv.glmnet(x, ym, family = "multinomial", foldid = fold, type.measure = tm, keep = TRUE, lambda = c(0.3, 0.1, 0.03), grouped = FALSE)
  p <- cv$fit.preval
  Y <- sapply(c("a", "b", "c"), function(k) as.numeric(ym == k))
  l <- sapply(1:3, function(j) { d <- p[, , j] - Y; if (tm == "mae") rowSums(abs(d)) else rowSums(d^2) })
  cat(sprintf("  %s R cvm %s | summed over classes %s\n", tm, paste(signif(cv$cvm, 8), collapse = " "), paste(signif(colMeans(l), 8), collapse = " ")))
}
cat("(5) a measure the family has not\n")
for (fam in c("gaussian", "poisson", "binomial", "multinomial")) for (tm in c("class", "auc", "mse")) {
  reset()
  y <- switch(fam, gaussian = yg, poisson = rpois(n, 2), binomial = yb, multinomial = ym)
  r <- tryCatch(withCallingHandlers({ cv <- cv.glmnet(x, y, family = fam, foldid = fold, type.measure = tm, lambda = c(0.3, 0.1)); names(cv$name) },
    warning = function(w) { cat("    warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }), error = function(e) paste("error:", conditionMessage(e)))
  cat(sprintf("  %s %s -> %s\n", fam, tm, r))
}
cat("(6) the first lambdas of a ridge path\n")
for (fam in c("gaussian", "binomial")) {
  reset()
  f <- glmnet(x, if (fam == "gaussian") yg else yb, family = fam, alpha = 0)
  cat(sprintf("  %s df %s; beta[, 1] %s\n", fam, paste(f$df[1:3], collapse = " "), paste(signif(as.numeric(f$beta[, 1]), 4), collapse = " ")))
  reset()
  f <- glmnet(x, if (fam == "gaussian") yg else yb, family = fam, alpha = 0, lower.limits = 0)
  cat(sprintf("  %s lower 0: df %s; beta[, 1] %s\n", fam, paste(f$df[1:3], collapse = " "), paste(signif(as.numeric(f$beta[, 1]), 4), collapse = " ")))
}
