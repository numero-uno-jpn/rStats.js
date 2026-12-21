# 1.35.1 P2d: numDeriv's grad where the first central difference is 0 or small and the later ones are not (public
# calls; show.details prints the Richardson table). Functions that differ outside and inside |x| < 0.99e-4.
suppressPackageStartupMessages(library(numDeriv))
pw <- function(cc) function(x) if (abs(x[1]) >= 0.99e-4) cc * x[1] else x[1]
sq <- function(x) if (abs(x[1]) >= 0.99e-4) x[1] * x[1] else x[1]
rosen <- function(x) 100 * (x[2] - x[1] * x[1]) * (x[2] - x[1] * x[1]) + (1 - x[1]) * (1 - x[1])
for (k in list(list("sq: 0 then 1", sq), list("pw 1e-21 then 1", pw(1e-21)), list("pw 1e-19 then 1", pw(1e-19)),
  list("pw 1e-30 then 1", pw(1e-30)))) {
  cat("##", k[[1]], "\n")
  g <- grad(k[[2]], 0, method.args = list(eps = 1e-4, d = 0, zero.tol = 2, r = 4, show.details = TRUE))
  cat("result", sprintf("%.17g", g), "\n")
}
cat("## rosen at (1, 1)\n")
g <- grad(rosen, c(1, 1), method.args = list(show.details = TRUE))
cat("result", sprintf("%.17g", g), "\n")
