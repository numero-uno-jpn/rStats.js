# The time of every case of rCode in R, as experiments/speed/cases.ts. run.sh puts the generated cases of one area
# (oracle/_r-code-<area>.R, a list of functions `cases`) before this text.
once <- function(f) { t <- Sys.time(); f(); as.numeric(Sys.time() - t, units = "secs") * 1000 }
best_of <- function(f) {
  first <- once(f); best <- Inf; spent <- 0; i <- 0
  while (i < 40 && spent < 60 && (i < 2 || first < 2000)) { e <- once(f); spent <- spent + e; best <- min(best, e); i <- i + 1 }
  best
}
ms <- vapply(cases, function(f) tryCatch(suppressWarnings(suppressMessages(best_of(f))), error = function(e) NA_real_), 0)
area <- Sys.getenv("AREA")
write.csv(data.frame(area = area, id = names(cases), ms = ms), sprintf("/w/r-%s.csv", area), row.names = FALSE)
