# 1.35.1 P3 (p3c): probe 1 of the cases where R and rStats.js differ in whether they stop (the integrator's list of
# 2026-12-04; experiments/check1351-p3a-log.md section 5). Run: Rscript --vanilla - < experiments/check1351-p3c-errors-probe1.R.
# Public calls only.
suppressPackageStartupMessages({ library(mvtnorm); library(DescTools) })
show <- function(label, expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  cat(label, ":", if (is.numeric(v)) sprintf("%.17g", v) else paste(format(v), collapse = " | "), if (length(w)) paste0("  [warning: ", paste(unique(w), collapse = "; "), "]"), "\n")
}
# pmvnorm with both corr and sigma: which one it uses
S <- matrix(c(8.964036, -2.646097, -2.646097, 0.964324), 2)
C <- matrix(c(1, -0.9, -0.9, 1), 2)
set.seed(1); show("pmvnorm(c(5.167, 6.308), Inf, corr = C, sigma = S)", as.numeric(pmvnorm(c(5.167, 6.308), c(Inf, Inf), corr = C, sigma = S)))
set.seed(1); show("pmvnorm(c(5.167, 6.308), Inf, corr = C)", as.numeric(pmvnorm(c(5.167, 6.308), c(Inf, Inf), corr = C)))
set.seed(1); show("pmvnorm(c(5.167, 6.308), Inf, sigma = S)", as.numeric(pmvnorm(c(5.167, 6.308), c(Inf, Inf), sigma = S)))
set.seed(1); show("pmvnorm(c(-1, 0), c(1, 2), corr = diag(2), sigma = 4 * diag(2))", as.numeric(pmvnorm(c(-1, 0), c(1, 2), corr = diag(2), sigma = 4 * diag(2))))
set.seed(1); show("pmvnorm(c(-1, 0), c(1, 2), corr = diag(2))", as.numeric(pmvnorm(c(-1, 0), c(1, 2), corr = diag(2))))
set.seed(1); show("pmvnorm(c(-1, 0), c(1, 2), sigma = 4 * diag(2))", as.numeric(pmvnorm(c(-1, 0), c(1, 2), sigma = 4 * diag(2))))
# pmvnorm and pmvt in one dimension
show("pmvnorm(-1.711, 1.116, corr = matrix(1))", pmvnorm(-1.711, 1.116, corr = matrix(1)))
show("pmvnorm(-1.711, 1.116, sigma = matrix(1))", as.numeric(pmvnorm(-1.711, 1.116, sigma = matrix(1))))
show("pmvnorm(-1.711, 1.116)", as.numeric(pmvnorm(-1.711, 1.116)))
show("pmvt(-1.711, 1.116, df = 3, corr = matrix(1))", as.numeric(pmvt(-1.711, 1.116, df = 3, corr = matrix(1))))
show("pmvt(-Inf, 1, df = 0.343)", as.numeric(pmvt(-Inf, 1, df = 0.343)))
show("pmvt(c(-Inf, -Inf), c(1, 1), df = 2.5)", as.numeric(pmvt(c(-Inf, -Inf), c(1, 1), df = 2.5)))
# lower > upper
show("pmvnorm(c(1.047, 0.157), c(0.547, -0.343), corr = matrix(c(1, -1, -1, 1), 2))", pmvnorm(c(1.047, 0.157), c(0.547, -0.343), corr = matrix(c(1, -1, -1, 1), 2)))
show("pmvnorm(c(1, 0), c(0, 1))", pmvnorm(c(1, 0), c(0, 1)))
# pbirthday and qbirthday with classes 0 and below 1
show("pbirthday(25, classes = 0, coincident = 0.5)", pbirthday(25, classes = 0, coincident = 0.5))
show("pbirthday(25, classes = 0)", pbirthday(25, classes = 0))
show("pbirthday(c(1, 2, 25), classes = 0.5)", c(pbirthday(1, classes = 0.5), pbirthday(2, classes = 0.5), pbirthday(25, classes = 0.5)))
show("pbirthday(1, classes = 0)", pbirthday(1, classes = 0))
show("qbirthday(0.5, classes = 0)", qbirthday(0.5, classes = 0))
# medpolish with maxiter -1 and 0
m <- matrix(c(1, 5, 2, 8, 3, 3, 9, 1), 4)
show("medpolish(m, maxiter = -1) overall/row/col/residuals", { r <- medpolish(m, maxiter = -1, trace.iter = FALSE); c(r$overall, r$row, r$col, as.vector(r$residuals)) })
show("medpolish(m, maxiter = 0)", { r <- medpolish(m, maxiter = 0, trace.iter = FALSE); c(r$overall, r$row, r$col, as.vector(r$residuals)) })
show("medpolish(m, maxiter = 1)", { r <- medpolish(m, maxiter = 1, trace.iter = FALSE); c(r$overall, r$row, r$col, as.vector(r$residuals)) })
show("medpolish(m, maxiter = 3)", { r <- medpolish(m, maxiter = 3, trace.iter = FALSE); c(r$overall, r$row, r$col, as.vector(r$residuals)) })
# subset with select on a one-row frame and keep FALSE
d1 <- data.frame(x = 1, g = "w", h = "q")
show("subset(d1, FALSE, select = c(h, x))", { r <- subset(d1, FALSE, select = c("h", "x")); c(names(r), nrow(r)) })
show("subset(d1, NA, select = c(h, x))", { r <- subset(d1, NA, select = c("h", "x")); c(names(r), nrow(r)) })
# merge with by and by.x
x <- data.frame(k = c("v", "w", "w", "u"), v = c(NA, 1, 2, 3), s = c("q", "p", "p", "q"))
y <- data.frame(k = c("z", "v"), v = c(-0.2, -0.7), t = c("f", "f"))
show("merge(x, y, by = 'k', by.x = 'k')", { r <- merge(x, y, by = "k", by.x = "k"); c(names(r), unlist(r)) })
show("merge(x, y, by = 'k')", { r <- merge(x, y, by = "k"); c(names(r), unlist(r)) })
show("merge(x, y, by = 'k', by.y = 'k')", { r <- merge(x, y, by = "k", by.y = "k"); c(names(r), unlist(r)) })
show("merge(x, y, by = 'v', by.x = 'k')", { r <- merge(x, y, by = "v", by.x = "k"); c(names(r), unlist(r)) })
# DescTools with NA and Inf (na.rm FALSE, the default)
show("Skew(c(0, NA, 0, 3.8e294), method = 1)", Skew(c(0, NA, 0, 3.8146972656250002e+294), method = 1))
show("Skew(c(0, 1, 5), method = 1)", Skew(c(0, 1, 5), method = 1))
show("Skew(c(0, Inf, 5))", Skew(c(0, Inf, 5)))
show("Kurt(c(1, NA, 3, 4))", Kurt(c(1, NA, 3, 4)))
show("MeanAD(c(NA, 6e300, 1.2e301), center = 10)", MeanAD(c(NA, 6e300, 1.2e301), center = 10))
show("MeanAD(c(NA, 6, 12))", MeanAD(c(NA, 6, 12)))
show("Mode(c(1, 1, 2, NA))", Mode(c(1, 1, 2, NA)))
show("Mode(c(1, 1, 2, NA), na.rm = TRUE)", Mode(c(1, 1, 2, NA), na.rm = TRUE))
show("CoefVar(c(NA, 1.9e294, 3.8e294), unbiased = TRUE, na.rm = TRUE)", CoefVar(c(NA, 1.9073486328125001e+294, 3.8146972656250002e+294), unbiased = TRUE, na.rm = TRUE))
show("CoefVar(c(1, 2, 4))", CoefVar(c(1, 2, 4)))
show("CoefVar(c(1, NA, 4))", CoefVar(c(1, NA, 4)))
# prod of many values: intermediate overflow
set.seed(2); v <- c(rep(1e200, 3), rep(1e-200, 3)); show("prod(1e200 x3, 1e-200 x3)", prod(v))
show("prod(1e300, 1e300, 1e-300, 1e-300)", prod(c(1e300, 1e300, 1e-300, 1e-300)))
