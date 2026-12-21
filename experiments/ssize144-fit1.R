# 1.44.0 stage 1, candidates (my own formulas, base R only) for WebPower's correlation and rmanova values (probe 3)
cor_pow <- function(n, r, p = 0, rho0 = 0, alpha = 0.05, alt = "two.sided", corr = TRUE, sub = 3) {
  zr <- atanh(r) + if (corr) r / (2 * (n - 1)) else 0
  z0 <- atanh(rho0) + if (corr) rho0 / (2 * (n - 1)) else 0
  d <- (zr - z0) * sqrt(n - sub - p)
  if (alt == "two.sided") { q <- qnorm(1 - alpha / 2); pnorm(d - q) + pnorm(-d - q) }
  else if (alt == "greater") pnorm(d - qnorm(1 - alpha)) else pnorm(-d - qnorm(1 - alpha))
}
want <- c(0.57287310989345086, 0.69108537105887857, 7.517833584522231e-05, 0.55507837999038478, 0.30478721667570474, 0.33486477434320455, 0.33266546034247374, 0.38116655670202049)
for (corr in c(FALSE, TRUE)) {
  got <- c(cor_pow(50, .3, corr = corr), cor_pow(50, .3, alt = "greater", corr = corr), cor_pow(50, .3, alt = "less", corr = corr),
           cor_pow(50, .3, p = 2, corr = corr), cor_pow(50, .3, rho0 = .1, corr = corr), cor_pow(10, .5, corr = corr),
           cor_pow(50, .3, alpha = .01, corr = corr), cor_pow(50, .3, rho0 = .5, corr = corr))
  cat("corr", corr, ":", sprintf("%.3e", got / want - 1), "\n")
}
rm_pow <- function(n, ng, nm, f, ns, type, alpha = 0.05, v) {
  if (type == 0) { df1 <- ng - 1; df2 <- n - ng }
  else if (type == 1) { df1 <- (nm - 1) * ns; df2 <- (n - ng) * (nm - 1) * ns }
  else { df1 <- (ng - 1) * (nm - 1) * ns; df2 <- (n - ng) * (nm - 1) * ns }
  lam <- f^2 * n * v
  pf(qf(alpha, df1, df2, lower.tail = FALSE), df1, df2, lam, lower.tail = FALSE)
}
cases <- list(c(30, 3, 4, .36, 1, 0, .36704285852078289), c(30, 3, 4, .36, .7, 0, .26741666312569479),
  c(30, 3, 4, .36, 1, 1, .333925413697722), c(30, 3, 4, .36, .7, 1, .27572002573592536),
  c(30, 3, 4, .36, 1, 2, .2440345925028661), c(30, 3, 4, .36, .7, 2, .20313149556564583),
  c(30, 1, 4, .36, 1, 1, .33494978097674416), c(40, 2, 3, .25, 1, 0, .33793902899836947),
  c(40, 2, 3, .25, 1, 1, .26422598974358208))
for (cs in cases) {
  n <- cs[1]; ng <- cs[2]; nm <- cs[3]; f <- cs[4]; ns <- cs[5]; ty <- cs[6]
  vs <- c(one = 1, ns = ns, nm = nm, nmns = nm * ns, nm1ns = (nm - 1) * ns, nm1 = nm - 1)
  got <- sapply(vs, function(v) rm_pow(n, ng, nm, f, ns, ty, v = v))
  cat("type", ty, "ng", ng, "ns", ns, ":", paste(names(vs), sprintf("%.2e", got / cs[7] - 1)), "\n")
}
