# check134-C2-glmnet2.R: follow-up of check134-C2-glmnet.R: cv.glmnet's AUC when one fold has one class only (no
# warning there): its cvm and cvsd at the first lambdas, to compare with rStats.js; and the same with unequal folds of
# mean 10 or more and one fold under 10.
# Output: JSON on stdout. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages(library(glmnet))
N <- 60
XX <- cbind(x1 = sin(1:N), x2 = cos(1:N * 1.7), x3 = (1:N %% 7) / 7)
yy <- as.numeric((1:N %% 3) == 0 | sin(1:N) > 0.6)
yone <- yy; yone[1:15] <- 0
res <- list(XX = XX, yy = yy, yone = yone)
cv1 <- cv.glmnet(XX, yone, family = "binomial", type.measure = "auc", foldid = rep(1:4, each = 15))
res$one_class <- list(lambda = cv1$lambda, cvm = cv1$cvm, cvsd = cv1$cvsd, name = unname(cv1$name))
cv2 <- cv.glmnet(XX, yy, family = "binomial", type.measure = "auc", foldid = c(rep(1, 9), rep(2, 17), rep(3, 17), rep(4, 17)))
res$unequal <- list(lambda = cv2$lambda, cvm = cv2$cvm, cvsd = cv2$cvsd, name = unname(cv2$name))
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null"))
