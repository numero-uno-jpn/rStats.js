# cs145-lib probe 2: the "invalid value accepted" claims of distributions, random numbers, special functions and
# descriptive statistics (A4), and the follow-ups of probe 1 (smooth.spline nknots, mvrnorm n, clmm nAGQ 100).
# Public calls only; the value and the warnings are printed.
suppressPackageStartupMessages({ library(MASS); library(ordinal); library(mvtnorm) })
tr <- function(label, e) {
  ws <- character(0)
  v <- tryCatch(withCallingHandlers(e, warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") }),
    error = function(err) list(err = paste("ERROR", conditionMessage(err))))
  out <- if (is.list(v) && !is.null(v$err)) v$err else paste(format(unlist(v), digits = 10), collapse = " ")
  cat(label, ":", out, if (length(ws)) paste("[warnings:", paste(unique(ws), collapse = "; "), "]"), "\n")
}
tr("weighted.mean w -1e-6", weighted.mean(c(1, 2, 3), c(-1e-6, 1, 1)))
tr("weighted.mean w -1", weighted.mean(c(1, 2, 3), c(-1, 1, 1)))
for (p in c(-1e-6, 1.000001)) {
  tr(paste("dnbinom prob", p), dnbinom(3, 5, prob = p)); tr(paste("pnbinom prob", p), pnbinom(3, 5, prob = p))
  tr(paste("qnbinom prob", p), qnbinom(0.5, 5, prob = p)); tr(paste("qgeom prob", p), qgeom(0.5, p))
  set.seed(1); tr(paste("rbinom prob", p), rbinom(3, 10, p)); set.seed(1); tr(paste("rgeom prob", p), rgeom(3, p))
  tr(paste("qsmirnov p", p), qsmirnov(p, c(5, 7)))
}
for (v in c(-1, 0.5)) {
  tr(paste("qhyper m", v), qhyper(0.5, v, 7, 8)); tr(paste("qhyper n", v), qhyper(0.5, 10, v, 8)); tr(paste("qhyper k", v), qhyper(0.5, 10, 7, v))
  tr(paste("qwilcox m", v), qwilcox(0.5, v, 6)); tr(paste("qwilcox n", v), qwilcox(0.5, 4, v))
}
tr("qhyper k 3.5", qhyper(0.5, 10, 7, 3.5))
C2 <- matrix(c(1, 0.5, 0.5, 1), 2)
tr("qmvt df -1e-6", qmvt(0.95, df = -1e-6, corr = C2)$quantile)
tr("qmvt df -1", qmvt(0.95, df = -1, corr = C2)$quantile)
set.seed(42); tr("rWishart n 0.5", dim(rWishart(0.5, 4, diag(2))))
set.seed(42); tr("rWishart n 1.5", rWishart(1.5, 4, diag(2)))
set.seed(1); tr("rsignrank nn 2.5", rsignrank(2.5, 10))
set.seed(42); tr("sample.int size -1e-6", length(sample.int(10, -1e-6)))
set.seed(42); tr("sample.int size -1", sample.int(10, -1))
set.seed(42); tr("sample size -1e-6", length(sample(1:5, -1e-6)))
for (x in c(-1e-6, -1)) {
  tr(paste("besselI x", x), besselI(x, 0)); tr(paste("besselI x", x, "nu 1"), besselI(x, 1)); tr(paste("besselJ x", x), besselJ(x, 0))
  tr(paste("besselK x", x), besselK(x, 0)); tr(paste("besselY x", x), besselY(x, 0))
}
tr("psigamma deriv -1e-6", psigamma(2, -1e-6)); tr("psigamma deriv 100.0001", psigamma(2, 100.0001))
tr("psigamma deriv 101", psigamma(2, 101)); tr("psigamma deriv 1.5", psigamma(2, 1.5))
# follow-ups of probe 1
x <- 1:20; y <- sin(x / 3) + x / 10
for (k in c(4, 4.000004, 4.5, 4.9, 5, 3.9)) tr(paste("smooth.spline nknots", k), { f <- smooth.spline(x, y, nknots = k); c(f$df, f$fit$nk, round(predict(f, c(2.5, 10.5))$y, 8)) })
for (n in c(1.5, 2.5, 3.5)) { set.seed(1); tr(paste("mvrnorm n", n), mvrnorm(n, c(0, 0), diag(2))) }
set.seed(3)
GD <- data.frame(S = rep(sprintf("s%02d", 1:8), each = 6), x = round(rnorm(48), 3))
GD$r <- factor(paste0("c", findInterval(GD$x + rep(rnorm(8), each = 6) + rlogis(48), c(-1, 1)) + 1))
for (q in c(99, 100, -100, 50)) tr(paste("clmm nAGQ", q), { m <- clmm(r ~ x + (1 | S), data = GD, nAGQ = q); c(logLik(m), m$nAGQ) })
