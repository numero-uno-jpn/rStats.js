# cluster138 probe 5: classInt's classIntervals, style by style, on designed inputs (a skewed vector with a duplicate,
# a symmetric one, negatives, few values, more classes than distinct values, constant data) and each style's own
# options (sd_m, fixedBreaks, thr, iqr_mult, intervalClosure, dataPrecision): the breaks and the attributes. Black box:
# public calls on data built here. Written for rStats.js (no ported code).
suppressMessages(library(classInt))
one <- function(tag, expr) {
  r <- tryCatch(withCallingHandlers(expr, warning = function(w) { cat("   warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(e) paste("ERROR", conditionMessage(e)))
  if (is.character(r)) { cat(tag, r, "\n"); return(invisible()) }
  cat(sprintf("%s brks=%s nobs=%s closure=%s\n", tag, paste(sprintf("%.17g", r$brks), collapse = ","), attr(r, "nobs"),
    attr(r, "intervalClosure")))
  p <- attr(r, "parameters")
  if (!is.null(p) && is.numeric(p)) cat("   parameters:", sprintf("%.17g", p), "\n")
}
v <- c(1, 2, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144)
s <- c(-3.1, -1.7, -0.9, -0.4, 0, 0.2, 0.7, 1.1, 1.9, 2.8, 4.4)
few <- c(10, 20, 30)
for (st in c("sd", "equal", "pretty", "quantile", "maximum", "headtails", "box", "jenks", "fisher", "hclust")) {
  cat("== ", st, "\n")
  one("v n=4", classIntervals(v, n = 4, style = st))
  one("v n=2", classIntervals(v, n = 2, style = st))
  one("v n=7", classIntervals(v, n = 7, style = st))
  one("s n=3", classIntervals(s, n = 3, style = st))
  one("s n=5", classIntervals(s, n = 5, style = st))
  one("few n=2", classIntervals(few, n = 2, style = st))
  one("few n=5", classIntervals(few, n = 5, style = st))
  one("const n=2", classIntervals(c(4, 4, 4), n = 2, style = st))
  one("with NA", classIntervals(c(v, NA), n = 3, style = st))
}
cat("== options\n")
one("sd sd_m", classIntervals(v, style = "sd", sd_m = c(-1, 0, 0.5, 1, 4)))
one("sd n=6", classIntervals(s, n = 6, style = "sd"))
one("fixed", classIntervals(v, style = "fixed", fixedBreaks = c(0, 10, 50, 150)))
one("fixed short", classIntervals(v, style = "fixed", fixedBreaks = c(5, 10, 50)))
one("fixed unsorted", classIntervals(v, style = "fixed", fixedBreaks = c(150, 0, 10)))
one("headtails thr 0.6", classIntervals(v, style = "headtails", thr = 0.6))
one("headtails s", classIntervals(s, style = "headtails"))
one("box iqr_mult 0.5", classIntervals(v, style = "box", iqr_mult = 0.5))
one("box s", classIntervals(c(s, -20), style = "box"))
one("closure right", classIntervals(v, n = 4, style = "quantile", intervalClosure = "right"))
one("dataPrecision 0", classIntervals(v, n = 4, style = "sd", dataPrecision = 0))
one("dataPrecision 1 quantile", classIntervals(s, n = 3, style = "quantile", dataPrecision = 1))
one("quantile type 1", classIntervals(v, n = 4, style = "quantile", type = 1))
one("hclust single", classIntervals(v, n = 4, style = "hclust", method = "single"))
one("pretty n=10", classIntervals(v, n = 10, style = "pretty"))
one("equal n=3 s", classIntervals(s, n = 3, style = "equal"))
one("no n", classIntervals(v, style = "quantile"))
