# W3 batch 4, reg-2 (third experiment of the item, after check1351-p3b-rqprobe4 and the fuzz record): quantreg's rank
# intervals (summary.rq, se = "rank") with one residual degree of freedom on designed data: generic values (no ties,
# no constant), p = 2 on 3 rows and p = 3 on 4 rows, levels 0.5 / 0.8 / 0.9 / 0.95, iid TRUE and FALSE; then the two
# fuzz cases (#122: 5 complete rows of y ~ x1 + g with an outlier near 95.367; #160: a constant y). Public calls only.
suppressPackageStartupMessages(library(quantreg))
options(digits = 15, width = 200)
show <- function(lab, f, alpha, iid) {
  s <- tryCatch(withCallingHandlers(summary(f, se = "rank", alpha = alpha, iid = iid)$coefficients,
    warning = function(w) { cat("  WARNING", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }), error = function(e) conditionMessage(e))
  cat(sprintf("%-10s alpha %.2f iid %-5s ", lab, alpha, iid))
  if (is.character(s)) cat("ERROR", s, "\n") else cat(paste(apply(s, 1, function(r) paste(sprintf("%.10g", r), collapse = " ")), collapse = " | "), "\n")
}
A <- data.frame(x = c(1, 2.5, 4.1), y = c(1.3, 2.2, 4.9))
B <- data.frame(x1 = c(1, 2.5, 4.1, 5.2), x2 = c(0.3, -1.1, 0.8, 0.2), y = c(1.3, 2.2, 4.9, 3.1))
C <- data.frame(x = c(1, 2.5, 4.1, 5.2, 6.3), y = c(1.3, 2.2, 4.9, 3.1, 7.7))
fA <- rq(y ~ x, data = A); fB <- rq(y ~ x1 + x2, data = B); fC <- rq(y ~ x, data = C)
for (iid in c(TRUE, FALSE)) for (a in c(0.5, 0.2, 0.1, 0.05)) { show("A n3 p2", fA, a, iid); show("B n4 p3", fB, a, iid); show("C n5 p2", fC, a, iid) }
d122 <- data.frame(y = c(95.367434887886049, 95.367436273574825, 95.36743733596802, 95.367434888839725, 95.367638835725785, 95.367437914848324),
  x1 = c(4.454612731933594e-06, 9.8152160644531248e-06, 8.7776184082031256e-06, 7.5750350952148434e-06, 6.5879821777343753e-06, NA),
  g = factor(c("a", "a", "a", "c", "b", "c"), levels = c("a", "b", "c")))
d160 <- data.frame(y = rep(7.1153640747070315e-06, 5), x1 = c(1.2856483459472656e-05, 1.6355514526367186e-05, 1.1527061462402344e-05, 1.0157585144042969e-05, 1.1395454406738281e-05),
  g = factor(c("a", "a", "c", "b", "a"), levels = c("a", "b", "c")))
f122 <- rq(y ~ x1 + g, data = d122); f160 <- rq(y ~ x1 + g, data = d160)
for (a in c(0.5, 0.2, 0.1)) { show("#122", f122, a, TRUE); show("#160", f160, a, TRUE) }
# #122 rescaled exactly: y - 95.367431640625 (2^-20 times 1e8, Sterbenz) and x1 times 2^17
e122 <- d122; e122$y <- d122$y - 95.367431640625; e122$x1 <- d122$x1 * 2^17
show("#122 resc", rq(y ~ x1 + g, data = e122), 0.5, TRUE)
