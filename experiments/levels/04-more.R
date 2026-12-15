# levels 1.45.1 probe 4: survivalROC's reading of a 1/2 status, BTm with a character outcome, a formula with 0/1/2
suppressPackageStartupMessages({ library(survival); library(survivalROC); library(BradleyTerry2) })
run <- function(label, expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  cat(sprintf("%-30s %s%s\n", label, if (is.character(r)) r else paste(sprintf("%.15g", r), collapse = " "),
    if (length(w)) paste0("  [W] ", paste(unique(w), collapse = " | ")) else ""))
}
time <- c(5, 8, 12, 12, 15, 20, 22, 25, 30, 31, 35, 40, 42, 45, 50, 60)
s01 <- c(1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0)
x <- c(0.5, 1.2, -0.3, 0.8, 1.5, -1, 0.2, 0.9, -0.5, 1.1, 0.3, -0.8, 1.4, 0, -0.2, 0.6)
run("survivalROC KM 12", survivalROC(Stime = time, status = s01 + 1, marker = x, predict.time = 30, method = "KM")$AUC)
run("survivalROC KM 1-s (flip)", survivalROC(Stime = time, status = 1 - s01, marker = x, predict.time = 30, method = "KM")$AUC)
run("survivalROC KM 2*s", survivalROC(Stime = time, status = 2 * s01, marker = x, predict.time = 30, method = "KM")$AUC)
run("survivalROC NNE 12", survivalROC(Stime = time, status = s01 + 1, marker = x, predict.time = 30, span = 0.25)$AUC)
run("survivalROC NNE flip", survivalROC(Stime = time, status = 1 - s01, marker = x, predict.time = 30, span = 0.25)$AUC)
# a formula with 0/1/2: Surv reads 1/2 (largest 2) and makes the 0s NA
s012 <- c(1, 0, 2, 2, 0, 1, 2, 1, 2, 0, 1, 2, 1, 2, 0, 1)
run("survfit formula 012 surv", survfit(Surv(time, s012) ~ 1)$surv)
run("survfit formula 012 n", survfit(Surv(time, s012) ~ 1)$n)
run("coxph formula 012", coef(coxph(Surv(time, s012) ~ x)))
# BTm with a character outcome
d <- data.frame(p1 = factor(c("a", "b", "c", "a", "b", "c"), levels = c("a", "b", "c")),
  p2 = factor(c("b", "c", "a", "c", "a", "b"), levels = c("a", "b", "c")), won = c(1, 0, 1, 1, 0, 0))
run("BTm numeric", coef(BTm(won, p1, p2, data = d)))
d$wonc <- c("1", "0", "1", "1", "0", "0")
run("BTm character", coef(BTm(wonc, p1, p2, data = d)))
