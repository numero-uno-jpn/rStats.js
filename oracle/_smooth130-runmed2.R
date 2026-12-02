# 1.30.0 experiment 1b: runmed na.action = "na.omit" against the help page's claim (same as runmed(x[!is.na(x)], k, ..)),
# and the position of the values
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
out <- list()
y <- c(5, 3, 8, 1, 9, 2, 7, 4, 6, 10, 0, 12, 11)
yn <- y; yn[c(2, 7)] <- NA
for (k in c(3, 5, 7)) for (e in c("median", "keep", "constant")) {
  r1 <- runmed(yn, k, endrule = e, na.action = "na.omit")
  r2 <- runmed(yn[!is.na(yn)], k, endrule = e)
  out[[sprintf("k%d_%s", k, e)]] <- list(res = num(r1), expected_omit = num(r2), len_res = length(r1))
}
yl <- c(NA, 5, 3, 8, 1, 9, 2, 7, 4, 6, NA)
for (a in c("Turlach", "Stuetzle")) out[[paste0("lead_trail_", a)]] <- list(res = num(runmed(yl, 3, algorithm = a, na.action = "na.omit")), expected = num(runmed(yl[!is.na(yl)], 3)))
out$one_na <- list(res = num(runmed(c(1, 5, NA, 2, 8, 3, 9), 3, na.action = "na.omit")), expected = num(runmed(c(1, 5, 2, 8, 3, 9), 3)))
# a few repeated runs to see whether the first value changes (uninitialised memory)
out$repeat_first <- sapply(1:5, function(i) runmed(yn, 5, na.action = "na.omit")[1])
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
