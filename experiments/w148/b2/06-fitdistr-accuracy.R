suppressPackageStartupMessages(library(MASS))
set.seed(20261222)
d1 <- list(controls = round(rnorm(40), 2), cases = round(rnorm(30, 1.2, 1.3), 2))
d3 <- list(controls = round(rnorm(25), 1), cases = round(rnorm(12, 0.8), 1))
p1 <- list(controls = round(rgamma(30, 3, 1), 2) + 0.1, cases = round(rgamma(25, 4.5, 1), 2) + 0.1)
for (x in list(p1$controls, p1$cases)) {
  f <- suppressWarnings(fitdistr(x, "logistic"))
  nll <- function(p) -sum(dlogis(x, p[1], exp(p[2]), log = TRUE))
  o <- optim(c(f$estimate[1], log(f$estimate[2])), nll, method = "BFGS", control = list(reltol = 1e-15, maxit = 2000))
  cat("fitdistr", format(f$estimate, digits = 12), format(f$loglik, digits = 14), "\n")
  cat("tight   ", format(c(o$par[1], exp(o$par[2])), digits = 12), format(-o$value, digits = 14), "\n")
}
