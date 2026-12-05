# 1.35.1 P3 (tests group C): the measure behind netmeta's multi-arm check (tol.multiarm 0.001); probe 1 put the
# boundary of a three-arm study's loop error d between 0.002 and 0.003 at any variances, and it scales with the data
# (experiments/check1351-cnet-log.md). Three and four arms near d / 3 = 0.001 and d / 2 = 0.001. Black-box probes.
# Run: Rscript --vanilla - < experiments/check1351-cnet-probe2.R
suppressPackageStartupMessages({ library(jsonlite); library(netmeta) })
rec <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", substr(conditionMessage(e), 1, 40))),
    warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") })
  list(value = v, warnings = I(w))
}
quiet <- function(expr) { v <- NULL; invisible(capture.output(v <- expr)); v }
out <- list()
base <- list(TE = c(0.3, -0.2, 0.5, 0.1), se = c(0.2, 0.25, 0.3, 0.2), t1 = c("A", "B", "A", "C"), t2 = c("B", "C", "C", "D"), st = c("s1", "s2", "s3", "s4"))
y <- c(A = 0.4, B = 0.1, C = -0.2, D = 0.3)
v <- c(A = 0.01, B = 0.5, C = 0.03, D = 0.2)
arms <- function(tr, off, d) {
  p <- combn(tr, 2)
  TE <- y[p[1, ]] - y[p[2, ]]
  TE[off] <- TE[off] + d
  quiet(netmeta(c(base$TE, TE), c(base$se, sqrt(v[p[1, ]] + v[p[2, ]])), c(base$t1, p[1, ]), c(base$t2, p[2, ]), c(base$st, rep("m", ncol(p)))))$Q
}
for (d in c(0.0025, 0.0029, 0.00299, 0.00301, 0.0031)) out[[sprintf("three_d%g", d)]] <- rec(arms(c("A", "B", "C"), 2, d))
for (d in c(0.0019, 0.00199, 0.00201, 0.0021, 0.0039, 0.0041)) {
  out[[sprintf("four_one_d%g", d)]] <- rec(arms(c("A", "B", "C", "D"), 3, d))
}
# four arms, two contrasts off (AB + d, CD - d): residuals by unweighted least squares
for (d in c(0.0019, 0.0021, 0.0039, 0.0041)) {
  p <- combn(c("A", "B", "C", "D"), 2)
  TE <- y[p[1, ]] - y[p[2, ]]; TE[1] <- TE[1] + d; TE[6] <- TE[6] - d
  out[[sprintf("four_two_d%g", d)]] <- rec(quiet(netmeta(c(base$TE, TE), c(base$se, sqrt(v[p[1, ]] + v[p[2, ]])), c(base$t1, p[1, ]), c(base$t2, p[2, ]), c(base$st, rep("m", 6))))$Q)
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null"), "\n")
