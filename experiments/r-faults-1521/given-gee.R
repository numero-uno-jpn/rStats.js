# given#2400002891: geeglm with weights from 0.02 to 127, AR(1)
d <- data.frame(
  x1 = c(36.7, 36.5, 36.7, 37, 36.2, 36, 37.1, 36.7, 36.9, 36.5, 36.7, 36.2, 36.7, 36.8, 37.1, 36.4, 37.4, 36, 37.9, 36.7, 37.1, 36.1, 36.8, 36.7, 36.7, 37.6, 36.4, 36.6, 36.6),
  x2 = c(25.2, 20.2, 22.3, 25.2, 19.9, 19.9, 25.4, 25.6, 27.1, 21.5, 29.2, 20.9, 23.8, 25, 26.7, 21.7, 30.5, 19.2, 31.6, 26.4, 28.1, 17.8, 26.3, 24.8, 22.9, 30.5, 25.7, 24.4, 24.8),
  g = c("mid", "mid", "mid", "mid", "mid", "mid", "mid", "mid", "mid", "control", "control", "control", "control", "control", "high", "high", "high", "high", "high", "high", "high", "high", "low", "low", "low", "low", "low", "low", "low"),
  h = c("placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug"),
  id = c("s10", "s10", "s10", "s10", "s11", "s11", "s11", "s11", "s12", "s12", "s12", "s13", "s13", "s13", "s13", "s14", "s14", "s14", "s14", "s15", "s15", "s15", "s16", "s16", "s16", "s16", "s17", "s17", "s17"),
  o = c(0.01, -0.5, -0.31, 0.23, -0.75, -0.38, 0.45, 0.82, 0.88, 0.5, 0.2, 1.05, -0.67, -0.08, -0.51, -0.31, 0, 0.61, 0.03, 0.54, 0.73, -0.23, 0.12, -0.86, -0.56, -0.33, 0.89, 0.16, -0.4),
  w = c(0.433, 0.787, 0.238, 4.95, 0.484, 0.605, 16.4, 2.67, 21.8, 0.72, 8.02, 127, 0.136, 6.62, 6.27, 0.853, 92.2, 0.548, 14, 1.06, 0.808, 0.144, 0.277, 3.23, 0.226, 2.16, 0.0197, 8.32, 0.575),
  y = c(110, 114, 115, 106, 128, 130, 110, 117, 106, 121, 114, 138, 142, 123, 109, 106, 80, 122, 69, 120, 106, 129, 113, 124, 130, 112, 107, 127, 129))
suppressMessages(library(geepack))
T <- function(n, e) { cat("\n###", n, "\n"); tryCatch(print(e, digits = 9), error = function(e) cat("ERROR", conditionMessage(e), "\n")) }
d$id <- factor(d$id, unique(d$id))
for (m in c(25, 100, 1000)) { f <- suppressWarnings(geeglm(y ~ x1 + offset(o), id = id, data = d, weights = w, corstr = "ar1", control = geese.control(maxit = m)))
  T(paste("geeglm, maxit", m, ": error code, alpha, estimates"), c(f$geese$error, f$geese$alpha, coef(f))) }
X <- cbind(1, d$x1); r <- d$y - d$o; g <- split(seq_len(nrow(d)), d$id)
B <- function(a) { A <- matrix(0, 2, 2); b <- c(0, 0)
  for (i in g) { R <- a^abs(outer(seq_along(i), seq_along(i), "-")); D <- diag(sqrt(d$w[i])); V <- D %*% solve(R) %*% D; Z <- X[i, ]; A <- A + t(Z) %*% V %*% Z; b <- b + t(Z) %*% V %*% r[i] }
  c(solve(A, b)) }
T("the estimating equation solved at geepack's alpha", B(unname(f$geese$alpha)))
T("the same at rStats.js's alpha, 0.235618357", B(0.235618357))
