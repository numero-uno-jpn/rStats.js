# 1.35.1 P3 (p3r): cv.glmnet's nzero of a multinomial fit against the full fit's dfmat (per class), on 5 classes with
# varied patterns (ungrouped; grouped with and without an intercept), and what predict(type = "nonzero") returns.
# Hypothesis from check1351-p3r-glmnetnzero1.txt: ungrouped, the median over the classes of dfmat; grouped, df plus 1
# with an intercept. Public calls only; run as cat <this> | Rscript --vanilla -.
suppressPackageStartupMessages({ library(glmnet) })
reset <- function() invisible(glmnet.control(factory = TRUE))
set.seed(11)
n <- 100
x <- matrix(round(rnorm(n * 6), 3), n, 6)
cls <- c("a", "b", "c", "d", "e")
eta <- cbind(0, 1.2 * x[, 1], -0.8 * x[, 2] + 0.5 * x[, 3], 0.3 * x[, 4], 1.5 * x[, 1] - x[, 5])
ym <- cls[apply(eta + matrix(rlogis(n * 5), n, 5), 1, which.max)]
fold <- rep(1:5, length.out = n)
lam <- c(0.3, 0.15, 0.08, 0.05, 0.03, 0.02, 0.01, 0.005)
ctl <- list(thresh = 1e-14)
for (v in list(list(tm = "ungrouped", int = TRUE), list(tm = "ungrouped", int = FALSE), list(tm = "grouped", int = TRUE), list(tm = "grouped", int = FALSE))) {
  reset(); f <- glmnet(x, ym, family = "multinomial", lambda = lam, type.multinomial = v$tm, intercept = v$int, control = ctl)
  reset(); cv <- cv.glmnet(x, ym, family = "multinomial", foldid = fold, lambda = lam, type.multinomial = v$tm, intercept = v$int, control = ctl)
  cat("==", v$tm, "intercept", v$int, "\n")
  cat("fit$df:", f$df, "\n")
  cat("dfmat:\n"); print(unname(f$dfmat))
  cat("median over classes:", apply(f$dfmat, 2, median), "\n")
  cat("cv$nzero:", as.numeric(cv$nzero), "\n")
  nz <- predict(f, type = "nonzero")
  cat("predict nonzero: class", class(nz), "length", length(nz), "\n")
  str(nz[1:min(3, length(nz))])
}
