# check134-C2-glmnet.R: the warnings of glmnet and cv.glmnet (1.34.0, group C2): the warning on a binomial or
# multinomial class with few observations (7 and 8 of 20; with weights; a multinomial class of 7), and cv.glmnet's
# change of type.measure "auc" for folds with few observations (equal folds of 8 and of 10, unequal folds with a mean
# of 10 or more and one fold under 10, a fold with one class only), its grouped = FALSE for folds of fewer than 3
# observations, and the warnings of the folds' fits.
# Output: JSON on stdout (each call's warnings in order, or its error). Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages(library(glmnet))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ v <- expr; list(ok = TRUE, measure = if (is.list(v) && !is.null(v$name)) unname(v$name) else NULL) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(w)
  r
}
res <- list(R = R.version.string, glmnet = as.character(packageVersion("glmnet")))
n <- 20
X <- cbind(x1 = sin(1:n), x2 = cos(1:n * 1.7), x3 = (1:n %% 5) / 5)
y7 <- c(rep(1, 7), rep(0, 13))
y8 <- c(rep(1, 8), rep(0, 12))
res$binomial_7 <- grab(glmnet(X, y7, family = "binomial"))
res$binomial_8 <- grab(glmnet(X, y8, family = "binomial"))
res$binomial_7_of_0 <- grab(glmnet(X, 1 - y7, family = "binomial"))
res$binomial_factor_7 <- grab(glmnet(X, factor(ifelse(y7 == 1, "b", "a")), family = "binomial"))
res$binomial_7_weights2 <- grab(glmnet(X, y7, family = "binomial", weights = rep(2, n)))
res$binomial_8_weights_half <- grab(glmnet(X, y8, family = "binomial", weights = rep(0.5, n)))
res$binomial_7_weights_up <- grab(glmnet(X, y7, family = "binomial", weights = ifelse(y7 == 1, 3, 1)))
res$binomial_1 <- grab(glmnet(X, c(1, rep(0, n - 1)), family = "binomial"))
ym <- c(rep("a", 7), rep("b", 6), rep("c", 7))
res$multinomial_7 <- grab(glmnet(X, ym, family = "multinomial"))
ym8 <- c(rep("a", 8), rep("b", 4), rep("c", 8))
res$multinomial_4 <- grab(glmnet(X, ym8, family = "multinomial"))
res$gaussian <- grab(glmnet(X, sin(1:n * 0.3) + X[, 1], family = "gaussian"))
res$poisson <- grab(glmnet(X, (1:n) %% 4, family = "poisson"))
# cv.glmnet with type.measure = "auc"
N <- 60
XX <- cbind(x1 = sin(1:N), x2 = cos(1:N * 1.7), x3 = (1:N %% 7) / 7)
yy <- as.numeric((1:N %% 3) == 0 | sin(1:N) > 0.6)
res$cv_auc_folds12 <- grab(cv.glmnet(XX, yy, family = "binomial", type.measure = "auc", foldid = rep(1:5, 12)))
res$cv_auc_folds10 <- grab(cv.glmnet(XX, yy, family = "binomial", type.measure = "auc", foldid = rep(1:6, 10)))
res$cv_auc_folds8 <- grab(cv.glmnet(XX[1:40, ], yy[1:40], family = "binomial", type.measure = "auc", foldid = rep(1:5, 8)))
res$cv_auc_unequal <- grab(cv.glmnet(XX, yy, family = "binomial", type.measure = "auc", foldid = c(rep(1, 9), rep(2, 17), rep(3, 17), rep(4, 17))))
res$cv_auc_nfolds_unequal <- grab(cv.glmnet(XX[1:59, ], yy[1:59], family = "binomial", type.measure = "auc", foldid = c(rep(1:6, 9), 1:5)))
yone <- yy; yone[1:15] <- 0
res$cv_auc_one_class_fold <- grab(cv.glmnet(XX, yone, family = "binomial", type.measure = "auc", foldid = rep(1:4, each = 15)))
res$cv_deviance_folds8 <- grab(cv.glmnet(XX[1:40, ], yy[1:40], family = "binomial", foldid = rep(1:5, 8)))
res$cv_gaussian_small_folds <- grab(cv.glmnet(XX[1:10, ], XX[1:10, 1] + sin(1:10), foldid = rep(1:5, 2)))
res$cv_gaussian_folds3 <- grab(cv.glmnet(XX[1:12, ], XX[1:12, 1] + sin(1:12), foldid = rep(1:4, 3)))
res$cv_gaussian_folds2_ungrouped <- grab(cv.glmnet(XX[1:10, ], XX[1:10, 1] + sin(1:10), foldid = rep(1:5, 2), grouped = FALSE))
res$cv_binomial_small_class <- grab(cv.glmnet(X, y8, family = "binomial", foldid = rep(1:4, 5)))
res$cv_multinomial_small_class <- grab(cv.glmnet(X, ym, family = "multinomial", foldid = rep(1:4, 5)))
res$cv_poisson <- grab(cv.glmnet(XX, (1:N) %% 4, family = "poisson", foldid = rep(1:5, 12)))
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null"))
