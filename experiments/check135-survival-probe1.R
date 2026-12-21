# 1.35.0 fuzz135-survival, probe 1 (experiments/check135-survival-log.md): the columns of summary(survfit(...))$table
# for (start, stop] data with and without id, and with groups. Public calls only.
suppressPackageStartupMessages({ library(survival) })
d <- data.frame(start = c(0, 2, 0, 0, 3, 0), t = c(2, 5, 4, 3, 6, 7), s = c(0, 1, 1, 0, 1, 0),
  id = c("a", "a", "b", "c", "c", "d"), g = c("x", "x", "y", "x", "x", "y"))
f1 <- survfit(Surv(start, t, s) ~ 1, data = d, id = id)
print(colnames(summary(f1)$table)); print(names(summary(f1)$table)); print(summary(f1)$table)
f2 <- survfit(Surv(start, t, s) ~ g, data = d, id = id)
print(summary(f2)$table)
f3 <- survfit(Surv(start, t, s) ~ g, data = d)
print(summary(f3)$table)
print(summary(f2, censored = TRUE))
print(names(summary(f2, censored = TRUE)))
