# 1.29.0 experiment 10b: experiment 10 gave exact values with log.p = TRUE for q = (0.2, 0.25, 0.5); experiment 4's
# q (11 values with 0 and 1) gave multiples of 1/2000. Which q sets make the difference (log section 10).
suppressPackageStartupMessages(library(jsonlite))
q <- c(0, 0.1, 0.2, 0.25, 1 / 3, 0.4, 0.5, 0.6, 0.75, 0.9, 1)
f <- function(qq) { set.seed(1); r <- exp(psmirnov(qq, sizes = c(5, 7), log.p = TRUE)); list(p = r, sim = any(abs(r * 2000 - round(r * 2000)) < 1e-9 & r > 0 & abs(r - psmirnov(qq, sizes = c(5, 7))) > 1e-12)) }
out <- list(full = f(q), no0 = f(q[-1]), no01 = f(q[-(1:2)]), with0 = f(c(0, 0.25)), with01 = f(c(0.1, 0.25)), with1 = f(c(0.25, 1)),
  third = f(c(0.25, 1 / 3)), single0 = f(0), single01 = f(0.1), single25 = f(0.25), not_log_full = list(p = psmirnov(q, sizes = c(5, 7))))
cat(toJSON(out, auto_unbox = TRUE, digits = 8))
