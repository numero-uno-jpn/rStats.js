# cluster138 probe 3: Ckmeans.1d.dp's BIC (estimate.k "BIC" and "BIC 3.4.12") for every k of a range, on data with
# clusters of distinct values, clusters of one value (zero variance), single points, and with weights y; and the
# clusters when the split is tied. Black box: public calls on data built here. Written for rStats.js (no ported code).
suppressMessages(library(Ckmeans.1d.dp))
p <- function(tag, x, k, y = 1, est = "BIC") {
  r <- tryCatch(suppressWarnings(Ckmeans.1d.dp(x, k = k, y = y, estimate.k = est)), error = function(e) conditionMessage(e))
  if (is.character(r)) { cat(tag, "ERROR", r, "\n"); return(invisible()) }
  cat(sprintf("%s [%s] k=%d cluster=%s centers=%s withinss=%s size=%s\n   BIC=%s\n", tag, est, length(r$centers),
    paste(r$cluster, collapse = ""), paste(sprintf("%.17g", r$centers), collapse = ","),
    paste(sprintf("%.17g", r$withinss), collapse = ","), paste(r$size, collapse = ","),
    paste(names(r$BIC), sprintf("%.17g", r$BIC), collapse = " ")))
}
a <- c(1.1, 1.3, 0.9, 1.0, 5.2, 4.8, 5.0, 5.1, 9.9, 10.2, 10.0)
for (est in c("BIC", "BIC 3.4.12")) {
  p("three groups", a, c(1, 6), est = est)
  p("zero variance", c(-1, 2, -1, 2, 4, 5, 6, -1, 2, -1), c(1, 9), est = est)
  p("all equal", c(3, 3, 3, 3), c(1, 3), est = est)
  p("two points", c(1, 5), c(1, 2), est = est)
  p("weights", a, c(1, 6), y = c(1, 2, 1, 1, 3, 1, 1, 1, 2, 2, 1), est = est)
}
p("k fixed 2", a, 2)
p("k fixed 11", a, 11)
p("ties", c(0, 1, 2, 3), 2)
p("ties 3", c(0, 1, 2, 3, 4, 5), 4)
p("unsorted with dups", c(5, 1, 5, 1, 3), 2)
p("negative k", a, -1)
p("k > n", c(1, 2, 3), 5)
for (m in c("linear", "loglinear", "quadratic")) {
  r <- Ckmeans.1d.dp(c(0, 1, 2, 3, 4, 5, 10, 11, 12), k = 3, method = m)
  cat(m, paste(r$cluster, collapse = ""), "\n")
}
