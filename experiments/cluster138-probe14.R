# cluster138 probe 14: the tolerance of class::knn1's ties: training points at -1 and 1 + e from the test point 0 (squared
# distances 1 and (1 + e)^2), for e across 1e-9 to 1e-3; a tie uses one random number. Black box. Written for rStats.js.
suppressMessages(library(class))
pos <- function(seed, u) { force(u); set.seed(seed); U <- runif(1e3); which(U == u)[1] - 1 }
for (e in c(1e-9, 1e-8, 4e-8, 6e-8, 1e-7, 2e-7, 1e-6, 1e-5, 2e-5, 4e-5, 4.9e-5, 5.1e-5, 6e-5, 1e-4, 1e-3)) {
  set.seed(9); r <- knn1(matrix(c(-1, 1 + e), ncol = 1), matrix(0, ncol = 1), factor(1:2))
  cat(sprintf("e=%-8g uses %d winner %s\n", e, pos(9, runif(1)), as.character(r)))
}
for (e in c(1e-5, 4.9e-5, 5.1e-5, 1e-4)) {
  set.seed(9); r <- knn1(matrix(c(-100, 100 * (1 + e)), ncol = 1), matrix(0, ncol = 1), factor(1:2))
  cat(sprintf("scaled 100: e=%-8g uses %d\n", e, pos(9, runif(1))))
}
