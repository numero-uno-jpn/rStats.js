# 1.35.1 P2d: numDeriv's grad on a coordinate away from 0 (the step d |x|, not eps) whose first central difference is
# 0 or small and the later ones are not (public calls; show.details prints the Richardson table)
suppressPackageStartupMessages(library(numDeriv))
pw <- function(cc) function(x) if (abs(x[1] - 1) >= 0.99e-4) cc * (x[1] - 1) else x[1] - 1
for (k in list(list("x=1: 0 then 1", pw(0)), list("x=1: 1e-21 then 1", pw(1e-21)), list("x=1: 1e-19 then 1", pw(1e-19)),
  list("x=1: -1e-21 then 1", pw(-1e-21)), list("x=1: 9.9e-21 then 1", pw(9.9e-21)), list("x=1: 1.01e-20 then 1", pw(1.01e-20)))) {
  cat("##", k[[1]], "\n")
  g <- grad(k[[2]], 1, method.args = list(r = 4, show.details = TRUE))
  cat("result", sprintf("%.17g", g), "\n")
}
cat("## x=0 with zero.tol 0 and d 1: 0 then 1\n")
g <- grad(function(x) if (abs(x[1]) >= 0.99e-4) 0 * x[1] else x[1], 0, method.args = list(eps = 1e-4, zero.tol = 1e-300, d = 1, r = 4, show.details = TRUE))
cat("result", sprintf("%.17g", g), "\n")
