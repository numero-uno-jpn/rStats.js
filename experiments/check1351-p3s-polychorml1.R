# 1.35.1 P3s probe: polychor's ML estimate (polycor) against the maximum of the bivariate normal likelihood computed
# here (mvtnorm's pmvnorm for the cells, optimize/optim with tight tolerances), for the 2 x 2 table of
# fuzz1351-tests-htestA2 #25 and the 4 x 6 table of #13. Public calls only.
suppressPackageStartupMessages({ library(polycor); library(mvtnorm) })
cell_ll <- function(tab, rc, cc, rho) {
  S <- matrix(c(1, rho, rho, 1), 2); ll <- 0
  for (i in seq_len(nrow(tab))) for (j in seq_len(ncol(tab))) if (tab[i, j] > 0) {
    p <- pmvnorm(lower = c(rc[i], cc[j]), upper = c(rc[i + 1], cc[j + 1]), corr = S)
    ll <- ll + tab[i, j] * log(p)
  }
  ll
}
fit_ml <- function(tab) {
  r <- nrow(tab); c <- ncol(tab)
  rc0 <- qnorm(cumsum(rowSums(tab))[-r] / sum(tab)); cc0 <- qnorm(cumsum(colSums(tab))[-c] / sum(tab))
  f <- function(th) { rho <- tanh(th[1]); rc <- c(-Inf, th[2:r], Inf); cc <- c(-Inf, th[(r + 1):(r + c - 1)], Inf)
    if (is.unsorted(rc) || is.unsorted(cc)) return(1e10); -cell_ll(tab, rc, cc, rho) }
  o <- optim(c(0, rc0, cc0), f, method = "BFGS", control = list(reltol = 1e-15, maxit = 1000))
  o <- optim(o$par, f, method = "Nelder-Mead", control = list(reltol = 1e-15, maxit = 5000))
  o <- optim(o$par, f, method = "BFGS", control = list(reltol = 1e-15, maxit = 1000))
  list(rho = tanh(o$par[1]), negll = o$value)
}
t25 <- matrix(c(7, 17, 76, 50), 2, byrow = TRUE)
cat("#25 two-step", sprintf("%.10f", polychor(t25)), " ML", sprintf("%.10f", polychor(t25, ML = TRUE)), "\n")
m <- fit_ml(t25); cat("#25 own ML rho", sprintf("%.10f", m$rho), "negll", sprintf("%.10f", m$negll), "\n")
rc <- c(-Inf, qnorm(sum(t25[1, ]) / sum(t25)), Inf); cc <- c(-Inf, qnorm(sum(t25[, 1]) / sum(t25)), Inf)
for (rho in c(-0.4227527004091137, -0.4227598350634754)) cat("  negll at margins, rho", rho, sprintf("%.12f", -cell_ll(t25, rc, cc, rho)), "\n")
