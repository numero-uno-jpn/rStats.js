# b9 item 2 (edges): cov.wt of data frames and matrices with no rows and with one row; cor of a data frame of one row
show <- function(label, expr) {
  r <- tryCatch(withCallingHandlers(expr, warning = function(w) { cat(label, "warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
                error = function(e) paste("Error:", conditionMessage(e)))
  cat("==", label, "\n"); print(r)
}
show("cov.wt(frame, 0 rows)", cov.wt(data.frame(a = numeric(0), b = numeric(0))))
show("cov.wt(matrix, 0 rows)", cov.wt(matrix(numeric(0), 0, 2)))
show("cov.wt(frame, 1 row)", cov.wt(data.frame(a = 1, b = 2)))
show("cov.wt(frame, 1 row, cor)", cov.wt(data.frame(a = 1, b = 2), cor = TRUE))
show("cor(frame, 1 row)", cor(data.frame(a = 1, b = 2)))
show("cov(frame, 1 row)", cov(data.frame(a = 1, b = 2)))
show("cov.wt(no columns)", cov.wt(data.frame(row.names = 1:3)))
