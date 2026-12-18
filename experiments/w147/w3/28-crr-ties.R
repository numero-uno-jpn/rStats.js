# W3 batch 2, UNRESOLVED-surv-1: crr on case 311 of fuzz1351-tests-surv (failure times with ties, three of them 0, a
# censoring at 0, an outlying time) against the Fine-Gray model fitted as a weighted Cox model (survival's finegray
# and coxph), and with the zero times moved off 0. Public calls only.
suppressPackageStartupMessages({ library(cmprsk); library(survival) })
g <- function(x) paste(sprintf("%.10g", x), collapse = " ")
ft <- c(1.33514404296875e-05, 1.52587890625e-05, NA, 0, 1.9073486328125e-06, 0.00038194656372070312, 3.814697265625e-06, 3.814697265625e-06, 0, 3.814697265625e-06, 3.814697265625e-06, 0, 1.33514404296875e-05, 3.4332275390625e-05, 3.814697265625e-06)
fs <- c(1, 2, 2, 1, 1, 1, 2, 2, 2, 2, 1, 0, 2, 2, 0)
x1 <- c(0.31, 0.62, -0.6, 0.13, 1.46, -0.63, 1.52, -0.95, -0.62, -0.71, 0.39, 0.45, 0.87, 1.53, 0.63)
x2 <- c(1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1)
ok <- !is.na(ft)
fit_crr <- function(t) { f <- NULL; invisible(capture.output(f <- crr(t[ok], fs[ok], cbind(x1, x2)[ok, ], failcode = 2, cencode = 0))); f }
fit_fg <- function(t) {
  d <- data.frame(t = t[ok], s = factor(fs[ok], 0:2), x1 = x1[ok], x2 = x2[ok])
  fg <- finegray(Surv(t, s) ~ ., data = d, etype = "2")
  coxph(Surv(fgstart, fgstop, fgstatus) ~ x1 + x2, data = fg, weight = fgwt)
}
for (lab in c("as recorded", "zeros at 1e-7", "times times 2^20")) {
  t <- if (lab == "as recorded") ft else if (lab == "zeros at 1e-7") ifelse(ft == 0, 1e-7, ft) else ft * 2^20
  a <- fit_crr(t); b <- tryCatch(coef(fit_fg(t)), error = function(e) conditionMessage(e))
  cat(lab, ": crr", g(a$coef), "loglik", g(a$loglik), "| finegray + coxph", if (is.character(b)) b else g(b), "\n")
}
cat("== which zero matters (crr only)\n")
z <- which(ft == 0)
cat("zero rows", z, "status", fs[z], "\n")
for (lab in c("censored zero at 1e-7", "failure zeros at 1e-7", "zero rows left out", "censored zero left out")) {
  t <- ft; keep <- ok
  if (lab == "censored zero at 1e-7") t[z[fs[z] == 0]] <- 1e-7
  if (lab == "failure zeros at 1e-7") t[z[fs[z] != 0]] <- 1e-7
  if (lab == "zero rows left out") keep <- ok & !(ft %in% 0)
  if (lab == "censored zero left out") keep <- ok & !(ft %in% 0 & fs == 0)
  f <- NULL; invisible(capture.output(f <- crr(t[keep], fs[keep], cbind(x1, x2)[keep, ], failcode = 2, cencode = 0)))
  cat(lab, ": crr", g(f$coef), "loglik", g(f$loglik), "\n")
}
