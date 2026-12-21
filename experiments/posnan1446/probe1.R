# 1.44.6: R's answer to NA given to the positional arguments that rStats.js got wrong with NaN
# (experiments/posnan1446-log.md). Only exported functions called; outputs printed.
suppressPackageStartupMessages({ library(forecast); library(qcc) })
show <- function(tag, expr) {
  r <- tryCatch(withCallingHandlers(expr, warning = function(w) { cat(tag, "WARNING:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
                error = function(e) paste("ERROR:", conditionMessage(e)))
  cat(tag, ":", paste(format(unlist(r)), collapse = " "), "\n")
}
x <- c(3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4)
show("ma order 3", ma(x, 3))
show("ma order NA", ma(x, NA))
show("ma order NA_real_", ma(x, NA_real_))
show("ma order NaN", ma(x, NaN))
show("ma order 0", ma(x, 0))
show("ma order -2", ma(x, -2))
show("ma order 2.5", ma(x, 2.5))
s <- c(4, 4, 4, 4, 4, 4, 4, 4, 9)
q1 <- qcc(s, type = "xbar.one", center = 3, std.dev = 1, plot = FALSE)
show("qcc center 3 violations", q1$violations)
q2 <- tryCatch(qcc(s, type = "xbar.one", center = NA, std.dev = 1, plot = FALSE), error = function(e) paste("ERROR:", conditionMessage(e)))
if (is.character(q2)) cat("qcc center NA :", q2, "\n") else { show("qcc center NA center", q2$center); show("qcc center NA limits", q2$limits); show("qcc center NA violations", q2$violations) }
show("shewhart.rules on q1", shewhart.rules(q1))
q3 <- q1; q3$center <- NA
show("shewhart.rules center NA", shewhart.rules(q3))
q4 <- q1; q4$center <- NaN
show("shewhart.rules center NaN", shewhart.rules(q4))
show("power.free1way.test n 20", power.free1way.test(n = 20, delta = 0.5)$power)
show("power.free1way.test n NA", power.free1way.test(n = NA, delta = 0.5)$power)
show("power.free1way.test n NaN", power.free1way.test(n = NaN, delta = 0.5)$power)
