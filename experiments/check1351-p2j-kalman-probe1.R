# 1.35.1 P2j kalman probe 1: does R's L-BFGS-B keep its finite-difference steps inside the bounds when ndeps is large
# (StructTS of a nearly constant series with optim.control ndeps 2 stopped with "non-finite value supplied by optim"
# in the covering-array run, cases 287 and 323)? A function of one variable on [0, Inf) that is NaN below 0, its
# points printed.
pts <- numeric(0)
f <- function(p) { pts <<- c(pts, p); if (p < 0) NaN else (p - 1)^2 }
for (nd in c(1e-3, 0.5, 2)) {
  for (start in c(0.1, 1, 3)) {
    pts <- numeric(0)
    r <- tryCatch({ o <- optim(start, f, method = "L-BFGS-B", lower = 0, control = list(ndeps = nd)); paste("par", signif(o$par, 8), "code", o$convergence) },
      error = function(e) paste("error:", conditionMessage(e)))
    cat("ndeps", nd, "start", start, ":", r, "| points", paste(signif(head(pts, 8), 6), collapse = " "), "\n")
  }
}
# the same with parscale 0.5 (StructTS's case 287)
for (start in c(0.1, 1)) {
  pts <- numeric(0)
  r <- tryCatch({ o <- optim(start, f, method = "L-BFGS-B", lower = 0, control = list(ndeps = 2, parscale = 0.5)); paste("par", signif(o$par, 8)) },
    error = function(e) paste("error:", conditionMessage(e)))
  cat("parscale 0.5 ndeps 2 start", start, ":", r, "| points", paste(signif(head(pts, 8), 6), collapse = " "), "\n")
}
