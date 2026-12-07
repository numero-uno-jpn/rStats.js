# 1.35.1 P1 (experiments/check1351-p1-log.md), the second experiment on the two-sided futility boundary of
# gsdesign.normal (after check1351-power-gsd1.R): which stopping rule at the first look makes R's design reach its power
# 0.8? (A) stop for futility when Z1 < f1 (one-sided), (B) when |Z1| < f1 and count only the upper crossings (rStats.js),
# (C) when |Z1| < f1 and count the crossings of either side. Both designs of cases 23 and 55 of fuzz1351-tests-power, and
# clinfun's own designs of a grid of first looks (a smaller t1 moves more paths through the negative region).
suppressPackageStartupMessages({ library(mvtnorm); library(clinfun) })
M <- Miwa(steps = 4097)
P <- function(lo, hi, m, S) pmvnorm(lo, hi, mean = m, sigma = S, algorithm = M)[1]
rules <- function(t, e, f, theta) {
  m <- theta * sqrt(t); S <- matrix(c(1, sqrt(t[1]), sqrt(t[1]), 1), 2)
  first_up <- pnorm(e[1], m[1], lower.tail = FALSE); first_lo <- pnorm(-e[1], m[1])
  A <- first_up + P(c(f[1], e[2]), c(e[1], 1000), m, S)
  B <- first_up + P(c(f[1], e[2]), c(e[1], 1000), m, S) + P(c(-e[1], e[2]), c(-f[1], 1000), m, S)
  C <- B + first_lo + P(c(f[1], -1000), c(e[1], -e[2]), m, S) + P(c(-e[1], -1000), c(-f[1], -e[2]), m, S)
  c(A = A, B = B, C = C)
}
show <- function(label, t, e, f, theta) cat(sprintf("%-34s %s\n", label, paste(sprintf("%s %.7f", c("A", "B", "C"), rules(t, e, f, theta)), collapse = "  ")))
suppressWarnings({
  show("case 23 R", c(0.2, 1), c(3.6791526181362988, 1.6453670707498178), c(0.083179675434875033, 1), 2.826024)
  show("case 23 rStats.js", c(0.2, 1), c(3.6791524688540025, 1.6453670039887454), c(0.16959250224801914, 1), 2.669701153514194)
  show("case 55 R", c(0.15, 1), c(2.2228178153885039, 2.2228178153885039), c(0.14115766016494335, 1), 3.397510)
  show("case 55 rStats.js", c(0.15, 1), c(2.2227529030987836, 2.2227529030987836), c(0.2223098484793835, 1), 3.264954491973086)
  # clinfun's designs, delta 0.5, sd 1, r 1, two-sided 0.05, delta.eb 0.5, delta.fb 0: theta from n (n = 4 theta^2 / delta^2
  # for r = 1 with n the total, checked by f1 = e2 - theta (1 - sqrt(t1)))
  for (t1 in c(0.1, 0.2, 0.3, 0.5, 0.7)) {
    d <- gsdesign.normal(c(t1, 1), delta = 0.5, delta.eb = 0.5, delta.fb = 0, algorithm = M)
    th <- (d$effbdry[2] - d$futbdry[1]) / (1 - sqrt(t1))
    show(sprintf("clinfun t1 %.1f (n/theta^2 %.4f)", t1, d$sample.size / th^2), c(t1, 1), d$effbdry, d$futbdry, th)
  }
})
