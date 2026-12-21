# A1 item 1: stlm's etsmodel on forecast 9.1.0 and 9.0.2 (oracle/options134.R stops on 9.1.0 at stlm(etsmodel = "ZZN"):
# "`model` must be a three-character string ..." after "The ETS model must be non-seasonal, ignoring ...")
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
cap <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  list(value = v, warnings = w)
}
uk <- ts(as.numeric(UKgas), frequency = 4)
res <- list(forecast = as.character(packageVersion("forecast")))
res$default <- cap(stlm(uk)$model$method)
for (em in c("ZZN", "ANN", "AAN", "MAdN", "ZZZ", "AAA")) res[[em]] <- cap(stlm(uk, etsmodel = em)$model$method)
cat(toJSON(res, auto_unbox = TRUE), "\n")
