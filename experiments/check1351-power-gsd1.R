# 1.35.1 P1 (experiments/check1351-p1-log.md): clinfun's gsdesign.normal with a futility boundary and an early first
# look differs from rStats.js by up to 10% in the sample size (fuzz1351-tests-power cases 23 and 55). The power of
# each design (R's and rStats.js's boundaries and drift), computed here with mvtnorm's deterministic Miwa algorithm:
# P(Z1 > e1) + P(f1 < Z1 < e1, Z2 > e2) (+ the lower crossings), Z_k ~ N(theta sqrt(t_k), 1), corr sqrt(t1 / t2).
# The drift of each design from its boundaries: f1 = e2 - theta (1 - sqrt(t1)) (delta.fb = 0), checked against n / theta^2.
suppressPackageStartupMessages(library(mvtnorm))
pw <- function(t, e, f, theta, two = TRUE) {
  m <- theta * sqrt(t)
  S <- matrix(c(1, sqrt(t[1] / t[2]), sqrt(t[1] / t[2]), 1), 2)
  up <- pnorm(e[1], m[1], lower.tail = FALSE) + pmvnorm(c(f[1], e[2]), c(e[1], Inf), mean = m, sigma = S, algorithm = Miwa(steps = 4097))[1]
  lo <- if (two) pnorm(-e[1], m[1]) + pmvnorm(c(-e[1], -Inf), c(-f[1], -e[2]), mean = m, sigma = S, algorithm = Miwa(steps = 4097))[1] else 0
  c(power = up + lo, typeI_nonbinding = 2 * (pnorm(e[1], lower.tail = FALSE) + pmvnorm(c(-Inf, e[2]), c(e[1], Inf), sigma = S, algorithm = Miwa(steps = 4097))[1]))
}
show <- function(label, t, e, f, n) {
  theta <- (e[2] - f[1]) / (1 - sqrt(t[1]))
  cat(sprintf("%-22s theta %.6f  n/theta^2 %.6f  power %.7f  typeI(two-sided, no futility) %.7f\n", label, theta, n / theta^2,
    pw(t, e, f, theta)[1], pw(t, e, f, theta)[2]))
}
# case 23: ifrac (0.2, 1), delta 1.35, sd 3, r 0.5, sig.level 0.1, delta.eb 0.5, delta.fb 0, power 0.8 (default)
show("case 23 R", c(0.2, 1), c(3.6791526181362988, 1.6453670707498178), c(0.083179675434875033, 1.6453670707498176), 177.4757574556179)
show("case 23 rStats.js", c(0.2, 1), c(3.6791524688540025, 1.6453670039887454), c(0.16959250224801914, 1.6453670039887454), 158.38453886833372)
# case 55: ifrac (0.15, 1), delta 0.79, sd 3, r 0.5, delta.eb 0, delta.fb 0, two-sided, sig.level 0.05
show("case 55 R", c(0.15, 1), c(2.2228178153885039, 2.2228178153885039), c(0.14115766016494335, 2.2228178153885039), 749.06995519794145)
show("case 55 rStats.js", c(0.15, 1), c(2.2227529030987836, 2.2227529030987836), c(0.2223098484793835, 2.2227529030987836), 691.759457304177)
