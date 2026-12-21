# b9 item 2 (continued): the errors of cov with a second data frame that is not numeric, data frames of different
# row counts, a column of logical NA, and cov2cor's names of a matrix with only column names.
d <- data.frame(a = c(1, 2, 3), b = c(2, 1, 4))
dc <- data.frame(a = c(1, 2, 3), s = c("x", "y", "z"))
show <- function(label, expr) {
  r <- tryCatch(expr, error = function(e) paste("Error:", conditionMessage(e)))
  cat("==", label, "\n"); print(r)
}
show("cov(d, character y)", cov(d, dc))
show("cov(character x, d)", cov(dc, d))
show("cor(d, d[1:2, ])", cor(d, d[1:2, ]))
show("cov(d, d[1:2, ])", cov(d, d[1:2, ]))
show("cor(logical NA column)", cor(data.frame(a = c(1, 2, 3), n = c(NA, NA, NA))))
show("cor(logical NA column, pairwise)", cor(data.frame(a = c(1, 2, 3), n = c(NA, NA, NA)), use = "pairwise.complete.obs"))
m <- cov(d); dimnames(m) <- list(NULL, c("a", "b"))
show("cov2cor(col names only)", dimnames(cov2cor(m)))
show("cor(d, kendall) of spearman with pairwise on cov", cov(d, method = "spearman", use = "pairwise.complete.obs"))
show("cov.wt(d, wt with 0)", cov.wt(d, wt = c(0, 1, 1), cor = TRUE))
