# 1.35.1 P1 (experiments/check1351-p1-log.md), after check1351-pilot-paired1.R: rStats.js's powerPaired2x2 ignores
# tsmethod with strict = TRUE (minlike gives central's power, blaker the non-strict one). Which rule reproduces R's
# power: the number of discordant pairs M ~ Bin(n, pb + pc), the count X | M ~ Bin(M, pb / (pb + pc)), and the test
# of X | M with null p0 = OR / (1 + OR) by exactci's binom.exact (public) with the tsmethod:
#   S  (strict): reject where the two-sided p-value <= alpha, either direction
#   N1 (not strict): reject where p <= alpha and X / M is on the side of p0 that pb / (pb + pc) is on
#   N2 (not strict): reject where the one-sided p-value of that side <= alpha / 2
# Exact sums (no errbound), against powerPaired2x2(errbound = 0) and (errbound = 1e-12). Public calls only.
suppressPackageStartupMessages(library(exact2x2))
rules <- function(pb, pc, n, alpha, or, ts) {
  q <- pb + pc; pa <- pb / q; p0 <- or / (1 + or); up <- pa >= p0
  out <- c(S = 0, N1 = 0, N2 = 0)
  for (m in 0:n) {
    wm <- dbinom(m, n, q)
    if (m == 0) next
    for (x in 0:m) {
      w <- wm * dbinom(x, m, pa)
      p2 <- binom.exact(x, m, p = p0, tsmethod = ts)$p.value
      side <- if (up) x / m > p0 else x / m < p0
      one <- if (up) binom.exact(x, m, p = p0, alternative = "greater")$p.value else binom.exact(x, m, p = p0, alternative = "less")$p.value
      out <- out + w * c(p2 <= alpha, p2 <= alpha && side, one <= alpha / 2)
    }
  }
  out
}
for (cs in list(c(0.14, 0.33, 25, 0.01), c(0.05, 0.09, 25, 0.2), c(0.3, 0.1, 20, 0.05))) for (or in c(0.5, 1, 2)) for (ts in c("central", "minlike", "blaker")) {
  r <- rules(cs[1], cs[2], cs[3], cs[4], or, ts)
  pw <- function(st, e) powerPaired2x2(cs[1], cs[2], cs[3], sig.level = cs[4], strict = st, nullOddsRatio = or, errbound = e, tsmethod = ts)$power
  cat(sprintf("pb %.2f pc %.2f n %d a %.2f OR %.1f %-8s | S %.10f N1 %.10f N2 %.10f | R strict %.10f (e0 %.10f) not %.10f (e0 %.10f)\n",
    cs[1], cs[2], cs[3], cs[4], or, ts, r[["S"]], r[["N1"]], r[["N2"]], pw(TRUE, 1e-12), pw(TRUE, 0), pw(FALSE, 1e-12), pw(FALSE, 0)))
}
