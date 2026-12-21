# 1.35.1 P3 (p3r): does cv.glmnet cut the master lambda sequence to the shortest of the folds' automatic paths?
# Gaussian data whose folds' paths end (fdev) at different lengths: the lengths of the master path, of each fold's path
# (glmnet on the fold's training rows with the same options) and of cv$lambda; and cv$cvm against the mean squared
# error of each fold's predict(s = the master lambdas) (grouped, equal weights). Public calls only; run as
# cat <this> | Rscript --vanilla -.
suppressPackageStartupMessages({ library(glmnet) })
reset <- function() invisible(glmnet.control(factory = TRUE))
run <- function(label, x, y, fold, ...) {
  reset(); master <- glmnet(x, y, ...)
  lens <- sapply(sort(unique(fold)), function(k) { reset(); length(glmnet(x[fold != k, , drop = FALSE], y[fold != k], ...)$lambda) })
  reset(); cv <- cv.glmnet(x, y, foldid = fold, ...)
  cat("==", label, "\nmaster path:", length(master$lambda), " folds' paths:", lens, " cv$lambda:", length(cv$lambda), "\n")
  cat("cv$lambda equal to the master's first ones:", isTRUE(all.equal(cv$lambda, master$lambda[seq_along(cv$lambda)])), "\n")
  pred <- matrix(NA, length(y), length(master$lambda))
  for (k in sort(unique(fold))) { reset(); f <- glmnet(x[fold != k, , drop = FALSE], y[fold != k], ...); pred[fold == k, ] <- predict(f, x[fold == k, , drop = FALSE], s = master$lambda) }
  mse <- sapply(sort(unique(fold)), function(k) colMeans((pred[fold == k, , drop = FALSE] - y[fold == k])^2))
  mine <- rowMeans(mse)
  m <- length(cv$lambda)
  cat("max |cv$cvm - mean of the folds' mse at the master lambdas| over cv's lambdas:", format(max(abs(cv$cvm - mine[seq_len(m)])), digits = 3), "\n")
  cat("cv$cvm tail:", format(tail(cv$cvm, 3), digits = 10), "\n")
}
set.seed(21)
n <- 30
x <- matrix(round(rnorm(n * 3), 3), n, 3)
y <- round(x %*% c(3, -2, 0.5) + rnorm(n, 0, 0.05), 4)[, 1]
fold <- rep(1:5, length.out = n)
run("low noise, default options", x, y, fold)
run("low noise, fdev 1e-3", x, y, fold, control = list(fdev = 1e-3))
y2 <- round(rnorm(n), 4)
run("noise only", x, y2, fold)
