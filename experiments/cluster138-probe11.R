# cluster138 probe 11: the random numbers used by the public pieces a bagged clustering could call, measured from
# outside on bclust's own base centers (seed 1, w): class::knn1 with the data or the centers as test points, knn with
# k = 1, hclust and cutree. Black box: public calls on data built here. Written for rStats.js (no ported code).
suppressMessages({ library(e1071); library(class) })
pos <- function(seed, u) { force(u); set.seed(seed); U <- runif(2e5); which(U == u)[1] - 1 }
set.seed(1); w <- round(rnorm(40, 50, 15), 1)
set.seed(1); b <- bclust(w, 4, verbose = FALSE)
A <- matrix(b$allcenters, ncol = 1); g <- factor(cutree(hclust(dist(A), "average"), 4))
used <- function(tag, expr) { set.seed(9); r <- expr; cat(sprintf("%-26s uses %s\n", tag, pos(9, runif(1)))); invisible(r) }
used("knn1(A, w, g)", knn1(A, matrix(w, ncol = 1), g))
used("knn1(A, A, g)", knn1(A, A, g))
used("knn(A, w, g, k=1)", knn(A, matrix(w, ncol = 1), g, k = 1))
used("knn(A, A, g, k=1)", knn(A, A, g, k = 1))
used("hclust + cutree", cutree(hclust(dist(A), "average"), 2:20))
used("knn1(A, A, seq)", knn1(A, A, factor(seq_len(nrow(A)))))
used("knn1(A, w, seq)", knn1(A, matrix(w, ncol = 1), factor(seq_len(nrow(A)))))
used("knn(A, A, seq, k=1)", knn(A, A, factor(seq_len(nrow(A))), k = 1))
used("knn(A, w, seq, k=1)", knn(A, matrix(w, ncol = 1), factor(seq_len(nrow(A))), k = 1))
