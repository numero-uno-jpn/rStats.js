# Review of 1.44.1, D2: qcc.groups with a missing sample label. Public calls only.
suppressPackageStartupMessages(library(qcc))
show <- function(label, e) {
  cat("==", label, "\n")
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { cat("WARNING:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(err) { cat("ERROR:", conditionMessage(err), "\n"); NULL })
  if (!is.null(r)) print(r)
}
show("numeric labels with NA", qcc.groups(c(10, 20, 30, 40, 50), c(1, NA, 2, 2, 1)))
show("character labels with NA", qcc.groups(c(10, 20, 30, 40, 50), c("a", NA, "b", "b", "a")))
show("NaN label", qcc.groups(c(10, 20, 30, 40, 50), c(1, NaN, 2, 2, 1)))
