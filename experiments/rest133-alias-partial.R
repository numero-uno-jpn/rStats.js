# 1.33.0 experiment 2b: what alias()'s Partial matrix is: candidates (the upper triangle of the correlation matrix of
# the coefficient estimates, zero diagonal and lower triangle; or its negative; or the correlation of the model-matrix
# columns), on the designs of experiment 2.
suppressPackageStartupMessages(library(jsonlite))
d <- data.frame(y = c(1, 3, 2, 5, 4, 7, 6, 9), x1 = c(1, 2, 3, 4, 5, 6, 7, 8), x2 = c(2, 4, 6, 8, 10, 12, 14, 16), x3 = c(1, 0, 1, 0, 1, 1, 0, 0))
u <- data.frame(y = c(2, 3, 5, 4, 6, 8, 7, 9, 11, 10), a = factor(rep(c("p", "q"), 5)), b = factor(c("u", "u", "v", "v", "u", "v", "v", "u", "u", "v")))
out <- list(version = R.version.string)
chk <- function(fit) {
  p <- alias(fit, partial = TRUE)$Partial
  V <- vcov(fit)
  cr <- cov2cor(V)
  ut <- cr; ut[lower.tri(ut, diag = TRUE)] <- 0
  X <- model.matrix(fit)
  cx <- suppressWarnings(cor(X)); cx[is.na(cx)] <- 0
  cu <- cx; cu[lower.tri(cu, diag = TRUE)] <- 0

  list(partial = if (is.null(p)) NULL else as.vector(p), dim = dim(p), coef_corr_upper = as.vector(ut), neg = as.vector(-ut), col_corr_upper = as.vector(cu),
       names = colnames(X))
}
out$x13 <- chk(lm(y ~ x1 + x3, d))
out$ab <- chk(lm(y ~ a + b, u))
options(contrasts = c("contr.treatment", "contr.poly"))

out$npk_t_dim <- dim(alias(aov(yield ~ block + N * P * K, npk), partial = TRUE)$Partial)
out$npk_t_partial <- as.vector(alias(aov(yield ~ block + N * P * K, npk), partial = TRUE)$Partial)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
