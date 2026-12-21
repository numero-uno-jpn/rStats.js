# 1.35.1 P1 (experiments/check1351-p1-log.md): after the futility rule (check1351-power-gsd2.R) some designs of three or
# four looks at sig.level 0.01 still differ by 1e-3 to 5e-3 in the efficacy boundary (fuzz1351-tests-power cases 34,
# 61, 179). The type I error of R's and rStats.js's efficacy boundaries C t^(-delta.eb), by mvtnorm's Miwa algorithm
# and by its randomised default (GenzBretz, tolerance 1e-8 asked): P0(Z_k >= b_k for some k), corr sqrt(t_j / t_k);
# one-sided as given, two-sided twice the upper.
suppressPackageStartupMessages(library(mvtnorm))
alpha_of <- function(t, b, alg) {
  K <- length(t); S <- outer(t, t, function(a, c) sqrt(pmin(a, c) / pmax(a, c)))
  1 - pmvnorm(rep(-Inf, K), b, sigma = S, algorithm = alg)[1]
}
show <- function(label, t, b, two) {
  m <- alpha_of(t, b, Miwa(steps = 4097)); set.seed(1); g <- alpha_of(t, b, GenzBretz(maxpts = 1e7, abseps = 1e-8, releps = 0))
  k <- if (two) 2 else 1
  cat(sprintf("%-26s alpha Miwa %.8f  GenzBretz %.8f\n", label, k * m, k * g))
}
# case 34: ifrac (0.69, 0.78, 1), one-sided 0.01, delta.eb 0 (Pocock)
show("case 34 R", c(0.69, 0.78, 1), rep(2.561342091261529, 3), FALSE)
show("case 34 rStats.js", c(0.69, 0.78, 1), rep(2.5493347874895025, 3), FALSE)
# case 61: ifrac (0.24, 0.27, 0.8, 1), two-sided 0.01, Pocock
show("case 61 R", c(0.24, 0.27, 0.8, 1), rep(2.9067177514573594, 4), TRUE)
show("case 61 rStats.js", c(0.24, 0.27, 0.8, 1), rep(2.9157486132894372, 4), TRUE)
# case 179: ifrac (0.45, 0.79, 0.87, 1), two-sided 0.01, delta.eb 0.5: b_k = C t_k^-0.5, C = b_1 sqrt(0.45)
t <- c(0.45, 0.79, 0.87, 1)
show("case 179 R", t, 3.9518820678563964 * sqrt(0.45) * t^-0.5, TRUE)
show("case 179 rStats.js", t, 3.9394305730186097 * sqrt(0.45) * t^-0.5, TRUE)
