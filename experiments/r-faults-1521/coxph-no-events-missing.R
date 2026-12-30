suppressMessages(library(survival))
d <- data.frame(x = c(1.2, 0.4, NA, 1.7, 0.9, 1.5, 0.3, 2.4, 1.1, 0.8), s = rep(c("u", "v"), 5), time = c(2.4, 87.2, 8.9, 157.6, 18.3, 32.9, 250, 5.2, 9.9, 125.6), status = 0)
for (k in 1:2) { e <- if (k == 1) d else d[-3, ]; for (rhs in c("x", "x + strata(s)")) for (w in 1:2) { f <- coxph(as.formula(paste("Surv(time, status) ~", rhs)), data = e)
  cat(if (k == 1) "missing" else "row removed", "|", rhs, "|", if (w == 1) "survfit" else "newdata", "|", tryCatch({ s <- if (w == 1) survfit(f) else survfit(f, newdata = data.frame(x = c(1, 2), s = c("u", "v"))); paste("surv", paste(unique(as.vector(s$surv)), collapse = " ")) }, error = function(z) conditionMessage(z)), "\n") } }
