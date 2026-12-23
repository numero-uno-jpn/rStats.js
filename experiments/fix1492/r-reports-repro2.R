# Report candidates from the mechanical search (block K)
print("wilcox.test: limits of the same data in two units, normal approximation")
x <- c(14, 17, 12, 19, 25, 21, 15, 30, 28, 11); y <- c(18, 24, 22, 31, 27, 29, 35, 20, 33, 26)
for (u in c(1, 1e-3, 1e-6)) { r <- wilcox.test(x * u, y * u, conf.int = TRUE, exact = FALSE); print(c(u, r$p.value, r$conf.int / u, r$estimate / u)) }
print("arima: sigma2 of a differenced series at two levels")
set.seed(3); z <- cumsum(rnorm(60, 0, 4)) + 100
for (k in c(0, 45000)) { f <- arima(z + k, order = c(0, 1, 1)); print(c(k, coef(f), f$sigma2, f$loglik)) }
print("survfit of a Cox model x * z with x + 45000")
library(survival)
t <- c(3, 8, 5, 12, 9, 14, 2, 7, 11, 6, 4, 10); e <- c(1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0); v <- c(5, 9, 7, 4, 12, 8, 3, 10, 6, 11, 2, 13); g <- c(0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0)
for (k in c(0, 45000)) { d <- data.frame(t, e, v = v + k, g); m <- coxph(Surv(t, e) ~ v * g, d); r <- tryCatch(survfit(m, newdata = data.frame(v = 6 + k, g = 1))$surv, error = function(c) conditionMessage(c)); print(r) }
# The second and third parts (arima at another level, survfit of x * z) did not show a fault with these data: no candidate made of them.
