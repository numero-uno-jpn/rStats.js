# The reproduction for a report to coxme's maintainer (1.26.0, Choice 4): the penalized df of a correlated random
# intercept and slope with the sparse approximation differs from (p + q) - tr(V_bb Sigma^-1) computed from the fit's own
# variance; the dense fit and an intercept-only sparse fit agree with it (log 8)
suppressPackageStartupMessages({ library(coxme); library(survival) })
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
P <- matrix(0, q, q)
for (l in 1:80) { i <- c(l, 80 + l); P[i, i] <- Si }
tracedf <- function(f) { V <- as.matrix(f$variance); (p + q) - sum(V[1:q, 1:q] * P) }
fs <- coxme(Surv(time, status) ~ x + (1 + x | g1), data = d, vfixed = list(c(v1, r, v2)))
fd <- coxme(Surv(time, status) ~ x + (1 + x | g1), data = d, vfixed = list(c(v1, r, v2)), sparse = c(1000, 0.02))
fi <- coxme(Surv(time, status) ~ x + (1 | g1), data = d, vfixed = 0.2)
res <- rbind(sparse = c(df = fs$df[2], trace = tracedf(fs)),
  dense = c(df = fd$df[2], trace = tracedf(fd)),
  intercept = c(df = fi$df[2], trace = 81 - sum(diag(as.matrix(fi$variance))[1:80]) / 0.2))
print(res, digits = 12)
print(fs)
print(packageVersion("coxme")); print(packageVersion("bdsmatrix")); print(R.version.string)
