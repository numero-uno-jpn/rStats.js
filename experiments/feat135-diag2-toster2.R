# 1.35.0 diagnosis, agreement and power, part 2 (experiments/feat135-diag2-log.md): TOSTER's boot_t_TOST, the order of
# its random draws. Candidates written here (own code): per replicate sample(x, replace = TRUE) then sample(y, ...)
# (two samples), sample of the differences (paired), sample(x) (one sample); the means of the resamples are compared
# with the boot$raw of TOSTER's result from the same seed.
suppressPackageStartupMessages(library(TOSTER))
p <- function(...) cat(..., "\n")
f <- function(v) paste(sprintf("%.17g", v), collapse = " ")
x <- c(5.1, 4.9, 5.6, 5.8, 6.0, 5.4, 5.2, 6.1)
y <- c(5.3, 5.0, 5.5, 5.7, 5.9, 5.2, 4.8, 5.6, 5.0)
B <- 12
set.seed(3); r <- suppressMessages(boot_t_TOST(x, y, eqb = 0.5, R = B))
p("two raw", f(r$boot$raw)); p("two SMD", f(r$boot$SMD)); p("next", f(runif(1)))
set.seed(3); cand <- replicate(B, { xb <- sample(x, replace = TRUE); yb <- sample(y, replace = TRUE); mean(xb) - mean(yb) })
p("candA", f(cand)); p("next", f(runif(1)))
set.seed(3); xs <- replicate(B, mean(sample(x, replace = TRUE))); ys <- replicate(B, mean(sample(y, replace = TRUE)))
p("candB", f(xs - ys))
# null-shifted (Efron and Tibshirani 16.2): x - mean(x) + mean(z), y - mean(y) + mean(z)
z <- c(x, y); xt <- x - mean(x) + mean(z); yt <- y - mean(y) + mean(z)
set.seed(3); candC <- replicate(B, { xb <- sample(xt, replace = TRUE); yb <- sample(yt, replace = TRUE); mean(xb) - mean(yb) })
p("candC", f(candC))
yp <- y[1:8]
set.seed(3); r <- suppressMessages(boot_t_TOST(x, yp, paired = TRUE, eqb = 0.5, R = B))
p("paired raw", f(r$boot$raw)); p("paired SMD", f(r$boot$SMD)); p("next", f(runif(1)))
set.seed(3); d <- x - yp; candP <- replicate(B, mean(sample(d, replace = TRUE))); p("candP", f(candP))
set.seed(3); candP2 <- replicate(B, { i <- sample(length(x), replace = TRUE); mean(x[i]) - mean(yp[i]) }); p("candP2", f(candP2))
set.seed(3); r <- suppressMessages(boot_t_TOST(x, eqb = c(5, 6), R = B))
p("one raw", f(r$boot$raw)); p("one SMD", f(r$boot$SMD)); p("next", f(runif(1)))
set.seed(3); candO <- replicate(B, mean(sample(x, replace = TRUE))); p("candO", f(candO))
