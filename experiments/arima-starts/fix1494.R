# The series of test/fix1494.test.ts, (2,0,2)(1,1,0)12: R's own ML fit, its likelihood at the estimates of rStats.js, and its fit from near them
y <- read.csv("/w/one-y.csv")$y; b <- read.csv("/w/one-c.csv")$v; so <- list(order = c(1, 1, 0), period = 12)
own <- arima(y, order = c(2, 0, 2), seasonal = so, method = "ML")
at <- suppressWarnings(arima(y, order = c(2, 0, 2), seasonal = so, method = "ML", fixed = b, transform.pars = FALSE))
cat("own", own$loglik, "\nat ours", at$loglik, "\n")
from <- tryCatch(suppressWarnings(arima(y, order = c(2, 0, 2), seasonal = so, method = "ML", init = b * c(0.98, 0.98, 0.95, 0.9, 1))), error = function(e) NULL)
if (is.null(from)) cat("from near ours: R stops with an error\n") else { cat("from near ours", from$loglik, "\n"); print(from$coef, digits = 7) }
