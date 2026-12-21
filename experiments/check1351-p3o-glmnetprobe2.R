# 1.35.1 P3 (p3o): after glmnetprobe1 (whose tryCatch stopped at the warnings): what glmnet returns where pmax is
# exceeded at the 1st, 2nd or a later lambda, and where dfmax is exceeded before and after the 5th lambda. Public calls.
# Run: cat experiments/check1351-p3o-glmnetprobe2.R | Rscript --vanilla -   (x86_64 R, rstats-oracle-amd64:4.6.2)
suppressPackageStartupMessages(library(glmnet))
set.seed(1)
n <- 20; x <- matrix(rnorm(n * 3), n, 3); y <- drop(x %*% c(1, -0.5, 0.25)) + rnorm(n)
p <- function(...) cat(..., "\n")
f17 <- function(v) paste(format(v, digits = 17), collapse = " ")
run <- function(label, ...) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({
    f <- glmnet(x, y, ...)
    paste("lambda", length(f$lambda), f17(f$lambda), "df", paste(f$df, collapse = " "), "beta", f17(as.matrix(f$beta)), "a0", f17(f$a0))
  }, warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") }), error = function(e) paste("error", conditionMessage(e)))
  p(label, r, "| warnings:", paste(w, collapse = " / "))
}
run("given pmax 1 (1st)", control = list(pmax = 1), lambda = c(0.01, 0.005))
run("given pmax 2 (1st)", control = list(pmax = 2), lambda = c(0.01, 0.005))
run("given pmax 1 (2nd)", control = list(pmax = 1), lambda = c(0.7, 0.01, 0.005))
run("auto pmax 1", control = list(pmax = 1))
run("auto pmax 2", control = list(pmax = 2))
run("auto dfmax 1", control = list(dfmax = 1))
run("auto dfmax 0", control = list(dfmax = 0))
run("given 6 dfmax 1", control = list(dfmax = 1), lambda = c(0.9, 0.7, 0.5, 0.3, 0.1, 0.05))
run("given 6 dfmax 1 pmax 1", control = list(dfmax = 1, pmax = 1), lambda = c(0.9, 0.7, 0.5, 0.3, 0.1, 0.05))
run("auto nlambda 2 pmax 1", nlambda = 2, control = list(pmax = 1))
run("auto nlambda 4", nlambda = 4)
