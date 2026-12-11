# 1.44.0 stage 1, probe 4: wp.correlation under the null (r = rho0), to separate how its critical value is set
suppressPackageStartupMessages(library(WebPower))
f <- function(...) sprintf("%.15g", wp.correlation(...)$power)
for (n in c(5, 10, 20, 50, 200, 1000)) cat("n", n, "two", f(n = n, r = 0), "gt", f(n = n, r = 0, alternative = "greater"),
  "rho.5 two", f(n = n, r = 0.5, rho0 = 0.5), "rho.5 gt", f(n = n, r = 0.5, rho0 = 0.5, alternative = "greater"),
  "p2 two", f(n = n + 2, r = 0, p = 2), "\n")
for (n in c(10, 50)) for (r in c(0.1, 0.3, 0.6)) cat("n", n, "r", r, "gt", f(n = n, r = r, alternative = "greater"),
  "two", f(n = n, r = r), "rho0 .2 gt", f(n = n, r = r, rho0 = 0.2, alternative = "greater"), "\n")
