# 1.35.0 CR2 against clubSandwich's procedure as an outside reader described it (experiments/metafor135-chatgpt-answer.md,
# item 5), experiment 1 (designed): is sandwich's vcovCL(type = "HC2") of a weighted lm with unequal variances within
# clusters unbiased under the working model diag(1/w)? CR2 (Pustejovsky and Tipton 2018, criterion (6)) is, exactly.
# The estimator is a quadratic form in y that ignores X beta, so its expectation under y ~ N(X beta, diag(v)) is the
# sum of its values at y = sqrt(v_k) e_k, k = 1..n (the columns of a square root of diag(v)); compared with
# (X'WX)^-1, the variance of the weighted estimate. Data: experiment 6 of feat135-metafor (cl, x, the unequal v2).
suppressPackageStartupMessages({ library(sandwich); library(jsonlite) })
out <- list()
set.seed(7)
cl <- rep(1:6, times = c(2, 3, 1, 4, 2, 3)); v <- rep(c(0.02, 0.05, 0.03, 0.04, 0.06, 0.01), times = c(2, 3, 1, 4, 2, 3))
y <- round(rnorm(15, 0.3, 0.2), 3); x <- round(runif(15, 0, 10), 2)
v2 <- round(runif(15, 0.01, 0.08), 3)
hc2 <- function(yy, vv, X) { m <- lm(yy ~ X - 1, weights = 1 / vv); unname(vcovCL(m, cluster = cl, type = "HC2")) }
X <- cbind(1, x)
for (case in c("eq", "uneq")) {
  vv <- if (case == "eq") v else v2
  sumk <- matrix(0, 2, 2)
  for (k in seq_along(y)) { yk <- numeric(15); yk[k] <- sqrt(vv[k]); sumk <- sumk + hc2(yk, vv, X) }
  out[[case]] <- list(v = vv, value = hc2(y, vv, X), expected = unname(sumk), target = unname(solve(crossprod(X, X / vv))))
}
out$y <- y; out$x <- x; out$cl <- cl
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
