# 1.35.1 P3w: survival's tmerge with event and cumevent at a subject's start (leading edge), before it (early), at a
# join of two intervals, and tied; one factor at a time (cases 361, 372 and 417 of experiments/fuzz1351-tests-Csurv.json).
# Public calls and the help page only. Run: cat <this file> | Rscript --vanilla -
suppressPackageStartupMessages(library(survival))
base <- data.frame(id = 1:3, futime = c(20, 20, 20), status = c(1, 0, 0), entry = c(2, 0, 2))
t1 <- tmerge(base, base, id = id, tstart = entry, tstop = futime, death = event(futime, status))
show <- function(lbl, d, op) {
  r <- tryCatch(if (op == "cum") tmerge(t1, d, id = id, e = cumevent(day)) else tmerge(t1, d, id = id, e = event(day)), error = function(e) conditionMessage(e))
  if (is.character(r)) { cat(sprintf("%-30s ERROR %s\n", lbl, r)); return(invisible()) }
  cat(sprintf("%-30s id %s | tstart %s | tstop %s | e %s\n", lbl, paste(r$id, collapse = ","), paste(r$tstart, collapse = ","), paste(r$tstop, collapse = ","), paste(r$e, collapse = ",")))
}
for (op in c("event", "cum")) {
  show(paste(op, "at start 2, then 5"), data.frame(id = c(1, 1), day = c(2, 5)), op)
  show(paste(op, "before start (1), then 5"), data.frame(id = c(1, 1), day = c(1, 5)), op)
  show(paste(op, "at start 0, then 5"), data.frame(id = c(2, 2), day = c(0, 5)), op)
  show(paste(op, "5, then at start 2"), data.frame(id = c(1, 1), day = c(5, 2)), op)
  show(paste(op, "only at start 2"), data.frame(id = 1, day = 2), op)
  show(paste(op, "at stop 20"), data.frame(id = c(1, 1), day = c(5, 20)), op)
  show(paste(op, "tied 5, 5"), data.frame(id = c(1, 1), day = c(5, 5)), op)
}
