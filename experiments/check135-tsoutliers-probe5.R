# 1.35.0 (report drafts) tsoutliers probe 5: one designed probe of the first pass with adjacent outliers (D0972).
# Sweep the factor of month 41 (40 fixed at 0.5), with and without month 10 planted (1.6), and record where
# tsoutliers(iterate = 1) starts to flag 41, next to the remainder of 41 and the 3 IQR fences of the documented rule
# (robust mstl, seasadj, supsmu on the index; the same numbers as probe 3). Public calls only.
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
base <- as.numeric(USAccDeaths)
mk <- function(idx, f) { v <- base; v[idx] <- v[idx] * f; ts(v, frequency = 12) }
rule <- function(x) {
  adj <- as.numeric(seasadj(mstl(x, robust = TRUE)))
  res <- adj - supsmu(seq_along(adj), adj)$y
  q <- quantile(res, c(0.25, 0.75), na.rm = TRUE); iqr <- diff(q)
  list(r41 = res[41], r40 = res[40], lo = unname(q[1] - 3 * iqr), hi = unname(q[2] + 3 * iqr),
       flagged = which(res < q[1] - 3 * iqr | res > q[2] + 3 * iqr))
}
sweep <- function(with10) lapply(seq(0.5, 1, by = 0.025), function(f) {
  idx <- c(if (with10) 10, 40, 41); fac <- c(if (with10) 1.6, 0.5, f)
  x <- mk(idx, fac)
  c(list(f41 = f, it1 = as.numeric(tsoutliers(x, iterate = 1)$index)), rule(x))
})
out <- list(R = R.version.string, forecast = as.character(packageVersion("forecast")),
            with10 = sweep(TRUE), without10 = sweep(FALSE))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
