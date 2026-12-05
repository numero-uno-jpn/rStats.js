# 1.35.1 P3w: the status of a row with a missing time in survSplit: the same call repeated (R gives 0 or the row's status
# from one call to the next). Public calls only. Run: cat <this file> | Rscript --vanilla -
suppressPackageStartupMessages(library(survival))
d <- data.frame(time = c(5, 12, NA, 3), status = c(1, 0, 1, 1), x = 1:4)
f <- function() paste(survSplit(Surv(time, status) ~ ., d, cut = c(4, 10))$status, collapse = ",")
g <- function() paste(survSplit(Surv(time, status) ~ ., d, cut = c(4, 10), episode = "ep")$status, collapse = ",")
cat("f", f(), "\n"); cat("g", g(), "\n"); cat("f", f(), "\n"); cat("g", g(), "\n")
dd <- d; dd$status[3] <- 1
cat("identical", identical(d, dd), "\n")
cat("f on dd", paste(survSplit(Surv(time, status) ~ ., dd, cut = c(4, 10))$status, collapse = ","), "\n")
x <- replicate(20, f()); print(table(x))
s <- survSplit(Surv(time, status) ~ ., d, cut = c(4, 10)); str(s)
s2 <- survSplit(Surv(time, status) ~ ., dd, cut = c(4, 10)); str(s2)
