# W3 batch 2, UNRESOLVED-surv-6 / Csurv-1: crr on case 309 of fuzz1351-tests-surv (times 1e8 apart by 1e-6, maxiter 2,
# cengroup): as recorded, the times less 1e8 (the same order and ties), all times 1e8, and with one censoring group;
# maxiter 1, 2, 3 and the default. Public calls only.
suppressPackageStartupMessages(library(cmprsk))
g <- function(x) paste(sprintf("%.10g", x), collapse = " ")
ft <- c(100000000.00000191, 100000000.00000191, 100000000.00000572, 100000000.00000381, 100000000.00000954, 1e8, NA, 100000000.00000191)
fs <- c(1, 2, 2, 1, 2, 0, 2, 1)
x <- cbind(c(0.93, -0.98, -0.57, -0.73, 0.9, -1.3, 0.82, -0.22), c(1, 0, 0, 0, 0, 0, 1, 1))
cg <- c(2, 1, 1, 1, 2, 1, 2, 1)
ok <- !is.na(ft)
fit <- function(t, it, grp) { f <- NULL; invisible(capture.output(f <- do.call(crr, c(list(t[ok], fs[ok], x[ok, ], cencode = 0, cengroup = grp[ok]), if (is.null(it)) list() else list(maxiter = it))))); f }
for (lab in c("as recorded", "less 1e8", "all 1e8")) {
  t <- if (lab == "as recorded") ft else if (lab == "less 1e8") ft - 1e8 else ifelse(is.na(ft), NA, 1e8)
  for (it in list(1, 2, 3, NULL)) for (grp in list(cg, rep(1, 8))) {
    f <- fit(t, it, grp)
    cat(lab, "maxiter", if (is.null(it)) "default" else it, "groups", length(unique(grp)), ": coef", g(f$coef), "loglik", g(f$loglik), "\n")
  }
}
cat("distinct recorded times:", g(sort(unique(ft[ok]))), "; less 1e8:", g(sort(unique(ft[ok] - 1e8))), "\n")
