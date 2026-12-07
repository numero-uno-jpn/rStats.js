# 1.35.1 P3b (continued): the rank intervals of summary.rq with one residual degree of freedom (cases summary.rq#122 and
# #160 of fuzz1351-regression-rq): R at several levels, and with the response moved off the exact fit. Public calls only.
suppressPackageStartupMessages(library(quantreg))
show <- function(d, label) for (lv in c(0.5, 0.6, 0.7, 0.8, 0.9)) {
  s <- tryCatch(summary(rq(y ~ x1 + g, data = d), se = "rank", alpha = 1 - lv)$coefficients, error = function(e) conditionMessage(e))
  cat(label, "level", lv, ":", if (is.character(s)) s else format(as.vector(t(s)), digits = 10), "\n")
}
d1 <- data.frame(y = c(95.367434887886049,95.367436273574825,95.36743733596802,95.367434888839725,95.367638835725785,95.367437914848324), x1 = c(4.454612731933594e-06,9.8152160644531248e-06,8.7776184082031256e-06,7.5750350952148434e-06,6.5879821777343753e-06,NA), g = c("a","a","a","c","b","c"))
show(d1, "#122")
d2 <- data.frame(y = c(7.1153640747070315e-06,7.1153640747070315e-06,7.1153640747070315e-06,7.1153640747070315e-06,7.1153640747070315e-06), x1 = c(1.2856483459472656e-05,1.6355514526367186e-05,1.1527061462402344e-05,1.0157585144042969e-05,1.1395454406738281e-05), g = c("a","a","c","b","a"))
show(d2, "#160")
d2$y <- d2$y + c(1, -1, 2, -2, 0.5) * 1e-7
show(d2, "#160 moved")
