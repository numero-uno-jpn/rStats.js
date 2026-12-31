# survfit(coxph) with newdata when no row has an event, and the same data with one event
suppressMessages(library(survival))
d <- data.frame(x = c(1.2, 0.4, 2.1, 1.7, 0.9, 1.5, 0.3, 2.4, 1.1, 0.8),
  g = c("a", "a", "a", "b", "b", "b", "c", "c", "c", "c"), h = c("u", "v", "u", "v", "u", "v", "u", "v", "u", "v"),
  time = c(2.4, 87.2, 8.9, 157.6, 18.3, 32.9, 250, 5.2, 9.9, 125.6), status = 0)
try1 <- function(e) tryCatch({ s <- e; paste("surv dim", paste(dim(as.matrix(s$surv)), collapse = " x "), "last", paste(tail(as.matrix(s$surv), 1), collapse = " ")) }, error = function(z) paste("ERROR:", conditionMessage(z)))
for (ev in 0:1) {
  e <- d; if (ev == 1) e$status[c(3, 5, 9)] <- 1
  cat("== rows with an event:", sum(e$status), "\n")
  for (rhs in c("x", "g", "x + g", "g + h")) {
    f <- suppressWarnings(coxph(as.formula(paste("Surv(time, status) ~", rhs)), data = e))
    cat(rhs, "| coef", format(coef(f), digits = 4), "| xlevels", paste(names(f$xlevels), collapse = ","), "\n")
    cat("  no newdata:       ", try1(survfit(f)), "\n")
    cat("  1 row:            ", try1(survfit(f, newdata = data.frame(x = 1, g = "a", h = "u"))), "\n")
    cat("  2 rows, 2 levels: ", try1(survfit(f, newdata = data.frame(x = c(1, 2), g = c("a", "b"), h = c("u", "v")))), "\n")
    cat("  2 rows, 1 level:  ", try1(survfit(f, newdata = data.frame(x = c(1, 2), g = c("a", "a"), h = c("u", "u")))), "\n")
  }
}
