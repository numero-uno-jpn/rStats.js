# 1.35.1 P3 (tests group C): netmeta on four cases of fuzz1351-tests-Cnet with the pow2 axis (TE and seTE times 2^-20,
# variances near 1e-14), as given and times 2^20 (exact): does R's fit depend on the scale? (experiments/check1351-cnet-log.md)
# Run: Rscript --vanilla - < experiments/check1351-cnet-probe3.R
suppressPackageStartupMessages({ library(jsonlite); library(netmeta) })
rec <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", substr(conditionMessage(e), 1, 60))),
    warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") })
  list(value = v, warnings = I(w))
}
quiet <- function(expr) { v <- NULL; invisible(capture.output(v <- expr)); v }
cases <- list(
  c12 = list(TE = c(0.00015545177459716796, NA, 0.00015545177459716796), se = c(3.7765502929687502e-07, 2.4509429931640626e-07, 1.010894775390625e-07), t1 = c("A", "B", "A"), t2 = c("B", "C", "C"), st = c("s01", "s02", "s03"), tau = 0.22360679774997896),
  c37 = list(TE = c(95.367431640625, 95.367431640625, 95.367431640625, NA, 95.367431640625, 95.367431640625, 95.367431640625, 95.367431640625), se = c(3.7002563476562501e-07, 3.2234191894531252e-07, 3.3950805664062498e-07, 2.5939941406250002e-07, 1.239776611328125e-07, 3.6811828613281251e-07, 3.3760070800781248e-07, 3.0517578125000001e-07), t1 = c("A", "B", "C", "D", "A", "D", "B", "C"), t2 = c("B", "C", "D", "E", "B", "A", "C", "D"), st = c("s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08"), tau = 0.22360679774997896),
  c71 = list(TE = c(95.367432997703546, 95.367432997703546, 95.367432997703546, 95.367432997703546, 95.367432997703546, 95.367432997703546, 95.367432997703546, 95.367432997703546, 95.367432997703546), se = c(1.6689300537109374e-07, 1.4305114746093749e-07, 1.0776519775390625e-07, 3.4236907958984374e-07, 3.2424926757812502e-07, 2.994537353515625e-07, 3.5762786865234375e-07, 2.6607513427734377e-07, 3.0422210693359376e-07), t1 = c("A", "B", "C", "C", "C", "A", "A", "A", "B"), t2 = c("B", "C", "D", "A", "D", "C", "B", "B", "C"), st = c("s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08", "s09"), tau = 0),
  c126 = list(TE = c(1.6975402832031249e-07, -6.3610076904296879e-07, -8.335113525390625e-07, -1.0776519775390624e-06, 1.1167526245117188e-06, 3.8528442382812502e-07, 2.8610229492187499e-08, 3.3855438232421873e-07), se = c(1.5735626220703126e-07, 9.8228454589843745e-08, 2.6988983154296873e-07, 1.8692016601562501e-07, 1.4209747314453124e-07, 2.7465820312499998e-07, 2.7847290039062498e-07, 3.5095214843749999e-07), t1 = c("A", "B", "C", "B", "D", "C", "B", "C"), t2 = c("B", "C", "D", "C", "B", "A", "A", "B"), st = c("s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08"), tau = NULL))
out <- list()
for (nm in names(cases)) for (k in c(1, 2^20)) {
  x <- cases[[nm]]
  out[[sprintf("%s_x%g", nm, k)]] <- rec({
    al <- list(x$TE * k, x$se * k, x$t1, x$t2, x$st)
    if (!is.null(x$tau)) al$tau.preset <- x$tau * k
    f <- quiet(do.call(function(...) netmeta(...), al))
    list(Q = f$Q, Qh = f$Q.heterogeneity, Qi = f$Q.inconsistency, tau2 = f$tau^2 / k^2, TE = f$TE.common[1, ] / k, se = f$seTE.common[1, ] / k)
  })
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null"), "\n")
