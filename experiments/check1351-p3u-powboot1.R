# 1.35.1 P3u: the order of the bootstraps of power.roc.test with two curves and method "bootstrap" (which of var(r1),
# var(r2), cov(r1, r2) draws first), from the next uniform after the call and the power. Public calls only.
suppressPackageStartupMessages(library(pROC))
set.seed(7)
n <- 30
y <- rep(0:1, length.out = 2 * n)
p1 <- round(y * 1.2 + rnorm(2 * n), 2)
p2 <- round(0.6 * p1 + y * 0.5 + rnorm(2 * n, 0, 0.8), 2)
r1 <- roc(y, p1, quiet = TRUE); r2 <- roc(y, p2, quiet = TRUE)
set.seed(11); p <- power.roc.test(r1, r2, method = "bootstrap", boot.n = 50); cat("power", sprintf("%.15g", p$power), "next", sprintf("%.15g", runif(1)), "\n")
for (ord in list(c("v1", "v2", "c"), c("c", "v1", "v2"), c("v1", "c", "v2"), c("v2", "v1", "c"))) {
  set.seed(11)
  v <- list()
  for (k in ord) v[[k]] <- switch(k, v1 = var(r1, method = "bootstrap", boot.n = 50), v2 = var(r2, method = "bootstrap", boot.n = 50), c = cov(r1, r2, method = "bootstrap", boot.n = 50))
  cat(paste(ord, collapse = ","), "next", sprintf("%.15g", runif(1)), "v1", sprintf("%.15g", v$v1), "v2", sprintf("%.15g", v$v2), "c", sprintf("%.15g", v$c), "\n")
}
set.seed(11); cat("one var next", sprintf("%.15g", { var(r1, method = "bootstrap", boot.n = 50); runif(1) }), "\n")
set.seed(11); cat("one cov next", sprintf("%.15g", { cov(r1, r2, method = "bootstrap", boot.n = 50); runif(1) }), "\n")
