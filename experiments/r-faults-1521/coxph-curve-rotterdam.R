suppressMessages(library(survival))
set.seed(1); n <- 40
d <- data.frame(temp = round(rnorm(n, 36.8, 0.5), 1), g = rep(c("A", "B"), each = n / 2))
d$time <- round(rexp(n, 0.02 * exp(1.5 * (d$temp - 36.8) * (d$g == "B"))), 1) + 0.1
cat(paste(d$temp, collapse = ","), "\n"); cat(paste(d$time, collapse = ","), "\n")
d$status <- rep(1, n)
fit <- coxph(Surv(time, status) ~ temp * g, data = d)
a <- survfit(fit, newdata = data.frame(temp = 37, g = "B"))
print(a)
cat("cumhaz", signif(a$cumhaz[c(1, 2, 20)], 7), "surv", a$surv[c(1, 2, 20)], "lower", a$lower[1:2], "upper", a$upper[1:2], "std.err", a$std.err[1:2], "\n")
print(summary(a, times = c(5, 50))$surv)
nd <- data.frame(temp = 37, g = "A"); b <- survfit(fit, newdata = nd); cat("group A", signif(b$surv[1:3], 6), exp(-b$cumhaz[1:3]), "\n")
p <- data.frame(temp = 37, g = "B", time = 5, status = 1); cat("predict type survival", predict(fit, newdata = p, type = "survival"), "\n")
# a data set of the package: age and the ECOG score of the lung data, and calendar year in rotterdam
l <- transform(subset(lung, ph.ecog < 3), sex = factor(sex))
f <- coxph(Surv(time, status) ~ wt.loss + ph.karno * sex, data = l)
s <- survfit(f, newdata = data.frame(wt.loss = 5, ph.karno = 80, sex = "2")); cat("lung", max(abs(s$surv - exp(-s$cumhaz))), "\n")
r <- transform(rotterdam, chemo = factor(chemo)); f <- coxph(Surv(dtime, death) ~ year * chemo + age, data = r)
s <- survfit(f, newdata = data.frame(year = 1988, chemo = "1", age = 50)); cat("rotterdam year * chemo", max(abs(s$surv - exp(-s$cumhaz))), signif(range(s$surv), 5), signif(range(exp(-s$cumhaz)), 5), " coef", signif(coef(f), 4), "\n")
