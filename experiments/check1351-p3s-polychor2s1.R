# 1.35.1 P3s probe: polychor's two-step estimate (polycor, default options) on three strongly associated tables of
# fuzz1351-tests-htestA2 (cases 950, 952, 953), against the likelihood in rho at the thresholds of the margins computed
# here (mvtnorm's pmvnorm for the cells; optimize with a tight tolerance on [-1, 1]); the negative log-likelihood at
# polycor's rho and at rStats.js's. Public calls only.
suppressPackageStartupMessages({ library(polycor); library(mvtnorm) })
negll <- function(tab, rho) {
  r <- nrow(tab); c <- ncol(tab)
  rc <- c(-Inf, qnorm(cumsum(rowSums(tab))[-r] / sum(tab)), Inf); cc <- c(-Inf, qnorm(cumsum(colSums(tab))[-c] / sum(tab)), Inf)
  S <- matrix(c(1, rho, rho, 1), 2); ll <- 0
  for (i in seq_len(r)) for (j in seq_len(c)) if (tab[i, j] > 0)
    ll <- ll + tab[i, j] * log(pmvnorm(lower = c(rc[i], cc[j]), upper = c(rc[i + 1], cc[j + 1]), corr = S, algorithm = Miwa(steps = 4096)))
  -ll
}
x950 <- c(3,1,2,2,1,3,3,4,3,3,3,3,3,3,3,2,2,3,3,3,3,3,3,3,3,4,3,3,2,3)
tabs <- list("950" = NULL, "952" = matrix(c(0, 33, 2, 7, 18, 0), 2, byrow = TRUE), "953" = matrix(c(12, 17, 0, 1), 2, byrow = TRUE))
mine <- c("950" = -0.9993107402762106, "952" = -0.9946748873745657, "953" = 0.9754325337117489)
tabs[["950"]] <- table(x950, c(rep(1, 1), 2, rep(1, 28)))
for (k in c("950", "952", "953")) {
  tab <- matrix(as.vector(tabs[[k]]), nrow(tabs[[k]]))
  p <- polychor(tab)
  o <- optimize(function(r) negll(tab, r), c(-0.99999, 0.99999), tol = 1e-12)
  cat(k, "polycor", sprintf("%.15f", p), "negll", sprintf("%.15f", negll(tab, p)), "| rStats.js", sprintf("%.15f", mine[[k]]), "negll", sprintf("%.15f", negll(tab, mine[[k]])), "| optimize", sprintf("%.15f", o$minimum), sprintf("%.15f", o$objective), "\n")
}
