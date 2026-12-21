# 1.35.1 P3 (p3c): probe 1 of fuzz1351-distributions-random (experiments/check1351-p3a-log.md section 6): which
# probabilities rmultinom passes to its binomial draws, by drawing them one by one after the same seed. Run:
# Rscript --vanilla - < experiments/check1351-p3c-random-probe1.R. Public calls only.
p <- function(label, v) cat(label, ":", sprintf("%.17g", v), "\n")
LEC <- "L'Ecuyer-CMRG"
for (cs in list(list(s = 570449950, kind = LEC, size = 63420), list(s = 1123711586, kind = "Mersenne-Twister", size = 9006))) {
  set.seed(cs$s, kind = cs$kind)
  x <- rmultinom(1, cs$size, c(1, 1, 1))
  p(paste("rmultinom", cs$s), x)
  pr <- c(1, 1, 1) / 3
  for (p2 in c(pr[2] / (1 - pr[1]), 0.5, 0.49999999999999994, 0.50000000000000011)) {
    set.seed(cs$s, kind = cs$kind)
    a <- rbinom(1, cs$size, pr[1])
    b <- rbinom(1, cs$size - a, p2)
    p(sprintf("rbinom chain with p2 = %.17g", p2), c(a, b, cs$size - a - b))
  }
}
p("1/3, 1 - 1/3, (1/3)/(1 - 1/3)", c(1 / 3, 1 - 1 / 3, (1 / 3) / (1 - 1 / 3)))
RNGkind("default", "default", "default")
