# summary.survfit(times =): n.event summed over the times, against a count. Numbers of R only.
library(survival)
t <- c(1, 2, 3, 4, 5, 6, 7, 8); e <- c(1, 1, 0, 1, 1, 0, 1, 1)
f <- survfit(Surv(t, e) ~ 1)
for (at in list(c(0, 4, 8), c(0, 4, 8, 12), c(4, 4, 8), c(0, 0, 8), c(2, 5))) for (x in c(FALSE, TRUE)) {
  s <- summary(f, times = at, extend = x)
  cat("times", at, "extend", x, "| time", s$time, "| n.event", s$n.event, "| cumulative", cumsum(s$n.event), "| counted", sapply(s$time, function(u) sum(e[t <= u])), "\n")
}
