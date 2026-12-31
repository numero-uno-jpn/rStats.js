d <- data.frame(
  x1 = c(5.22, 6.11, 6.06, 7.46, 4.51, 5.55, 4.7, 5.3, 4.51, 3.62, 5.29, 5.9, 4.72, 4.86, 5.01, 4.61, 4.48, 5.11, 4.14, 5.08, 4.87, 3.9, 6.2, 4.69),
  x2 = c(0.33, 2.02, 0.48, 1.72, -0.51, -1.14, -0.74, 0.8, -0.42, -0.21, 0.45, 0.47, 0.07, 0.54, -0.32, -0.43, -0.41, 0.37, -0.94, 0.88, 0.7, -0.21, 1.78, -0.97),
  g = c("mid", "mid", "mid", "low", "control", "low", "mid", "control", "control", "control", "control", "low", "low", "low", "low", "control", "low", "mid", "mid", "mid", "mid", "control", "control", "low"),
  h = c("A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B"),
  id = c("s10", "s10", "s10", "s11", "s11", "s11", "s12", "s12", "s12", "s13", "s13", "s13", "s14", "s14", "s14", "s15", "s15", "s15", "s16", "s16", "s16", "s17", "s17", "s17"),
  o = c(0.17, 0.28, 0.4, -0.74, -0.63, 0.93, 0.6, 0.48, -0.67, 0.27, -0.27, 0.13, 0.14, 0.52, 0, -0.87, -1.16, 1.07, -0.05, -0.2, 0.15, 0.18, 0.01, -0.13),
  w = c(2, 2, 1, 3, 1, 3, 2, 3, 3, 1, 3, 1, 1, 2, 3, 3, 2, 1, 2, 2, 1, 1, 3, 2),
  y = c(0.78, 0.66, 0.71, 0.52, 0.61, 0.58, 0.34, 0.68, 0.47, 0.54, 0.83, 0.71, 0.91, 0.82, 0.77, 1.07, 0.84, 0.87, 0.71, 0.85, 0.61, 1.07, 0.71, 0.76))
P <- function(n, e) { cat("--", n, "\n"); tryCatch(print(suppressWarnings(e), digits = 12), error = function(e) cat("ERR", substr(conditionMessage(e), 1, 100), "\n")) }
library(geepack); d$f <- factor(d$id, unique(d$id))
for (m in c(1, 2, 3, 5, 10, 25, 50, 200, 1000)) { f <- geeglm(y ~ x1 + offset(o), data = d, id = f, corstr = "ar1", weights = w, control = geese.control(epsilon = 1e-13, maxit = m)); P(paste("maxit", m), c(coef(f), summary(f)$coefficients[, 2], f$geese$alpha, f$geese$gamma, f$geese$error)) }
f <- geeglm(y ~ x1 + offset(o), data = d, id = f, corstr = "ar1", weights = w); P("default", c(coef(f), summary(f)$coefficients[, 2], f$geese$alpha, f$geese$gamma, f$geese$error))
# written out: for a given alpha, the estimates and the robust variance, with the weights in the variance (W^1/2 R^-1 W^1/2)
X <- cbind(1, d$x1); z <- d$y - d$o; G <- function(a) { A <- matrix(0, 2, 2); u <- c(0, 0); for (k in levels(d$f)) { i <- which(d$f == k); H <- diag(sqrt(d$w[i])) %*% solve(a^abs(outer(seq_along(i), seq_along(i), "-"))) %*% diag(sqrt(d$w[i])); A <- A + t(X[i, ]) %*% H %*% X[i, ]; u <- u + t(X[i, ]) %*% H %*% z[i] }
b <- solve(A, u); M <- matrix(0, 2, 2); for (k in levels(d$f)) { i <- which(d$f == k); H <- diag(sqrt(d$w[i])) %*% solve(a^abs(outer(seq_along(i), seq_along(i), "-"))) %*% diag(sqrt(d$w[i])); s <- t(X[i, ]) %*% H %*% (z[i] - X[i, ] %*% b); M <- M + s %*% t(s) }; c(a, b, sqrt(diag(solve(A) %*% M %*% solve(A)))) }
for (a in c(-0.9, -0.5, -0.3, -0.1, 0, 0.1, 0.3, 0.5, 0.9)) P("alpha, est, se", G(a))
