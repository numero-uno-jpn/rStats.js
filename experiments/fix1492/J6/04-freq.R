options(digits = 8, warn = 1)
suppressPackageStartupMessages(library(forecast))
t1 <- function(label, e) { cat("##", label, "\n"); r <- tryCatch(e, error = function(z) cat("ERROR", conditionMessage(z), "\n")); invisible(r) }
set.seed(1); u <- round(10*sin(2*pi*(1:80)/7) + rnorm(80), 3); print(u, digits = 10)
for (f in c(6, 6.2, 6.9, 7)) {
  t1(paste("Arima", f), print(Arima(ts(u, frequency = f), order = c(1,0,0), seasonal = c(0,1,0))))
  t1(paste("arima", f), print(arima(ts(u, frequency = f), order = c(1,0,0), seasonal = c(0,1,0))))
  t1(paste("auto", f), print(auto.arima(ts(u, frequency = f))))
  t1(paste("nsdiffs", f), print(nsdiffs(ts(u, frequency = f))))
}
u2 <- as.numeric(Nile); u2[c(7, 15)] <- NA
print(ndiffs(ts(u2)))
v <- round(100 + cumsum(c(0.3,-1.2,0.8,1.9,-0.4,0.2,-1.5,0.9,1.1,-0.6,2.1,0.4,-0.9,0.3,1.3,-0.2,0.6,-1.8,0.5,1.4,0.1,-0.3,0.8,-1.1,0.7,1.6,-0.5,0.2,1.2,-0.8,0.4,0.9)) + rep(c(3,-1,-4,2), 8), 1)
v[c(6, 17, 18)] <- NA
t1("auto NA m4", { a <- auto.arima(ts(v, frequency = 4), trace = TRUE); print(a) })
packageVersion("forecast")
