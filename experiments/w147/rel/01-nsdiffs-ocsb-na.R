# 1.47.0's review (haiku, diff16 H2): nsdiffs with test "ocsb" on a quarterly series with one missing value.
# rStats.js gives 0 there and 1 without the NA; what does forecast give, and with which warning?
suppressPackageStartupMessages(library(forecast))
cat("forecast", as.character(packageVersion("forecast")), "\n")
full <- sapply(0:47, function(i) 10 + i * 0.1 + c(0, 5, 2, -3)[i %% 4 + 1] + ((i * 37) %% 11) / 10)
withNa <- full; withNa[21] <- NA
for (nm in c("full", "withNa")) {
  y <- ts(if (nm == "full") full else withNa, frequency = 4)
  for (test in c("ocsb", "seas")) {
    r <- withCallingHandlers(tryCatch(nsdiffs(y, test = test), error = function(e) paste("ERROR:", conditionMessage(e))),
      warning = function(w) { cat("  warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") })
    cat(nm, test, "->", r, "\n")
  }
}
