# Issue 15, third round: R107 (message of a matrix that rounding made indefinite), R109 (the degrees of freedom behind the interval),
# R111 (a supplementary twin), R114 (fixedBreaks), R124 (weights times 10), R125 (units)
options(warn = 1); ver <- function(p) cat(p, as.character(packageVersion(p)), "
")
suppressPackageStartupMessages(library(mvtnorm)); ver("mvtnorm"); m <- function(d) { a <- round(0.6637465183, d); b <- round(-0.4522670169, d); c <- round(0.3668996929, d); matrix(c(1, a, b, a, 1, c, b, c, 1), 3) }
for (d in c(10, 6, 3)) { set.seed(1); p <- pmvt(rep(-2.5, 3), rep(2.5, 3), df = 17, corr = m(d)); cat("digits", d, "smallest eigenvalue", min(eigen(m(d))$values), "p", c(p), "error", attr(p, "error"), "msg", attr(p, "msg"), "\n") }
suppressPackageStartupMessages(library(qcc)); ver("qcc"); set.seed(1); z <- matrix(rnorm(100), 25); q <- qcc(z, type = "xbar", plot = FALSE); r <- process.capability(q, spec.limits = c(-4, 4), target = 2 * q$std.dev + q$center, print = FALSE)$indices["Cpm", ]
for (k in 1:2) { nu <- 100 * 5^k / 9; cat("Cpm", r, "| limits with df", nu, ":", r[1] * sqrt(qchisq(c(.025, .975), nu) / nu), "\n") }
suppressPackageStartupMessages(library(ca)); ver("ca"); D <- data.frame(a = factor(c(1,1,2,2,3,3,1,2,3,1)), b = factor(c(1,2,1,2,2,1,1,1,2,2))); D$s <- D$a; f <- mjca(D, supcol = 3, lambda = "indicator"); print(f$levelnames); cat("sv", f$sv, "\n"); print(f$colpcoord); print(f$colcoord)
suppressPackageStartupMessages(library(classInt)); ver("classInt"); v <- c(1, 2, 3, 4, 5); cat("n left out:", classIntervals(v, style = "fixed", fixedBreaks = c(0, 2.5, 6))$brks, "| n = 2:", classIntervals(v, 2, style = "fixed", fixedBreaks = c(0, 2.5, 6))$brks, "\n")
suppressPackageStartupMessages(library(interactions)); ver("interactions"); n <- 60; d <- data.frame(X = sin(1:n * 1.7), W = cos(1:n * 2.3)); d$Y <- with(d, 1 + X + .5 * W + .7 * X * W + sin(1:n * 5.1) / 3)
for (k in c(.05, 1, 10)) { d$wt <- rep(c(1, 3), length.out = n) * k; s <- sim_slopes(lm(Y ~ X * W, d, weights = wt), pred = X, modx = W, jnplot = FALSE); cat("weights times", k, "modx values", s$slopes[[1]], "slopes", s$slopes[["Est."]], "\n") }
suppressPackageStartupMessages(library(mcr)); ver("mcr"); x <- c(49,31,46,30,88,62,52,55); y <- c(44,34,43,38,91,65,52,60)
for (u in c(1, 10)) { p <- getCoefficients(suppressMessages(mcreg(x / u, y / u, method.reg = "PaBa", method.ci = "analytical"))); cat("unit 1 /", u, "slope", p["Slope", ], "intercept in the first unit", p["Intercept", ] * u, "\n") }
