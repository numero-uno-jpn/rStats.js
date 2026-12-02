# check134-final-pairwise-rr.R (1.34.0 final, experiments/check134-final-log.md): netmeta's pairwise() with sm = "RR"
# where an arm has only events (X3b: two arms of 20 / 20 gave seTE 0.0494, rStats.js 0). Designed probes to find the
# correction from the output: both arms all events at two sizes and two increments, one arm all events and the
# other not, one arm without events, and unequal sizes. TE and seTE of each; also meta::metabin's TE and seTE for the
# same two arms (the default of pairwise passes its arguments to meta's functions).
# Output: JSON on stdout. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
suppressPackageStartupMessages({ library(jsonlite); library(netmeta) })
num <- function(x) I(vapply(as.numeric(x), function(v) if (is.na(v)) "NA" else sprintf("%.17g", v), ""))
pw <- function(e, n, ...) {
  p <- pairwise(treat = c("A", "B"), event = e, n = n, studlab = c("s", "s"), sm = "RR", ...)
  list(TE = num(p$TE), seTE = num(p$seTE))
}
mb <- function(e, n, ...) {
  m <- metabin(e[1], n[1], e[2], n[2], sm = "RR", ...)
  list(TE = num(m$TE), seTE = num(m$seTE))
}
cases <- list(all20 = list(c(20, 20), c(20, 20)), all5 = list(c(5, 5), c(5, 5)), all_unequal = list(c(5, 10), c(5, 10)),
  one_all = list(c(5, 3), c(5, 5)), one_all_b = list(c(3, 5), c(5, 5)), zero_one = list(c(0, 3), c(5, 5)),
  zero_and_all = list(c(0, 5), c(5, 5)))
res <- list(R = R.version.string)
for (nm in names(cases)) {
  e <- cases[[nm]][[1]]; n <- cases[[nm]][[2]]
  res[[nm]] <- list(pairwise = pw(e, n), pairwise_incr01 = pw(e, n, incr = 0.1), metabin = mb(e, n),
    metabin_cochrane = mb(e, n, RR.Cochrane = TRUE))
}
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null", force = TRUE))
