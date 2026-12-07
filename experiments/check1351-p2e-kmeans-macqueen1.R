# 1.35.1 P2e: kmeans with algorithm "MacQueen" on values near 1e294 (squared distances overflow): the run of
# fuzz1351-multivariate-models halted later with "GC encountered a node ... with an unknown SEXP type" (R's memory
# corrupted); public calls only
set.seed(1)
x <- matrix(round(rnorm(40, 10, 3)) * 2, 20, 2) * 1e300 * 2^-20
for (i in 1:5) {
  r <- tryCatch(kmeans(x, 2, algorithm = "MacQueen"), error = function(e) conditionMessage(e), warning = function(w) paste("warning:", conditionMessage(w)))
  cat("run", i, ":", if (is.character(r)) r else paste("cluster", paste(r$cluster, collapse = ""), "centers", paste(r$centers, collapse = " ")), "\n")
  invisible(gc(full = TRUE))
  cat("gc ok\n")
}
# second try: ties, an outlier row, then 1e300 2^-20 (the row of the run), several draws
for (s in 1:40) {
  set.seed(s)
  n <- sample(12:24, 1)
  x <- matrix(round(rnorm(n * 2, 10, 3), 3), n, 2)
  x <- round(x / 2) * 2
  x[sample(n, 1), ] <- x[1, ] + 100 * (apply(x, 2, stats::mad) + 1)
  x <- x * 1e300 * 2^-20
  set.seed(s + 100)
  r <- tryCatch(kmeans(x, 2, algorithm = "MacQueen"), error = function(e) conditionMessage(e), warning = function(w) paste("warning:", conditionMessage(w)))
  invisible(gc(full = TRUE))
  cat("draw", s, "n", n, ":", if (is.character(r)) r else paste("cluster", paste(r$cluster, collapse = "")), "| gc ok\n")
}
