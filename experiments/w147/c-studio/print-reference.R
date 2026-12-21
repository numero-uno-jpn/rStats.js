# 1.47.0 C (rStats Studio, 1.46.0 feedback): the printed output of cmprsk timepoints (with a time outside a curve
# observation) and of forecast on an arima fit of stats. Only the printed output of public calls (clean room).
# glm's summary and meta's metacum are in experiments/levels146/10-format-b2/print-reference.txt (sections 1 and 4).
options(width = 100)
suppressPackageStartupMessages({ library(cmprsk); library(forecast) })

cat("== C2 timepoints (two groups, two causes; 20 is beyond the observation)\n")
ftime <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14)
fstatus <- c(1, 2, 0, 1, 1, 2, 0, 1, 2, 1, 0, 1, 2, 1)
grp <- rep(c("A", "B"), 7)
ci <- cuminc(ftime, fstatus, grp)
tp <- timepoints(ci, c(2, 5, 10, 20))
print(tp)
cat("-- str\n"); str(tp)

cat("== C4 forecast of a stats arima fit\n")
y <- ts(c(112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118, 115, 126, 141, 135, 125, 149, 170, 170, 158, 133, 114, 140))
fit <- stats::arima(y, order = c(1, 0, 0))
print(fit)
fc <- forecast(fit, h = 3, level = 95)
print(fc)
cat("-- mean, lower, upper (17 digits)\n")
print(format(as.numeric(fc$mean), digits = 17)); print(format(as.numeric(fc$lower), digits = 17)); print(format(as.numeric(fc$upper), digits = 17))
cat("-- order (2, 1, 1)\n")
fc2 <- forecast(stats::arima(y, order = c(2, 1, 1)), h = 3, level = c(80, 95))
print(fc2)
print(format(as.numeric(fc2$mean), digits = 17))
