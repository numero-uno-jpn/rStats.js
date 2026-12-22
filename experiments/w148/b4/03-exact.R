suppressPackageStartupMessages(library(survival))
lu <- lung[1:60, c("time","status","age","sex","ph.ecog")]; lu <- na.omit(lu)
lu$time <- round(lu$time / 40)  # many ties
set.seed(2); lu$w <- sample(1:3, nrow(lu), TRUE)
a <- coxph(Surv(time, status) ~ age + sex, data = lu, ties = "exact")
print(a); print(a$loglik); print(a$score); print(a$iter)
b <- try(coxph(Surv(time, status) ~ age + sex, data = lu, ties = "exact", weights = w))
rep_ <- lu[rep(seq_len(nrow(lu)), lu$w), ]
print(coef(coxph(Surv(time, status) ~ age + sex, data = rep_, ties = "exact")))
c1 <- coxph(Surv(time, status) ~ age + strata(sex), data = lu, ties = "exact"); print(c1$loglik); print(coef(c1))
d <- try(coxph(Surv(time, status) ~ age + sex, data = lu, ties = "exact", robust = TRUE))
cat("resid:\n"); print(try(head(residuals(a, type = "martingale"), 3))); print(try(head(residuals(a, type = "score"), 3))); print(try(head(residuals(a, type = "schoenfeld"), 3)))
cat("counting:\n")
lu$s <- pmax(0, lu$time - 3); lu2 <- lu[lu$time > lu$s, ]
e <- coxph(Surv(s, time, status) ~ age + sex, data = lu2, ties = "exact"); print(e$loglik); print(coef(e))
print(try(survfit(a, newdata = data.frame(age = 60, sex = 1))$surv[1:5]))
print(a$n); print(a$nevent); print(try(cox.zph(a)$table))
