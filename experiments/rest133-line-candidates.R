# 1.33.0 experiment 4c: candidate rule for line(), written from the help page (thirds by q1, q2 at p = 1/3, 2/3 of the
# form (x[j1] + x[j2]) / 2, j1 = floor(p (n - 1)), j2 = ceiling(p (n - 1)); left = x <= q1, right = x >= q2; medians in
# the groups; the slope from the two groups' medians) with variants for the indexing (0- or 1-based), the intercept
# (median of y - b x, or the mean of the three groups' intercepts) and the polishing step. Compared with line().
suppressPackageStartupMessages(library(jsonlite))
cand <- function(x, y, iter = 1, base = 1, icpt = "median", mid = TRUE) {
  ok <- is.finite(x) & is.finite(y); x <- x[ok]; y <- y[ok]
  n <- length(x); xs <- sort(x)
  q <- function(p) { j1 <- floor(p * (n - 1)); j2 <- ceiling(p * (n - 1)); (xs[j1 + base] + xs[j2 + base]) / 2 }
  q1 <- q(1 / 3); q2 <- q(2 / 3)
  L <- x <= q1; R <- x >= q2; M <- !L & !R
  xL <- median(x[L]); xR <- median(x[R])
  b <- (median(y[R]) - median(y[L])) / (xR - xL)
  ic <- function(b) {
    if (icpt == "median") median(y - b * x)
    else { xM <- median(x[M]); (median(y[L]) + median(y[M]) + median(y[R]) - b * (xL + xM + xR)) / 3 }
  }
  a <- ic(b)
  if (iter > 1) for (k in 2:iter) {
    r <- y - a - b * x
    b <- b + (median(r[R]) - median(r[L])) / (xR - xL)
    a <- ic(b)
  }
  c(a, b, sum(L), sum(R), q1, q2)
}
out <- list(version = R.version.string)
cmp <- list()
datasets <- list(cars = list(cars[[1]], cars[[2]]))
for (n in 2:14) {
  x <- 1:n
  y <- c(2, 5, 3, 8, 7, 12, 9, 15, 14, 20, 18, 25, 22, 30)[1:n]
  datasets[[paste0("n", n)]] <- list(x, y)
}
datasets$unsorted <- list(c(7, 2, 9, 4, 1, 12, 5, 3, 8, 10, 6, 11), c(5, 1, 8, 3, 2, 11, 4, 2, 7, 9, 5, 10) + c(0.2, -0.1, 0.3, 0.1, -0.2, 0.4, 0, -0.3, 0.1, 0.2, -0.1, 0))
datasets$ties <- list(c(1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4), c(1, 2, 3, 2, 4, 3, 5, 4, 6, 6, 5, 8))
datasets$ties_heavy <- list(c(1, 1, 1, 1, 1, 1, 1, 2, 3, 4), c(1, 2, 3, 4, 5, 6, 7, 9, 8, 12))
datasets$AS <- list(c(-4:3, 12), 3 * c(rep(0, 6), -5, 5, 1))
set.seed(2); xl <- runif(1001); yl <- 2 * xl + rnorm(1001, sd = 0.2)
datasets$large <- list(xl, yl)
for (nm in names(datasets)) {
  d <- datasets[[nm]]
  r <- list(R = lapply(1:4, function(it) { v <- tryCatch(as.vector(line(d[[1]], d[[2]], iter = it)$coefficients), error = function(e) conditionMessage(e)); v }))
  for (base in 0:1) for (icp in c("median", "mean3")) for (it in 1:4) {
    r[[paste0("c_b", base, "_", icp, "_it", it)]] <- tryCatch(cand(d[[1]], d[[2]], it, base, icp), error = function(e) conditionMessage(e))
  }
  cmp[[nm]] <- r
}
out$cmp <- cmp
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
