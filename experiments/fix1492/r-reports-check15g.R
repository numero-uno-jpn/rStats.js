# R123 again: QE of metafor for models without an intercept, ordinary data
suppressPackageStartupMessages(library(metafor)); cat("metafor", as.character(packageVersion("metafor")), "\n")
set.seed(1); v <- c(.1, .2, .1, .3, .1, .2); x <- c(1, 3, 2, 5, 4, 7); q <- c(1, 0, 2, 1, 0, 3); s <- c(.2, .5, .4, .9, 1.1, 1)
one <- function(tag, y, M, ic) { r <- rma(y, v, mods = M, intercept = ic, method = "EE"); X <- r$X; cat(tag, "| QE", r$QE, "QEp", r$QEp, "k - p", r$k - r$p, "| residual sum", sum((y - X %*% r$beta)^2 / v), "\n") }
one("intercept, x      ", s, cbind(x), TRUE); one("no intercept, x   ", s, cbind(x), FALSE); one("no intercept, x, q", s, cbind(x, q), FALSE)
one("no intercept, two groups", s, cbind(a = c(1,1,1,0,0,0), b = c(0,0,0,1,1,1)), FALSE)
one("no intercept, x, y = 0.5", rep(.5, 6), cbind(x), FALSE)
for (e in c(1e-6, 1e-4, 1e-2, .1)) one(paste("no intercept, x, one y +", e), rep(.5, 6) + c(0, 0, 0, 0, 0, e), cbind(x), FALSE)
