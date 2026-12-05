# 1.35.1 P3s: R's values for the regression tests of test/check1351Fixes-p3s.test.ts (BTm): the saturation warning
# with player covariates (three players, all pairs three times; x and z given), and qvcalc where the fit on the log
# scale stalled (the contests of fuzz1351-regression-btm case 73, cauchit). Public calls only.
suppressPackageStartupMessages({ library(BradleyTerry2); library(qvcalc) })
w <- function(expr) { ws <- character(0); v <- withCallingHandlers(expr, warning = function(c) { ws <<- c(ws, conditionMessage(c)); invokeRestart("muffleWarning") }); list(v = v, w = ws) }
lev <- c("a", "b", "c")
D <- data.frame(win1 = c(2, 1, 3), win2 = c(1, 2, 0)); D$player1 <- factor(c("a", "a", "b"), lev); D$player2 <- factor(c("b", "c", "c"), lev)
P <- data.frame(x = c(0.5, -1.2, 0.3), z = c(1, 0.2, -0.7))
dat <- list(contests = D, predictors = P)
r <- w(BTm(cbind(win1, win2), player1, player2, ~ x[..], data = dat)); cat("x", sprintf("%.15g", coef(r$v)), "|", r$w, "\n")
r <- w(BTm(cbind(win1, win2), player1, player2, ~ x[..] + z[..], data = dat)); cat("xz", sprintf("%.15g", coef(r$v)), "|", r$w, "\n")
r <- w(BTm(cbind(win1, win2), player1, player2, ~ x[..] + z[..] + (1 | ..), data = dat)); cat("xzR", sprintf("%.15g", coef(r$v)), "sigma", r$v$sigma, "|", r$w, "\n")
lv <- c("p01", "p02", "p04", "p05")
E <- data.frame(win1 = c(7, 2, 3, NA), win2 = c(1, 7, 1, NA))
E$player1 <- factor(c("p04", "p01", "p02", "p01"), lv); E$player2 <- factor(c("p05", "p04", "p01", "p02"), lv)
q <- qvcalc(BTabilities(BTm(cbind(win1, win2), player1, player2, data = E, family = binomial(link = "cauchit"))))
cat("qv", sprintf("%.15g", q$qvframe$quasiVar), "\n")
