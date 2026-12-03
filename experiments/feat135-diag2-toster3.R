# 1.35.0 diagnosis, agreement and power, part 2 (experiments/feat135-diag2-log.md): boot_t_TOST's draws, continued.
# Own candidates: the resamples drawn as one matrix (row or column means), and the number of uniforms consumed (the
# position of the next runif() after the call in the stream of set.seed(3)).
suppressPackageStartupMessages(library(TOSTER))
p <- function(...) cat(..., "\n")
f <- function(v) paste(sprintf("%.17g", v), collapse = " ")
x <- c(5.1, 4.9, 5.6, 5.8, 6.0, 5.4, 5.2, 6.1)
y <- c(5.3, 5.0, 5.5, 5.7, 5.9, 5.2, 4.8, 5.6, 5.0)
B <- 12
set.seed(3); u <- runif(2000)
p("position of two next", which(abs(u - 0.99709923029877245) < 1e-15))
p("position of one next", which(abs(u - 0.32435824838466942) < 1e-15))
set.seed(3); M <- matrix(sample(x, 8 * B, replace = TRUE), nrow = B); p("one rowmeans", f(rowMeans(M)))
set.seed(3); M <- matrix(sample(x, 8 * B, replace = TRUE), ncol = B); p("one colmeans", f(colMeans(M)))
set.seed(3); i <- replicate(B, sample(8, replace = TRUE)); p("one idx colmeans", f(colMeans(matrix(x[i], 8))))
set.seed(3); r <- suppressMessages(boot_t_TOST(x, eqb = c(5, 6), R = B)); p("one raw", f(r$boot$raw))
p("one raw sorted", f(sort(r$boot$raw)))
set.seed(3); candO <- replicate(B, mean(sample(x, replace = TRUE))); p("candO sorted", f(sort(candO)))
# two samples: draws per replicate of y first, then x; or of the pooled data
set.seed(3); c1 <- replicate(B, { yb <- sample(y, replace = TRUE); xb <- sample(x, replace = TRUE); mean(xb) - mean(yb) }); p("two y first", f(c1))
set.seed(3); r <- suppressMessages(boot_t_TOST(x, y, eqb = 0.5, R = B)); p("two raw", f(r$boot$raw))
p("two raw sorted", f(sort(r$boot$raw)))
set.seed(3); cA <- replicate(B, { xb <- sample(x, replace = TRUE); yb <- sample(y, replace = TRUE); mean(xb) - mean(yb) }); p("candA sorted", f(sort(cA)))
