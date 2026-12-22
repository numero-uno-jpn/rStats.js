suppressPackageStartupMessages(library(metafor))
options(digits = 15)
# column pairs: each row of pts is a pair; run one rma.mv per pair set so G has the 2 distances
pairs <- list(c(0,0,0,10), c(0,0,0,30), c(0,0,0,60), c(0,0,0,89), c(0,45,0,46), c(10,45,11,45), c(0,45,90,45),
              c(0,10,20,10), c(0,60,60,60), c(0,0,90,0), c(0,0,120,0), c(0,0,170,0), c(0,0,179,0), c(0,0,60,60), c(0,0,150,30), c(0,0,175,5))
for (p in pairs) {
  dat <- data.frame(one = 1, yi = c(0.1, 0.4), vi = c(0.05, 0.06), lon = c(p[1], p[3]), lat = c(p[2], p[4]))
  f <- rma.mv(yi, vi, random = ~ lon + lat | one, struct = "SPEXP", data = dat, dist = "gcd", rho = 5000, tau2 = 1, sigma2 = NULL)
  cat(p, " ", -5000 * log(f$G[1, 2]), "\n")
}
