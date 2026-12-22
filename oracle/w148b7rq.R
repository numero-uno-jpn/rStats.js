# oracle-platform: amd64
# 1.48.0 B7: summary.rq with se = "ker" and se = "boot" (bsmethod "xy"). Only documented public calls.
suppressMessages(library(quantreg))
library(jsonlite)
set.seed(11)
n <- 40
x1 <- round(rnorm(n), 3); x2 <- round(runif(n), 3)
y <- round(1 + x1 + 2*x2 + (1 + abs(x1)) * rnorm(n), 3)
d <- data.frame(y, x1, x2)
out <- list(data = d)
for (tau in c(0.5, 0.25, 0.9)) {
  f <- rq(y ~ x1 + x2, tau = tau, data = d)
  k <- summary(f, se = "ker", covariance = TRUE)
  set.seed(5)
  b <- summary(f, se = "boot", bsmethod = "xy", R = 50, covariance = TRUE)
  set.seed(7)
  b2 <- summary(f, se = "boot", covariance = TRUE)
  key <- as.character(tau)
  out[[key]] <- list(
    ker = list(coef = unname(k$coefficients), cov = unname(k$cov)),
    boot = list(coef = unname(b$coefficients), cov = unname(b$cov)),
    bootDefault = list(coef = unname(b2$coefficients), cov = unname(b2$cov)))
}
writeLines(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"), file.path("/out", "w148b7rq.json"))
