# 1.44.0 stage 2: wp.rmanova's power at non-integer degrees of freedom (nscor < 1): R's qf and the Poisson mixture of
# central beta tails against rStats.js (test/ssize144.test.ts, cases 4721 and 4723 of the fixture ssize144)
for (cs in list(c(2.8, 51.8, 1.75, 0.05), c(2.8, 51.8, 1.75, 0.01), c(4, 74, 2.5, 0.05))) {
  m <- cs[1]; n <- cs[2]; ncp <- cs[3]; a <- cs[4]
  q <- qf(a, m, n, lower.tail = FALSE)
  j <- 0:400
  mix <- sum(dpois(j, ncp / 2) * pbeta(n / (m * q + n), n / 2, m / 2 + j))
  mixLower <- 1 - sum(dpois(j, ncp / 2) * pbeta(m * q / (m * q + n), m / 2 + j, n / 2))
  cat(sprintf("df %g %g ncp %g alpha %g: qf %.17g central %.17g pnf %.17g mixture %.17g (from the lower tails %.17g)\n",
              m, n, ncp, a, q, pf(q, m, n, lower.tail = FALSE), pf(q, m, n, ncp, lower.tail = FALSE), mix, mixLower))
}
