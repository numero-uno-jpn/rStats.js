r <- suppressWarnings(chol(diag(c(4, 1.2e-15)), pivot = TRUE))
print(attr(r, "rank")); print(r[2, 2], digits = 17)
for (v in c(8e-16, 9e-16, 1.7e-15, 1.8e-15)) cat(v, attr(suppressWarnings(chol(diag(c(4, v)), pivot = TRUE)), "rank"), "\n")
