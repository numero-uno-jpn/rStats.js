# survfit() of a coxph fit with newdata: the survival is a step function of rounding, and does not agree with
# its own cumulative hazard, where the reference profile (the means) is far from the new one.
suppressMessages(library(survival))
print(packageVersion("survival"))
set.seed(1)
n <- 40
d <- data.frame(temp = round(rnorm(n, 36.8, 0.5), 1), g = rep(c("A", "B"), each = n / 2))
d$time <- round(rexp(n, 0.02 * exp(1.5 * (d$temp - 36.8) * (d$g == "B"))), 1) + 0.1
d$status <- rep(1, n)
for (form in c("temp * g", "temp + g")) {
  fit <- coxph(as.formula(paste("Surv(time, status) ~", form)), data = d)
  nd <- data.frame(temp = 37, g = "B")
  a <- survfit(fit, newdata = nd)
  e <- transform(d, temp = temp - 36.8)
  b <- survfit(coxph(as.formula(paste("Surv(time, status) ~", form)), data = e), newdata = data.frame(temp = 0.2, g = "B"))
  cat("\n##", form, " means of the columns:", signif(fit$means, 5), " coefficients:", signif(coef(fit), 5), "\n")
  print(utils::head(cbind(time = a$time, surv = a$surv, exp_minus_cumhaz = exp(-a$cumhaz), surv_centred = b$surv), 12), digits = 7)
  cat("largest |surv - exp(-cumhaz)|:", max(abs(a$surv - exp(-a$cumhaz))), " after centring:", max(abs(b$surv - exp(-b$cumhaz))), "\n")
  cat("distinct values of surv:", length(unique(a$surv)), "of", length(a$surv), "deaths at distinct times\n")
}
# how far it goes, with a stronger slope or a covariate further from 0 (a year)
for (k in c(0, 37, 100, 500, 2000)) {
  s <- transform(d, temp = temp - 36.8 + k)
  fit <- coxph(Surv(time, status) ~ temp * g, data = s)
  a <- survfit(fit, newdata = data.frame(temp = k + 0.2, g = "B"))
  cat("temp around", k, ": largest |surv - exp(-cumhaz)| =", signif(max(abs(a$surv - exp(-a$cumhaz))), 3), " first and median survival", signif(a$surv[c(1, 20)], 6), " exp(-cumhaz)", signif(exp(-a$cumhaz[c(1, 20)]), 6), "\n")
}
