d <- data.frame(time=c(0.17999999999999999,0.156,0.034000000000000002,1.869,0.79800000000000004,0.19700000000000001,0.152,1.0309999999999999,0.22600000000000001), status=c(1,0,1,0,0,0,0,1,1), x=c(4.859,4.859,4.859,4.859,4.859,4.859,4.859,104.85899999999999,4.859), S=factor(c("s01","s01","s01","s02","s02","s02","s03","s03","s03")))
suppressMessages(library(coxme))
for (e in c(0, -24, -28, -40, -100, -245)) {
  dd <- d; dd$x <- d$x * 2^e; dd$time <- d$time * 2^e
  r <- tryCatch(withCallingHandlers({ f <- coxme(Surv(time, status) ~ x + (1 | S), data = dd); cat(e, "coef*s", fixef(f) * 2^e, "var", unlist(VarCorr(f)), "loglik", f$loglik, "\n") },
    warning = function(w) { cat("  warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }), error = function(err) cat(e, "error", conditionMessage(err), "\n"))
}
