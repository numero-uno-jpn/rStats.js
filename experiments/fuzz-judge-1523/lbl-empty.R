# coin::lbl_test on tables where one row only has counts: the scores do not vary, the variance is 0
library(coin)
for (m in list(c(24, 0, 15, 0, 0, 0), c(3, 4, 5, 0, 0, 0), c(0, 7, 0, 0, 2, 0))) {
  v <- tryCatch(lbl_test(as.table(matrix(m, 2, byrow = TRUE, dimnames = list(a = NULL, b = NULL)))), error = function(e) e$message)
  cat(m, ":", if (is.character(v)) v else c(format(statistic(v)), format(pvalue(v)), "variance", format(variance(v))), "\n")
}
