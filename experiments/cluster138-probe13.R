# cluster138 probe 13: class::knn1's random numbers as the test point moves along 0..9 (training 0..9, each its own
# class) and with the classes given in other orders. Black box: public calls on data built here. Written for rStats.js.
suppressMessages(library(class))
pos <- function(seed, u) { force(u); set.seed(seed); U <- runif(1e5); which(U == u)[1] - 1 }
run <- function(tag, tr, te, cl, lev = unique(cl)) {
  set.seed(9); r <- knn1(matrix(tr, ncol = 1), matrix(te, ncol = 1), factor(cl, levels = lev)); n <- pos(9, runif(1))
  cat(sprintf("%-40s uses %d winner %s\n", tag, n, paste(as.character(r), collapse = ",")))
}
for (t in c(0, 0.5, 1, 1.5, 2, 3, 4, 4.5, 5, 6, 7, 8, 8.5, 9)) run(sprintf("0..9 test %g", t), 0:9, t, 1:10)
run("0..9 test 9, levels reversed", 0:9, 9, 1:10, 10:1)
run("0..9 test 4.5, levels reversed", 0:9, 4.5, 1:10, 10:1)
run("0..9 test 0, levels reversed", 0:9, 0, 1:10, 10:1)
run("0..2 test 2", 0:2, 2, 1:3)
run("0..2 test 1", 0:2, 1, 1:3)
run("0..2 test 0", 0:2, 0, 1:3)
run("0..2 test 1.5", 0:2, 1.5, 1:3)
run("0..2 test 0.5", 0:2, 0.5, 1:3)
