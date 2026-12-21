# 1.48.0 A0: forecast's warning when nsdiffs' OCSB test fails: on a short series (at most m + 5 values), with a
# missing value, and when the test fails for the second difference (max.D 2) after a first one was taken.
suppressPackageStartupMessages(library(forecast))
cat("forecast", as.character(packageVersion("forecast")), "\n")
show <- function(label, y, ...) {
  r <- withCallingHandlers(tryCatch(nsdiffs(y, test = "ocsb", ...), error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(w) { cat("  warning: [", conditionMessage(w), "]\n", sep = ""); invokeRestart("muffleWarning") })
  cat(label, "->", r, "\n")
}
full <- sapply(0:47, function(i) 10 + i * 0.1 + c(0, 5, 2, -3)[i %% 4 + 1] + ((i * 37) %% 11) / 10)
show("n=9 m=4", ts(full[1:9], frequency = 4))
show("n=10 m=4", ts(full[1:10], frequency = 4))
show("n=12 m=4", ts(full[1:12], frequency = 4))
show("n=17 m=12", ts(c(full, full)[1:17], frequency = 12))
withNa <- full; withNa[21] <- NA
show("NA m=4", ts(withNa, frequency = 4))
show("n=14 m=4 maxD2", ts(full[1:14], frequency = 4), max.D = 2)
show("n=13 m=4 maxD2", ts(full[1:13], frequency = 4), max.D = 2)
show("n=48 m=4 maxD2", ts(full, frequency = 4), max.D = 2)
show("n=48 m=4 maxD2 NA", ts(withNa, frequency = 4), max.D = 2)
# below 2m + 1 values (where rStats.js returned 0 before testing)
show("n=8 m=4", ts(full[1:8], frequency = 4))
show("n=5 m=4", ts(full[1:5], frequency = 4))
cat("seas n=8:", nsdiffs(ts(full[1:8], frequency = 4), test = "seas"), "\n")
