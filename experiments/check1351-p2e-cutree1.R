# 1.35.1 P2e: cutree with k a vector and h also given (fuzz1351-multivariate-basic: "length of 'dimnames' [2] not
# equal to array extent"); ?cutree: k overrides h if both are given; public calls only
show <- function(lab, expr) {
  r <- tryCatch(expr, error = function(e) paste("ERROR", conditionMessage(e)))
  cat(lab, ":", if (is.character(r)) r else paste(c(dim(r), "|", as.vector(r), "| colnames", colnames(r)), collapse = " "), "\n")
}
x <- matrix(c(1, 2, 4, 8, 0, 1, 3, 2), 4)
tr <- hclust(dist(x))
cat("heights", tr$height, "\n")
show("k 1:2", cutree(tr, k = 1:2))
show("k 1:2 h 2", cutree(tr, k = 1:2, h = 2))
show("k 1:2 h c(0.5,5)", cutree(tr, k = 1:2, h = c(0.5, 5)))
show("k 1:3 h 2", cutree(tr, k = 1:3, h = 2))
show("k 2 h 2", cutree(tr, k = 2, h = 2))
show("k 2 h 1:2", cutree(tr, k = 2, h = 1:2))
show("k c(2,1) h 2", cutree(tr, k = c(2, 1), h = 2))
show("h c(0.5, 5)", cutree(tr, h = c(0.5, 5)))
z <- hclust(dist(matrix(0, 3, 2)))
cat("zero heights", z$height, "\n")
show("zero k 1:2", cutree(z, k = 1:2))
show("zero k 1:2 h 2", cutree(z, k = 1:2, h = 2))
show("zero h 2", cutree(z, h = 2))
show("zero h 0", cutree(z, h = 0))
show("zero k 2", cutree(z, k = 2))
