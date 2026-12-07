# 1.35.1 P3b (p3g): stats' loglin and MASS's loglm with a missing count in a table: every output and the warnings
# (rStats.js's loglin refused the table, its loglm returned NaN). Public calls only.
suppressPackageStartupMessages(library(MASS))
base <- array(c(5, 3, 8, 2, 6, 4, 7, 9), c(2, 2, 2), dimnames = list(A = c("a1", "a2"), B = c("b1", "b2"), C = c("c1", "c2")))
na1 <- base; na1[3] <- NA
w <- character(0)
l <- withCallingHandlers(loglin(na1, list(c(1, 2), 3), fit = TRUE, param = TRUE, print = FALSE),
  warning = function(cw) { w <<- c(w, conditionMessage(cw)); invokeRestart("muffleWarning") })
cat("loglin warnings:", length(w), paste(w, collapse = " | "), "\n")
str(l)
w <- character(0)
m <- withCallingHandlers(loglm(~ A*B + C, data = na1, fitted = TRUE, param = TRUE),
  warning = function(cw) { w <<- c(w, conditionMessage(cw)); invokeRestart("muffleWarning") })
cat("loglm warnings:", length(w), paste(w, collapse = " | "), "\n")
cat("loglm df", m$df, "lrt", m$lrt, "pearson", m$pearson, "deviance", deviance(m), "\n")
print(fitted(m)); str(m$param)
cat("anova:\n"); print(tryCatch(anova(m, loglm(~ A + B + C, data = na1)), error = function(e) conditionMessage(e)))
cat("loglin with a negative count:\n"); neg <- base; neg[3] <- -1
print(tryCatch(loglin(neg, list(c(1, 2), 3), fit = TRUE, print = FALSE)[c("lrt", "df")], error = function(e) conditionMessage(e), warning = function(e) paste("warning:", conditionMessage(e))))
cat("loglin with an infinite count:\n"); inf <- base; inf[3] <- Inf
print(tryCatch(loglin(inf, list(c(1, 2), 3), fit = TRUE, print = FALSE)[c("lrt", "df")], error = function(e) conditionMessage(e), warning = function(e) paste("warning:", conditionMessage(e))))
cat("loglin with a missing count in start:\n"); st <- array(1, c(2, 2, 2)); st[3] <- NA
print(tryCatch(loglin(base, list(c(1, 2), 3), start = st, fit = TRUE, print = FALSE)[c("lrt", "df", "fit")], error = function(e) conditionMessage(e), warning = function(e) paste("warning:", conditionMessage(e))))
