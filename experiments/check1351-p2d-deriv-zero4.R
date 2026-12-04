# 1.35.1 P2d: as check1351-p2d-deriv-zero3.R with two coordinates (x of length 1 may take numDeriv's path for a
# function applied to each element, its help's Details)
suppressPackageStartupMessages(library(numDeriv))
pw <- function(cc) function(x) (if (abs(x[1] - 1) >= 0.99e-4) cc * (x[1] - 1) else x[1] - 1) + 2 * x[2]
for (k in list(list("x=(1,1): 0 then 1", pw(0)), list("1e-21 then 1", pw(1e-21)), list("9.9e-21 then 1", pw(9.9e-21)),
  list("1.01e-20 then 1", pw(1.01e-20)), list("-1e-21 then 1", pw(-1e-21)))) {
  cat("##", k[[1]], "\n")
  g <- grad(k[[2]], c(1, 1), method.args = list(r = 4, show.details = TRUE))
  cat("result", sprintf("%.17g", g), "\n")
}
cat("## length 1, f of length 1 at 0 then 1 (x=1)\n")
g <- grad(pw(0), c(1, 5)[1], method.args = list(r = 4))
cat("result", sprintf("%.17g", g), "\n")
