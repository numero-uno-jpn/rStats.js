# 1.44.4, probe 4: the GLM deep review of timeseries2b, G1: supsmu with unit weights at extreme x, and at ordinary x.
p17 <- function(v) paste(sprintf("%.17g", v), collapse = " ")
x <- c(1e300, 1e300 + 1e297, 1e300 + 2e297, 1e300 + 3e297); y <- c(1, 2, 3, 4)
r <- tryCatch(supsmu(x, y, span = 0.5)$y, error = function(e) conditionMessage(e)); cat("plain", if (is.numeric(r)) p17(r) else r, "\n")
r <- tryCatch(supsmu(x, y, span = 0.5, wt = rep(1, 4))$y, error = function(e) conditionMessage(e)); cat("wt 1", if (is.numeric(r)) p17(r) else r, "\n")
x2 <- c(1, 2, 3, 4, 5, 6, 7, 8); y2 <- c(2, 1, 4, 3, 6, 5, 8, 9)
cat("ordinary plain", p17(supsmu(x2, y2, span = 0.5)$y), "\n")
cat("ordinary wt 1", p17(supsmu(x2, y2, span = 0.5, wt = rep(1, 8))$y), "\n")
x3 <- x2 * 1e150 + 1e160
r <- tryCatch(supsmu(x3, y2, span = 0.5)$y, error = function(e) conditionMessage(e)); cat("1e150 plain", if (is.numeric(r)) p17(r) else r, "\n")
r <- tryCatch(supsmu(x3, y2, span = 0.5, wt = rep(1, 8))$y, error = function(e) conditionMessage(e)); cat("1e150 wt 1", if (is.numeric(r)) p17(r) else r, "\n")
