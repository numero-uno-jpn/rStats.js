# B10d item 3: stlm's seasonal etsmodel on forecast 9.1.0: the fitted model, its log-likelihood and the warning (UKgas[1:40], m = 4)
suppressPackageStartupMessages(library(forecast))
y <- ts(as.numeric(UKgas)[1:40], frequency = 4)
cat("y", format(as.numeric(y), digits = 17), "\n")
for (em in c("AAA", "ZZZ", "MNA", "ZZN")) {
  w <- character(0)
  f <- withCallingHandlers(stlm(y, etsmodel = em), warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  cat(em, f$model$method, format(f$model$loglik, digits = 15), "warn:", length(w), "\n")
}
