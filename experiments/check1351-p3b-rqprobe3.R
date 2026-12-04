# 1.35.1 P3b (continued): does summary.rq's alpha change the nid standard errors (its bandwidth)? On data without ties
# (a unique solution at tau and at tau -+ h). Public calls only.
suppressPackageStartupMessages(library(quantreg))
set.seed(1351307)
n <- 40
d <- data.frame(x1 = rnorm(n, 10, 3))
d$y <- 1 + 0.5 * d$x1 + rt(n, 3)
f <- rq(y ~ x1, data = d)
for (a in list(NULL, 0.05, 0.1, 0.5)) {
  s <- if (is.null(a)) summary(f, se = "nid") else summary(f, se = "nid", alpha = a)
  cat("alpha", if (is.null(a)) "default" else a, "se", format(s$coefficients[, 2], digits = 17), "\n")
}
for (a in c(0.05, 0.1, 0.5)) {
  h <- bandwidth.rq(0.5, n, hs = TRUE, alpha = a)
  X <- model.matrix(~ x1, d)
  dy <- X %*% (rq.fit(X, d$y, tau = 0.5 + h)$coef - rq.fit(X, d$y, tau = 0.5 - h)$coef)
  fi <- pmax(0, (2 * h) / (dy - .Machine$double.eps^(2/3)))
  H <- crossprod(sqrt(fi) * X)
  cat("sandwich with the bandwidth of alpha", a, "se", format(sqrt(diag(0.25 * solve(H) %*% crossprod(X) %*% solve(H))), digits = 17), "\n")
}
# predict.rq's intervals: does the level change the bandwidth (type "none": the nid covariance; type "direct": the refits)?
nd <- data.frame(x1 = c(7, 13))
Xn <- model.matrix(~ x1, nd)
V <- summary(f, se = "nid", covariance = TRUE)$cov
for (lv in c(0.95, 0.9, 0.5)) {
  p <- predict(f, newdata = nd, interval = "confidence", level = lv)
  half <- qt((1 + lv) / 2, n - 2) * sqrt(diag(Xn %*% V %*% t(Xn)))
  cat("level", lv, "type none: R", format(p[, 2], digits = 17), "| with the covariance of alpha 0.05", format(drop(Xn %*% coef(f)) - half, digits = 17), "\n")
  p <- predict(f, newdata = nd, interval = "confidence", level = lv, type = "direct")
  for (a in c(0.05, 1 - lv)) {
    h <- bandwidth.rq(0.5, n, hs = TRUE, alpha = a)
    lo <- Xn %*% rq.fit(model.matrix(~ x1, d), d$y, tau = 0.5 - h)$coef
    cat("level", lv, "type direct: R", format(p[, 2], digits = 17), "| refit at tau - h of alpha", a, format(drop(lo), digits = 17), "\n")
  }
}
