options(digits = 10, warn = 1)
suppressPackageStartupMessages(library(forecast))
t1 <- function(label, e) { cat("##", label, "\n"); r <- tryCatch(e, error = function(z) cat("ERROR", conditionMessage(z), "\n")); invisible(r) }
x <- as.numeric(lh)
t1("ses simple", { f <- ses(x, initial = "simple", h = 2, level = 95); print(f$model$sigma2); print(f$model$par); print(f$lower); print(f$upper); print(sum((x - fitted(f))^2)) })
y <- x[1:20]; y[c(3, 7, 8, 13)] <- NA
f <- naive(ts(y)); print(residuals(f)); print(accuracy(f))
print(acf(residuals(f), na.action = na.pass, plot = FALSE)$acf[2])
library(Ckmeans.1d.dp)
u <- c(1,2,3,10,11,12,20,21,22,5,15,16,25,30); w <- c(1,2,3,1,2,3,1,2,3,0,0,0,0,0)
for (k in 1:3) {
  set.seed(k); u <- round(runif(9, 0, 30), 1); w <- sample(1:3, 9, TRUE); z <- round(runif(5, 0, 30), 1)
  cat("data", format(u, nsmall = 1), "|", w, "|", format(z, nsmall = 1), "\n")
  a <- Ckmeans.1d.dp(c(u, z), c(1, 6), c(w, rep(0, 5))); b <- Ckmeans.1d.dp(u, c(1, 6), w)
  print(length(a$size)); print(length(b$size)); print(a$BIC); print(b$BIC)
}
