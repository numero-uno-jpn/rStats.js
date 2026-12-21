# forecast::easter(easter.mon = TRUE) on quarterly data against the monthly shares summed by quarter, for several
# start quarters (report R009; log: experiments/issue579-log.md)
suppressPackageStartupMessages(library(jsonlite))
out <- list()
for (st in list(c(2012, 1), c(2012, 2), c(2012, 3), c(2012, 4), c(2013, 2))) {
  w <- character()
  q <- withCallingHandlers(as.numeric(forecast::easter(ts(rep(1, 12), start = st, frequency = 4), easter.mon = TRUE)),
    warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") })
  mstart <- c(st[1], 3 * (st[2] - 1) + 1)
  m <- as.numeric(forecast::easter(ts(rep(1, 36), start = mstart, frequency = 12), easter.mon = TRUE))
  out[[paste(st, collapse = "Q")]] <- list(quarterly = q, monthly_by_quarter = as.numeric(tapply(m, rep(1:12, each = 3), sum)), warnings = w)
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
