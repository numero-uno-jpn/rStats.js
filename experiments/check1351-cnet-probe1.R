# 1.35.1 P3 (tests group C, network meta-analysis): netmeta's check of multi-arm studies (tol.multiarm), the default
# reference of netsplit's labels, netconnection's order of the treatments, the bounds of level, a NaN tau.preset and
# netleague's defaults (experiments/check1351-cnet-log.md). Black-box probes.
# Run: Rscript --vanilla - < experiments/check1351-cnet-probe1.R
suppressPackageStartupMessages({ library(jsonlite); library(netmeta) })
rec <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") })
  list(value = v, warnings = I(w))
}
quiet <- function(expr) { v <- NULL; invisible(capture.output(v <- expr)); v }
out <- list()
# a base network of two-arm studies and a three-arm study (A, B, C) with TE_AC off by d
base <- list(TE = c(0.3, -0.2, 0.5, 0.1), se = c(0.2, 0.25, 0.3, 0.2), t1 = c("A", "B", "A", "C"), t2 = c("B", "C", "C", "D"), st = c("s1", "s2", "s3", "s4"))
fit3 <- function(d, v = c(0.01, 0.02, 0.03), scale = 1) {
  y <- c(0.4, 0.1, -0.2)
  TE <- c(base$TE, y[1] - y[2], y[1] - y[3] + d, y[2] - y[3]) * scale
  se <- c(base$se, sqrt(v[1] + v[2]), sqrt(v[1] + v[3]), sqrt(v[2] + v[3])) * scale
  quiet(netmeta(TE, se, c(base$t1, "A", "A", "B"), c(base$t2, "B", "C", "C"), c(base$st, "m", "m", "m")))
}
for (d in c(0.0005, 0.0009, 0.0011, 0.0015, 0.002, 0.003, 0.005)) {
  out[[sprintf("multi_d%g", d)]] <- rec(fit3(d)$Q)
  out[[sprintf("multi_d%g_bigv", d)]] <- rec(fit3(d, v = c(1, 2, 3))$Q)
  out[[sprintf("multi_d%g_unequal", d)]] <- rec(fit3(d, v = c(0.001, 0.5, 0.02))$Q)
  out[[sprintf("multi_d%g_x100", d)]] <- rec(fit3(d * 100, scale = 100)$Q)
}
# netsplit's labels without a reference group: the treatments first seen in another order than sorted
ns <- function(t1, t2) {
  s <- quiet(netsplit(quiet(netmeta(c(0.3, -0.2, 0.5, 0.1, 0.2), c(0.2, 0.25, 0.3, 0.2, 0.3), t1, t2, paste0("s", 1:5)))))
  s$direct.random$comparison
}
out$split_CAB <- rec(ns(c("C", "A", "C", "B", "A"), c("A", "B", "B", "D", "D")))
out$split_DBA <- rec(ns(c("D", "B", "D", "A", "B"), c("B", "A", "A", "C", "C")))
out$split_ref <- rec(quiet(netsplit(quiet(netmeta(c(0.3, -0.2, 0.5, 0.1, 0.2), c(0.2, 0.25, 0.3, 0.2, 0.3), c("C", "A", "C", "B", "A"), c("A", "B", "B", "D", "D"), paste0("s", 1:5), reference.group = "C"))))$direct.random$comparison)
# netconnection's order of the treatments
nc <- function(t1, t2) rownames(quiet(netconnection(t1, t2, paste0("s", seq_along(t1))))$D.matrix)
out$conn_3sub <- rec(nc(c("A", "C", "E"), c("B", "D", "F")))
out$conn_3sub_rev <- rec(nc(c("E", "C", "A"), c("F", "D", "B")))
out$conn_2sub_big <- rec(nc(c("A", "B", "D"), c("B", "C", "E")))
out$conn_2sub_big2 <- rec(nc(c("A", "C", "D"), c("B", "D", "E")))
out$conn_1 <- rec(nc(c("C", "A", "B"), c("A", "B", "D")))
out$conn_names <- rec(nc(c("x", "b", "y"), c("a", "c", "z")))
# level at the bounds; a NaN tau.preset
lv <- function(...) quiet(netmeta(base$TE, base$se, base$t1, base$t2, base$st, ...))$upper.random[1, 2]
for (l in c(0, 1, 1e-9, 1 - 1e-9)) {
  out[[sprintf("level_%g", l)]] <- rec(lv(level = l))
  out[[sprintf("levelma_%g", l)]] <- rec(lv(level.ma = l))
  out[[sprintf("levelpred_%g", l)]] <- rec(lv(level.predict = l))
}
tp <- function(tau) { f <- quiet(netmeta(base$TE, base$se, base$t1, base$t2, base$st, tau.preset = tau)); list(tau2 = f$tau^2, se = f$seTE.random[1, 2], sec = f$seTE.common[1, 2], lo = f$lower.predict[1, 2]) }
out$tau_nan <- rec(tp(NaN))
out$tau_na <- rec(tp(NA))
out$tau_neg <- rec(tp(-0.5))
# netleague's defaults (digits, bracket, separator) and a bound of 0
nl <- quiet(netmeta(base$TE, base$se, base$t1, base$t2, base$st))
out$league_default <- rec(unname(as.matrix(quiet(netleague(nl))$random)))
out$league_digits2 <- rec(unname(as.matrix(quiet(netleague(nl, digits = 2))$random)))
z <- quiet(netmeta(c(0, 0, 1e-17, -1e-17), base$se, base$t1, base$t2, base$st))
out$league_zero <- rec(unname(as.matrix(quiet(netleague(z, digits = 2, bracket = "(", separator = " to "))$random)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null"), "\n")
