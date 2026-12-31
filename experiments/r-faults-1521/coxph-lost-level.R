# survfit(coxph) with newdata where a character column has a level that only rows left out for a missing value have
suppressMessages(library(survival))
set.seed(2); n <- 30
e <- data.frame(x = round(rnorm(n), 2), g = rep(c("a", "b", "c"), c(14, 15, 1)), time = round(rexp(n, 0.1), 1) + 0.1, status = 1)
e$x[30] <- NA
f <- coxph(Surv(time, status) ~ x + g, data = e); print(coef(f)); print(f$xlevels)
print(tryCatch(survfit(f, newdata = data.frame(x = 0, g = "a"))$surv[1:3], error = function(z) conditionMessage(z)))
print(tryCatch(predict(f, newdata = data.frame(x = 0, g = "a")), error = function(z) conditionMessage(z)))
f2 <- coxph(Surv(time, status) ~ x + g, data = e[-30, ]); print(coef(f2)); print(survfit(f2, newdata = data.frame(x = 0, g = "a"))$surv[1:3])
