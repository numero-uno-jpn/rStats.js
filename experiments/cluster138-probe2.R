# cluster138 probe 2: cluster's silhouette (default method: cluster codes and a dist) on edge cases: ties for the
# nearest other cluster, codes that skip values or are not in order, coincident points (a = b = 0), clusters of one
# point, every cluster of one point, codes as a factor, NA codes, and the summary's order of the clusters. Black box:
# public calls on data built here. Written for rStats.js (no ported code).
suppressMessages(library(cluster))
pr <- function(tag, s) {
  if (!inherits(s, "silhouette")) { cat(tag, ": ", format(s), "\n", sep = ""); return(invisible()) }
  m <- s[, 1:3, drop = FALSE]
  cat(tag, "\n")
  for (i in seq_len(nrow(m))) cat(sprintf("   %g %g %.17g\n", m[i, 1], m[i, 2], m[i, 3]))
  sm <- summary(s)
  cat("   avg:", sprintf("%.17g", sm$avg.width), " clus.avg:", paste(sprintf("%.17g", sm$clus.avg.widths), collapse = ","),
    " names:", paste(names(sm$clus.avg.widths), collapse = ","), " sizes:", paste(sm$clus.sizes, collapse = ","),
    " si.summary:", paste(sprintf("%.17g", sm$si.summary), collapse = ","), "\n")
}
try1 <- function(tag, expr) pr(tag, tryCatch(expr, error = function(e) paste("ERROR", conditionMessage(e))))
try1("ties for neighbor", silhouette(c(1, 1, 2, 3), dist(c(0, 1, 3, -2))))
try1("codes 2 5 9", silhouette(c(9, 9, 2, 2, 5, 5), dist(c(1, 2, 10, 11, 20, 21))))
try1("codes out of order", silhouette(c(2, 1, 2, 1, 3, 3), dist(c(10, 1, 11, 2, 20, 21))))
try1("coincident", silhouette(c(1, 1, 2, 2), dist(c(0, 0, 0, 0))))
try1("coincident in cluster", silhouette(c(1, 1, 2, 2), dist(c(0, 0, 5, 6))))
try1("all singletons", silhouette(1:4, dist(c(1, 2, 4, 8))))
try1("factor codes", silhouette(factor(c("b", "b", "a", "a")), dist(c(1, 2, 10, 11))))
try1("NA code", silhouette(c(1, NA, 2, 2), dist(c(1, 2, 10, 11))))
try1("code 0", silhouette(c(0, 0, 1, 1), dist(c(1, 2, 10, 11))))
try1("non-integer codes", silhouette(c(1.5, 1.5, 2, 2), dist(c(1, 2, 10, 11))))
try1("length mismatch", silhouette(c(1, 1, 2), dist(c(1, 2, 10, 11))))
try1("2 clusters n=2", silhouette(c(1, 2), dist(c(1, 2))))
set.seed(138)
x <- matrix(rnorm(60), 20)
try1("random 3 clusters (manhattan)", silhouette(rep(1:3, length.out = 20), dist(x, method = "manhattan")))
km <- kmeans(x, 3, nstart = 1)
try1("kmeans clusters", silhouette(km$cluster, dist(x)))
cat("kmeans cluster:", km$cluster, "\n")
