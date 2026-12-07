# 1.35.1 P1 (third part): R aborted (segfault in mcr's mc.paba, "invalid permissions") on mcreg's row 28 of
# fuzz1351-tests-agree (PaBa, nested bootstrap 50 x 10, n of 2 to 5, offset 1e8 then the scale 1e300: values near
# 1.0e308, and 2^-20). One case per process (CASE from the environment). Public calls only.
suppressPackageStartupMessages(library(mcr))
case <- Sys.getenv("CASE")
set.seed(5)
n <- 4
x0 <- round(runif(n, 5, 50), 1)
x <- x0 + rnorm(n, 0, 0.05 * x0); y <- 0.5 + 1.05 * x0 + rnorm(n, 0, 0.05 * x0)
s <- switch(sub("-boot$", "", case), near308 = 1e300 * 2^-20, huge = 1e300, plain = 1)
o <- if (grepl("near308", case)) 1e8 else 0
x <- (x + o) * s; y <- (y + o) * s
ci <- if (case == "plain" || grepl("-boot$", case)) "nestedbootstrap" else "analytical"
r <- tryCatch({ m <- NULL; invisible(capture.output(m <- mcreg(x, y, method.ci = ci, nsamples = 50, nnested = 10, rng.seed = 1))); m@para }, error = function(e) conditionMessage(e))
cat(case, "\n"); print(r)
