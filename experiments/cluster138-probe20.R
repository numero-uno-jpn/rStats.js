# cluster138 probe 20: e1071's bclust and the number of clusters asked for against base.centers and maxcluster (which k
# fail with "subscript out of bounds"), and what classInt then does. Black box. Written for rStats.js (no ported code).
suppressMessages({ library(e1071); library(classInt) })
set.seed(1); w <- round(rnorm(40, 50, 15), 1)
for (bc in c(3, 5, 8)) for (k in c(2, 3, 4, 5, 6, 9)) {
  set.seed(2); r <- tryCatch({ b <- bclust(w, k, base.centers = bc, verbose = FALSE); paste("ok", length(unique(b$cluster))) }, error = function(e) conditionMessage(e))
  cat(sprintf("base.centers %d k %d: %s\n", bc, k, r))
}
for (mc in c(3, 5)) for (k in c(3, 4, 6)) {
  set.seed(2); r <- tryCatch({ b <- bclust(w, k, maxcluster = mc, verbose = FALSE); paste("ok", length(unique(b$cluster))) }, error = function(e) conditionMessage(e))
  cat(sprintf("maxcluster %d k %d: %s\n", mc, k, r))
}
set.seed(2); r <- tryCatch(bclust(w, 25, verbose = FALSE), error = function(e) conditionMessage(e)); cat("k 25 (default maxcluster):", if (is.character(r)) r else "ok", "\n")
set.seed(2); r <- tryCatch(bclust(w, 20, verbose = FALSE), error = function(e) conditionMessage(e)); cat("k 20:", if (is.character(r)) r else "ok", "\n")
