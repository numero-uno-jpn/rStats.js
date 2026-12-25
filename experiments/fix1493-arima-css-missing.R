# CSS with a missing value: which observations enter R's objective? (outputs only)
y <- as.numeric(lh)
y1 <- y; y1[20] <- NA
y2 <- y1; y2[30:48] <- y2[30:48] * 5 + 3           # everything after the gap changed
y3 <- y1; y3[5] <- y3[5] + 1                       # one value before the gap changed
f <- function(z, o, ...) { a <- arima(z, order = o, method = "CSS", ...); c(coef(a), sigma2 = a$sigma2, loglik = a$loglik, nobs = a$nobs, nres = sum(!is.na(residuals(a)))) }
for (o in list(c(0,0,1), c(1,0,1), c(1,0,0))) { cat("order", o, "\n"); print(rbind(gap = f(y1, o), after = f(y2, o), before = f(y3, o), prefix = f(y[1:19], o)), digits = 8) }
cat("fixed ma1 = 0.5, mean 2.4\n")
a <- arima(y1, order = c(0,0,1), method = "CSS", fixed = c(0.5, 2.4), transform.pars = FALSE)
e <- numeric(19); p <- 0; for (t in 1:19) { p <- e[t] <- (y[t] - 2.4) - 0.5 * p }
print(c(sigma2 = a$sigma2, prefix = mean(e^2)), digits = 10); print(residuals(a), digits = 4)
