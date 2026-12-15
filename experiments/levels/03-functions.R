# levels 1.45.1 probe 3: survival functions with the 0/1, 1/2 and logical codings of the same data
suppressPackageStartupMessages({ library(survival); library(survivalROC); library(survRM2) })
options(digits = 15)
run <- function(label, expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  cat(sprintf("%-26s %s%s\n", label, if (is.character(r)) r else paste(sprintf("%.15g", r), collapse = " "),
    if (length(w)) paste0("  [W] ", paste(unique(w), collapse = " | ")) else ""))
}
time <- c(5, 8, 12, 12, 15, 20, 22, 25, 30, 31, 35, 40, 42, 45, 50, 60)
s01 <- c(1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0)
x <- c(0.5, 1.2, -0.3, 0.8, 1.5, -1, 0.2, 0.9, -0.5, 1.1, 0.3, -0.8, 1.4, 0, -0.2, 0.6)
g <- rep(c("a", "b"), 8)
arm <- rep(0:1, 8)
start <- floor(time / 3)
st <- rep(1:4, each = 4)
case01 <- c(1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0)
codings <- list(c01 = s01, c12 = s01 + 1, lgl = s01 == 1)
for (k in names(codings)) {
  s <- codings[[k]]
  run(paste("survfit", k), survfit(Surv(time, s) ~ g)$surv)
  run(paste("survdiff", k), survdiff(Surv(time, s) ~ g)$chisq)
  run(paste("coxph", k), { f <- coxph(Surv(time, s) ~ x); c(coef(f), f$loglik) })
  run(paste("coxph counting", k), { f <- coxph(Surv(start, time, s) ~ x); c(coef(f), f$loglik) })
  run(paste("survfit counting", k), survfit(Surv(start, time, s) ~ 1)$surv)
  run(paste("survreg", k), { f <- survreg(Surv(time, s) ~ x); c(coef(f), f$scale, f$loglik) })
  run(paste("survreg left", k), { f <- survreg(Surv(time, s, type = "left") ~ x); c(coef(f), f$scale, f$loglik) })
  run(paste("survivalROC KM", k), survivalROC(Stime = time, status = s, marker = x, predict.time = 30, method = "KM")$AUC)
  run(paste("survivalROC NNE", k), survivalROC(Stime = time, status = s, marker = x, predict.time = 30, span = 0.25)$AUC)
  run(paste("rmst2 default tau", k), { r <- rmst2(time, s, arm); c(r$tau, r$RMST.arm0$rmst[1], r$RMST.arm1$rmst[1]) })
  run(paste("rmst2 tau 40", k), { r <- rmst2(time, s, arm, tau = 40); c(r$tau, r$RMST.arm0$rmst[1], r$RMST.arm1$rmst[1]) })
}
cases <- list(c01 = case01, c12 = case01 + 1, lgl = case01 == 1)
for (k in names(cases)) {
  case <- cases[[k]]
  run(paste("clogit", k), { f <- clogit(case ~ x + strata(st)); c(coef(f), f$loglik) })
  run(paste("clogit approx", k), { f <- clogit(case ~ x + strata(st), method = "approximate"); c(coef(f), f$loglik) })
}
# rmst2: one arm 0/1-coded and the other 1/2-coded (the Surv object is built per arm)
mixed <- ifelse(arm == 1, s01 + 1, s01)
run("rmst2 mixed default tau", { r <- rmst2(time, mixed, arm); c(r$tau, r$RMST.arm0$rmst[1], r$RMST.arm1$rmst[1]) })
# a 1/2 arm whose largest time is an event (2) and the other's largest censored
s2 <- s01; s2[16] <- 1; s2[15] <- 0
run("rmst2 c01 b", { r <- rmst2(time, s2, arm); c(r$tau, r$RMST.arm0$rmst[1], r$RMST.arm1$rmst[1]) })
run("rmst2 c12 b", { r <- rmst2(time, s2 + 1, arm); c(r$tau, r$RMST.arm0$rmst[1], r$RMST.arm1$rmst[1]) })
run("rmst2 lgl b", { r <- rmst2(time, s2 == 1, arm); c(r$tau, r$RMST.arm0$rmst[1], r$RMST.arm1$rmst[1]) })
# survSplit: the event column it writes
d0 <- data.frame(time = time[1:6], x = x[1:6])
for (k in c("c01", "c12", "lgl", "c012", "c013", "chr")) {
  ev <- switch(k, c01 = s01[1:6], c12 = s01[1:6] + 1, lgl = s01[1:6] == 1, c012 = c(0, 1, 2, 1, 2, 0), c013 = c(0, 1, 3, 1, 0, 1), chr = c("1", "0", "1", "1", "0", "1"))
  d <- d0; d$status <- ev
  w <- character(0)
  r <- withCallingHandlers(tryCatch(survSplit(Surv(time, status) ~ ., data = d, cut = c(10, 15)), error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  cat(sprintf("%-26s %s%s\n", paste("survSplit", k), if (is.character(r)) r else paste(r$status, collapse = " "),
    if (length(w)) paste0("  [W] ", paste(unique(w), collapse = " | ")) else ""))
}
