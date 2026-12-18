# UNRESOLVED-cicoords-1: pROC's ci.coords with a non-stratified bootstrap where many replicates lack the cases (5
# controls, 1 case) or the controls (1 control, 5 cases): every coordinate at two thresholds, and the warnings.
# Public calls only.
suppressPackageStartupMessages(library(pROC))
rets <- c("threshold", "specificity", "sensitivity", "accuracy", "tn", "tp", "fn", "fp", "npv", "ppv", "1-specificity", "1-sensitivity", "1-accuracy", "1-npv", "1-ppv", "youden", "closest.topleft")
for (d in list(list(controls = c(1, 2, 3, 4, 5), cases = c(3.5)), list(controls = c(1.5), cases = c(1, 2, 3, 4, 5)), list(controls = c(1, 2, 3, 4), cases = c(2.5, 4.5)))) {
  r <- roc(controls = d$controls, cases = d$cases, quiet = TRUE, direction = "<")
  set.seed(11)
  w <- character(0)
  ci <- withCallingHandlers(ci.coords(r, x = c(2.5, 3.75), input = "threshold", ret = rets, boot.n = 60, boot.stratified = FALSE),
    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") })
  cat("controls", d$controls, "cases", d$cases, "| warnings:", unique(w), "\n")
  for (k in names(ci)) cat(" ", k, sprintf("%.10g", as.vector(t(ci[[k]]))), "\n")
}
