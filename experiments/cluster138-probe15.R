# cluster138 probe 15: the random numbers stats::kmeans uses before it fails: more centers than distinct values (with
# fewer and with more rows than centers), and more centers than rows. Black box. Written for rStats.js (no ported code).
pos <- function(seed, u) { force(u); set.seed(seed); U <- runif(1e3); which(U == u)[1] - 1 }
f <- function(tag, x, k) {
  set.seed(9); e <- tryCatch({ kmeans(x, k); "ok" }, error = function(e) conditionMessage(e))
  cat(sprintf("%-40s uses %s : %s\n", tag, pos(9, runif(1)), e))
}
f("30 rows, 15 distinct, k 20", rep(1:15, 2), 20)
f("30 rows, 19 distinct, k 20", c(1:19, 1:11), 20)
f("30 rows, 3 distinct, k 5", rep(1:3, 10), 5)
f("12 rows, k 20", 1:12, 20)
f("6 rows 5 distinct, k 6", c(1:5, 1), 6)
f("40 rows, 30 distinct, k 20 (ok)", c(1:30, 1:10), 20)
