# levels 1.46.0 (b) fixes, probe 4: qcc's qcc.groups with a missing sample id (NA, and NaN in a numeric id), and a
# missing value of the data with or without a missing id (the contract audit's null-vs-nan, 10 findings). Public calls.
suppressPackageStartupMessages(library(qcc))
show <- function(label, e) {
  cat("==", label, "\n")
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { cat("WARNING:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(err) { cat("ERROR:", conditionMessage(err), "\n"); NULL })
  if (!is.null(r)) { print(r); cat("dim:", dim(r), " rownames:", rownames(r), "\n") }
}
x <- c(10, 20, 30, 40, 50, 60)
show("numeric ids, one NA", qcc.groups(x, c(1, NA, 2, 2, 1, 3)))
show("numeric ids, one NaN", qcc.groups(x, c(1, NaN, 2, 2, 1, 3)))
show("numeric ids, NA and NaN", qcc.groups(x, c(1, NA, 2, NaN, 1, 3)))
show("character ids, one NA", qcc.groups(x, c("a", NA, "b", "b", "a", "c")))
show("character ids, NA_character_", qcc.groups(x, c("a", NA_character_, "b", "b", "a", "c")))
show("a missing value of the data, id given", qcc.groups(c(10, NA, 30, 40, 50, 60), c(1, 1, 2, 2, 1, 3)))
show("a missing value of the data and its id NA", qcc.groups(c(10, NA, 30, 40, 50, 60), c(1, NA, 2, 2, 1, 3)))
show("every id NA", qcc.groups(x, c(NA, NA, NA, NA, NA, NA)))
show("the only id of a sample NA (sample 3 gone)", qcc.groups(x, c(1, 1, 2, 2, 1, NA)))
