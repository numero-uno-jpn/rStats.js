# B3 item 1: the profile limits of rStats.js for the weighted fit fw of 02 checked by refits in R (lme4 fits weights
# and offsets correctly; its own profile of a weighted fit gave NA and narrow limits for the fixed effects)
suppressPackageStartupMessages(library(lme4))
d <- data.frame(
  y = c(9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2, 9.1, 9.9, 10.8, 12.2),
  x = c(1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 4, 4, 4, 4),
  A = c("p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "q", "p"),
  w = c(1, 2, 0.5, 1, 3, 1, 2, 1, 1, 0.25, 1, 4, 2, 1, 1, 0.5),
  g = c(rep(c("a", "b", "c", "d"), each = 3), "a", "b", "c", "d")
)
d$xq <- d$x * (d$A == "q")
full <- lmer(y ~ x * A + (1 | g), d, weights = w, REML = FALSE)
dev0 <- deviance(full)
# rStats.js's limits for x: -0.783868820326308 and 0.700993921766111; for x:Aq: -1.29588227396298, 1.06798710254649
for (b in c(-0.783868820326308, 0.700993921766111)) {
  f <- lmer(y ~ A + xq + (1 | g), d, weights = w, offset = b * x, REML = FALSE)
  cat("x", b, "deviance difference", sprintf("%.10f", deviance(f) - dev0), "\n")
}
for (b in c(-1.29588227396298, 1.06798710254649)) {
  f <- lmer(y ~ x + A + (1 | g), d, weights = w, offset = b * xq, REML = FALSE)
  cat("x:Aq", b, "deviance difference", sprintf("%.10f", deviance(f) - dev0), "\n")
}
cat("qchisq(0.95, 1)", sprintf("%.10f", qchisq(0.95, 1)), "\n")
