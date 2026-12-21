# 1.34.0 X3c (experiments/check134-X3c-log.md): the values that the plot-data functions arrange, on degenerate data:
# qqnorm and qqline of a constant sample, one value and two values; density (bandwidth and the curve at its ends and
# middle) of a constant sample and one value; boxplot.stats with notches of a constant, one and two values; the ecdf's
# knots of a constant sample; hist of a constant sample and one value; BlandAltmanLeh's bland.altman.stats for
# identical measurements, a constant difference and two pairs; acf of a constant series with its band. R's plots draw
# these without returning them, so each is recorded from the function the plot calls. Each call records R's value,
# its warnings, or its error. One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(BlandAltmanLeh) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v) || is.logical(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
out <- list(version = R.version.string)
qq <- function(y) {
  q <- qqnorm(y, plot.it = FALSE)
  # qqline's line through the quartiles (its coefficients, as qqline computes them: help(qqline))
  yq <- quantile(y, c(0.25, 0.75), names = FALSE, type = 7)
  xq <- qnorm(c(0.25, 0.75))
  slope <- diff(yq) / diff(xq)
  list(x = q$x, y = q$y, intercept = yq[1L] - slope * xq[1L], slope = slope)
}
out$qq <- list(const = run(qq(rep(2, 3))), one = run(qq(5)), two = run(qq(c(1, 4))), ties = run(qq(c(1, 1, 1, 5))))
de <- function(x) { d <- density(x); list(bw = d$bw, x = d$x[c(1, 256, 512)], y = d$y[c(1, 256, 512)], n = d$n) }
out$density <- list(const = run(de(rep(2, 3))), one = run(de(5)), const0 = run(de(rep(0, 4))))
bx <- function(x) { b <- boxplot.stats(x); list(stats = b$stats, n = b$n, conf = b$conf, out = b$out) }
out$boxplot <- list(const = run(bx(rep(2, 3))), one = run(bx(5)), two = run(bx(c(1, 4))), const_outlier = run(bx(c(2, 2, 2, 2, 9))))
out$ecdf <- list(const = run({ e <- ecdf(rep(2, 3)); list(x = knots(e), y = e(knots(e))) }), one = run({ e <- ecdf(5); list(x = knots(e), y = e(knots(e))) }))
hi <- function(x) { h <- hist(x, plot = FALSE); list(breaks = h$breaks, counts = h$counts, density = h$density, mids = h$mids) }
out$hist <- list(const = run(hi(rep(2, 3))), one = run(hi(5)), const0 = run(hi(rep(0, 4))))
ba <- function(a, b) { s <- bland.altman.stats(a, b); list(means = s$means, diffs = s$diffs, lines = unname(s$lines), ci = unname(s$CI.lines)) }
out$ba <- list(identical = run(ba(c(1, 2, 3, 4), c(1, 2, 3, 4))), shift = run(ba(c(1, 2, 3, 4), c(2, 3, 4, 5))),
  two = run(ba(c(1, 2), c(1.5, 2.1))))
out$acf <- list(const = run({ a <- acf(rep(3, 10), plot = FALSE, lag.max = 3); list(acf = as.vector(a$acf), band = qnorm(0.975) / sqrt(a$n.used)) }))
cat(toJSON(out, auto_unbox = TRUE, digits = NA), "\n")
