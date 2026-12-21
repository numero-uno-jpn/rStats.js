x <- cbind(c(14, 10, 16, 12, 6, 14, 8, 8, 12, 12, 12, 8, 558.78, 14, 10, 6),
           c(12, 14, 6, 12, 12, 14, 12, 10, 16, 8, 12, 14, 408.52, 8, 14, 10)) * 1e294
r <- kmeans(x, centers = x[c(5, 14), ], algorithm = "MacQueen")
str(r[c("cluster", "iter", "ifault")])
gc(full = TRUE)
