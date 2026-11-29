# 1.26.0 experiment 8: the penalized df of a correlated first term with sparse levels (Choice 4): R's variance matrix
# and the factor hmat of the fit, the zero pattern of the variance, and candidate formulas of the df computed in R
# from them, against R's df; dense and sparse fits, and an intercept-only sparse fit as the control (log 8; the first run stopped on an index beyond the intercept-only fit's 81 rows)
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
cand <- function(f, q, p, Pfull) {
  V <- as.matrix(f$variance)
  m <- nrow(V)
  Vbb <- V[1:q, 1:q]
  L <- as.matrix(f$hmat)
  D <- diag(f$hmat)
  H <- L %*% diag(D) %*% t(L)
  Vex <- solve(H)
  ix <- intersect(c(1, 2, 81, 82), seq_len(m))
  list(df = unname(f$df), m = m, dimL = dim(L),
    trV = (p + q) - sum(Vbb * Pfull),
    trVdiag = (p + q) - sum(diag(Vbb) * diag(Pfull)),
    trVex = (p + q) - sum(Vex[1:q, 1:q] * Pfull),
    trVexDiag = (p + q) - sum(diag(Vex)[1:q] * diag(Pfull)),
    HminusP = sum(diag(Vex %*% (H - rbind(cbind(Pfull, matrix(0, q, p)), matrix(0, p, q + p))))),
    zerosVbb = sum(Vbb == 0), zerosH = sum(abs(H[1:q, 1:q]) < 1e-300),
    V3 = unname(V[ix, ix]), H3 = unname(H[ix, ix]),
    Vex3 = unname(Vex[ix, ix]), D = unname(D), names = rownames(V)[intersect(c(1, 2, 80, 81, 82, 160, 161), seq_len(m))])
}
q <- 160; p <- 1
# the penalty matrix of the 160 coefficients, if they are ordered intercepts 1..80 then slopes 81..160
P <- matrix(0, q, q)
for (l in 1:80) { i <- c(l, 80 + l); P[i, i] <- Si }
fs <- coxme(Surv(time, status) ~ x + (1 + x | g1), data = d, vfixed = list(c(v1, r, v2)), eps = 1e-13, iter.max = 200)
out$sparse <- cand(fs, q, p, P)
fd <- coxme(Surv(time, status) ~ x + (1 + x | g1), data = d, vfixed = list(c(v1, r, v2)), sparse = c(1000, 0.02))
out$dense <- cand(fd, q, p, P)
# the intercept-only control: 80 sparse intercepts, variance 0.2
fi <- coxme(Surv(time, status) ~ x + (1 | g1), data = d, vfixed = 0.2, eps = 1e-13, iter.max = 200)
out$intercept <- cand(fi, 80, 1, diag(1 / 0.2, 80))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
