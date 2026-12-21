# S12 follow-up: a missing status with episode and id, and a status of 0/1/2 (not a 1/2 coding)
suppressPackageStartupMessages(library(survival))
show <- function(label, e) {
  cat("==", label, "\n")
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { cat("WARNING:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(err) { cat("ERROR:", conditionMessage(err), "\n"); NULL })
  if (!is.null(r)) print(r)
}
d <- data.frame(time = c(5, NA, 9, 6), status = c(2, 2, 1, NA), x = 1:4)
show("NA status, episode and id", survSplit(Surv(time, status) ~ ., data = d, cut = c(4, 7), episode = "ep", id = "id"))
d3 <- data.frame(time = c(5, 12, 9), status = c(0, 1, 2), x = 1:3)
show("0/1/2", survSplit(Surv(time, status) ~ ., data = d3, cut = c(4, 7)))
dlog <- data.frame(time = c(5, 12), status = c(TRUE, FALSE))
show("logical, event name", survSplit(Surv(time, status) ~ ., data = dlog, cut = c(4, 7), event = "ev"))
