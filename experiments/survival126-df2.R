# 1.26.0 experiment 8b: candidates for R's penalized df of a correlated sparse term (Choice 4): traces of the
# approximate and exact inverses against the approximate and exact informations, from the factors hmat of the sparse
# and the dense fit at the same variances (log 8)
suppressPackageStartupMessages({ library(coxme); library(survival); library(jsonlite) })
out <- list()
set.seed(11)
n <- 400
d <- data.frame(g1 = sample(1:80, n, replace = TRUE), g2 = sample(1:60, n, replace = TRUE), s = rep(1:2, n / 2),
  x = rnorm(n))
d$time <- rexp(n, exp(0.4 * d$x + rnorm(80, sd = 0.4)[d$g1] + rnorm(60, sd = 0.3)[d$g2] + d$x * rnorm(80, sd = 0.3)[d$g1]))
d$status <- rbinom(n, 1, 0.75)
v1 <- 0.2; v2 <- 0.3; r <- 0.1
S <- matrix(c(v1, r * sqrt(v1 * v2), r * sqrt(v1 * v2), v2), 2)
Si <- solve(S)
q <- 160; p <- 1
P <- matrix(0, q + p, q + p)
for (l in 1:80) { i <- c(l, 80 + l); P[i, i] <- Si }
Hof <- function(f) { L <- as.matrix(f$hmat); L %*% diag(diag(f$hmat)) %*% t(L) }
fs <- coxme(Surv(time, status) ~ x + (1 + x | g1), data = d, vfixed = list(c(v1, r, v2)), eps = 1e-13, iter.max = 200)
fd <- coxme(Surv(time, status) ~ x + (1 + x | g1), data = d, vfixed = list(c(v1, r, v2)), sparse = c(1000, 0.02), eps = 1e-13, iter.max = 200)
Hs <- Hof(fs); Hd <- Hof(fd); Vs <- as.matrix(fs$variance); Vsx <- solve(Hs); Vd <- solve(Hd)
tr <- function(A, B) sum(A * t(B))
out$df <- c(sparse = fs$df[2], dense = fd$df[2])
out$cand <- list(
  trVsP = (p + q) - tr(Vs, P),
  approxInvExactInfo = tr(Vsx, Hd - P),
  patternInvExactInfo = tr(Vs, Hd - P),
  exactInvApproxInfo = tr(Vd, Hs - P),
  exactInvExactInfo = tr(Vd, Hd - P),
  approxInvApproxInfo = tr(Vsx, Hs - P),
  sandwich = tr(Vsx %*% (Hd - P) %*% Vsx, Hd - P) ,
  diffHH = max(abs((Hd - Hs)[1:80, 81:161])), diffHHii = max(abs(diag(Hd - Hs))),
  maxOffInt = max(abs((Hd - Hs)[1:80, 1:80])))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
