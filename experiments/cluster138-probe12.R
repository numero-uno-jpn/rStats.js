# cluster138 probe 12: class::knn1's use of random numbers on designed inputs: k equal training points at the test point,
# ties at a distance, no ties, labels all different or all the same, and which training point wins for each seed.
# Black box: public calls on data built here. Written for rStats.js (no ported code).
suppressMessages(library(class))
pos <- function(seed, u) { force(u); set.seed(seed); U <- runif(1e5); which(U == u)[1] - 1 }
used <- function(tag, tr, te, cl) {
  set.seed(9); r <- knn1(matrix(tr, ncol = 1), matrix(te, ncol = 1), factor(cl, levels = unique(cl)))
  set.seed(9); U <- runif(20)
  cat(sprintf("%-34s uses %s winner %s | first U %s\n", tag, { set.seed(9); r <- knn1(matrix(tr, ncol = 1), matrix(te, ncol = 1), factor(cl, levels = unique(cl))); pos(9, runif(1)) },
    paste(as.character(r), collapse = ","), paste(sprintf("%.3f", U[1:6]), collapse = " ")))
}
for (k in 1:6) used(sprintf("%d copies at 0, test 0, distinct", k), rep(0, k), 0, seq_len(k))
for (k in 1:6) used(sprintf("%d copies at 0, test 0, same", k), rep(0, k), 0, rep(1, k))
used("0,10 test 5 distinct", c(0, 10), 5, 1:2)
used("0,1 test 0 distinct", c(0, 1), 0, 1:2)
used("1,0 test 0 distinct", c(1, 0), 0, 1:2)
used("0,0,1 test 0 distinct", c(0, 0, 1), 0, 1:3)
used("1,0,0 test 0 distinct", c(1, 0, 0), 0, 1:3)
used("0,1,2,3,4 test 0 distinct", 0:4, 0, 1:5)
used("4,3,2,1,0 test 0 distinct", 4:0, 0, 1:5)
used("0..9 test 0 distinct", 0:9, 0, 1:10)
used("0..9 test 4.5 distinct", 0:9, 4.5, 1:10)
used("0..9 test 9 distinct", 0:9, 9, 1:10)
used("0,0 tests 0,0 distinct", c(0, 0), c(0, 0), 1:2)
used("0,0,0 test 0 labels 1,1,2", c(0, 0, 0), 0, c(1, 1, 2))
used("0,0,0 test 0 labels 1,2,2", c(0, 0, 0), 0, c(1, 2, 2))
used("0,0,0 test 0 labels 2,1,1", c(0, 0, 0), 0, c(2, 1, 1))
for (s in 1:8) { set.seed(s); r <- knn1(matrix(rep(0, 4), ncol = 1), matrix(0, ncol = 1), factor(1:4)); set.seed(s); cat("seed", s, "4 copies winner", as.character(r), "U", sprintf("%.4f", runif(4)), "\n") }
