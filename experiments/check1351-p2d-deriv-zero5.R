# 1.35.1 P2d: the threshold of numDeriv's zeroing on two coordinates: the first central difference of coordinate 1 is
# cc (the difference of the values 2e-4 cc), the later ones 1 (public calls; show.details)
suppressPackageStartupMessages(library(numDeriv))
pw <- function(cc) function(x) (if (abs(x[1] - 1) >= 0.99e-4) cc * (x[1] - 1) else x[1] - 1) + 2 * x[2]
for (cc in c(1e-15, 1e-16, 6e-17, 4e-17, 1e-17, 1e-19)) {
  cat("## cc", cc, "\n")
  g <- grad(pw(cc), c(1, 1), method.args = list(r = 4, show.details = TRUE))
  cat("result", sprintf("%.17g", g), "\n")
}
cat("## cc 1e-17 at x = (1e6, 1)\n")
pw6 <- function(x) (if (abs(x[1] - 1e6) >= 99) 1e-17 * (x[1] - 1e6) else x[1] - 1e6) + 2 * x[2]
g <- grad(pw6, c(1e6, 1), method.args = list(r = 4, show.details = TRUE))
cat("result", sprintf("%.17g", g), "\n")
