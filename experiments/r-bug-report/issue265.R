cat(R.version.string, R.version$platform, "\n")
# R130
x <- 1:12
y <- c(4, 2, 2, 2, 2, 4, 2, 1, 2, 1, 1, 1) / 10
i <- c(3, 6, 7, 8, 9, 12)
y[i] <- (y[i] + 0.7) - 0.7
print(length(unique(y)))
print(cor.test(x, y, method = "kendall", exact = FALSE)$statistic, digits = 10)
# R134
d <- npk
d$x <- 1:24
d$x[3] <- NA
try(aov(yield ~ N + x + Error(block), d), outFile = stdout())
d$block[10] <- NA
print(summary(aov(yield ~ N + x + Error(block), d)))
print(summary(aov(yield ~ N + x + Error(block), na.omit(d))))
# R135
f <- function(p, k) sum((p / k)^4)
k <- 1e-3
print(optimHess(k, f, k = k, control = list(parscale = k)) * k^2)
print(optimHess(k, f, k = k) * k^2)
set.seed(1)
z <- round(rnorm(24, 1.2, 0.12), 2)
print(sqrt(arima(z)$var.coef))
print(sqrt(arima(z * 1e8)$var.coef) / 1e8)
try(arima(z * 1e10), outFile = stdout())
