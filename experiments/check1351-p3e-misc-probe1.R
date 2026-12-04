# 1.35.1 P3e: probe 1 of the sorting of fuzz1351-distributions-misc (experiments/check1351-p3a-log.md section 12).
# Run: Rscript --vanilla - < experiments/check1351-p3e-misc-probe1.R. Public calls only.
suppressPackageStartupMessages(library(mvtnorm))
show <- function(label, expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  cat(label, ":", if (is.numeric(v)) paste(sprintf("%.17g", v), collapse = " ") else paste(format(v), collapse = " | "), if (length(w)) paste0("  [warning: ", paste(unique(w), collapse = "; "), "]"), "\n")
}
show("pmvnorm(c(0, 0), c(1, 1)) (no corr, sigma)", as.numeric(pmvnorm(c(0, 0), c(1, 1))))
show("pnorm(1) - pnorm(0) squared", (pnorm(1) - pnorm(0))^2)
show("pmvt(c(-1, -1), c(1, 2), df = 0, corr = diag(2))", as.numeric(pmvt(c(-1, -1), c(1, 2), df = 0, corr = diag(2))))
show("pmvnorm(c(-1, -1), c(1, 2), corr = diag(2))", as.numeric(pmvnorm(c(-1, -1), c(1, 2), corr = diag(2))))
show("qmvt(0.9, df = 0, corr = diag(2))$quantile", qmvt(0.9, df = 0, corr = diag(2))$quantile)
show("qmvnorm(0.9, corr = diag(2))$quantile", qmvnorm(0.9, corr = diag(2))$quantile)
show("pmvt(c(-1, -1), c(1, 2), df = -1, corr = diag(2))", as.numeric(pmvt(c(-1, -1), c(1, 2), df = -1, corr = diag(2))))
show("pmvt(c(-1, -1), c(1, 2), df = NaN, corr = diag(2))", as.numeric(pmvt(c(-1, -1), c(1, 2), df = NaN, corr = diag(2))))
C3 <- matrix(0.5, 3, 3); diag(C3) <- 1
for (mp in c(0, 0.5, -1, 1, 100)) { set.seed(1); show(sprintf("pmvnorm 3-d equi maxpts %g: value, error", mp), { v <- pmvnorm(c(-1, -1, -1), c(1, 1, 1), corr = C3, algorithm = GenzBretz(maxpts = mp)); c(v, attr(v, "error")) }) }
show("qsmirnov(c(-0.1, 1.5, NaN), c(5, 7))", qsmirnov(c(-0.1, 1.5, NaN), c(5, 7)))
z <- c(0, 0, -1, 3, -0, -1, -0, 1, -2, 0, 0, -1, 1, -1, 0, -1, -0, 1, 2, -0, 2, -0, 1, -0, -1, 0, 1, 1, -0, -2, -0, -0, -0, -1, -1, -2, 1, -0, 1, 1, -1, 0, -2, 0, 1, -1, -0, -1, 1, -0, 2, -1, 0, -1, -1, 1, -1, -0, -2, 1, -1, 0, -1, -0, 0, 1, 1, -2, 1, 1, 1, -2, 2, -1, -2, -0, 2, 0, -1, -0, -1, -0, 1, -1, -1, 1, -1, 1, -1, -1, -0, -1, 2, -1, 1, 1, 1, 1, 0, -2, -1, -0, -0)
show("psmirnov(1, c(72, 31), z = z, lower.tail = FALSE) (P(D >= 1))", psmirnov(1, c(72, 31), z = z, lower.tail = FALSE))
show("psmirnov(1, c(72, 31), z = z, log.p = TRUE)", psmirnov(1, c(72, 31), z = z, log.p = TRUE))
show("psmirnov(c(0.055, 0.039), c(60, 1), lower.tail = TRUE) (P(D < q))", psmirnov(c(0.055, 0.039), c(60, 1)))
