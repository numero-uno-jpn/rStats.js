# B10d item 3: ets()'s own message for a model string that is not three characters (stlm(etsmodel = "MAdN") reaches it)
suppressPackageStartupMessages(library(forecast))
y <- ts(as.numeric(UKgas)[1:40], frequency = 4)
for (em in c("MANN", "AA", "MAdN", "XXN", "AAX")) {
  r <- tryCatch(withCallingHandlers(ets(y, model = em)$method, warning = function(w) { cat("  warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }), error = function(e) paste("ERROR:", conditionMessage(e)))
  cat(em, "->", r, "\n")
}
for (em in c("AAA", "ZZZ", "MAdN", "MNA")) {
  r <- tryCatch(withCallingHandlers(stlm(y, etsmodel = em)$model$method, warning = function(w) { cat("  warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }), error = function(e) paste("ERROR:", conditionMessage(e)))
  cat("stlm", em, "->", r, "\n")
}
