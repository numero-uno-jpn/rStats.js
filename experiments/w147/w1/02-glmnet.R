# 1.47.0 completion W1: glmnet's multinomial fit at a tight threshold (are rStats.js's coefficients R's optimum?)
suppressPackageStartupMessages(library(glmnet))
X <- cbind(c(0.5, 1.2, -0.3, 2.1, 0.7, -1.1, 1.8, 0.2, -0.6, 1.4, 0.9, -0.2),
           c(1.0, -0.4, 0.8, 0.3, -1.2, 0.6, -0.7, 1.5, 0.1, -0.9, 0.4, 1.1))
y <- factor(c("a", "b", "c", "a", "b", "c", "a", "b", "c", "a", "b", "c"))
for (th in c(1e-7, 1e-10, 1e-14)) {
  f <- suppressWarnings(glmnet(X, y, family = "multinomial", lambda = 0.05, thresh = th))
  cat("== thresh", th, "\n")
  for (k in names(coef(f))) cat(k, format(as.numeric(coef(f)[[k]]), digits = 17), "\n")
}
f <- suppressWarnings(glmnet(X, y, family = "multinomial", lambda = 0.05, thresh = 1e-14))
cat("== probabilities at row 1\n"); print(format(predict(f, X[1:2, , drop = FALSE], type = "response")[, , 1], digits = 17))
