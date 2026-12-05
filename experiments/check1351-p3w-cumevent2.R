# 1.35.1 P3w: survival tmerge with cumevent, case 377 of experiments/fuzz1351-tests-Csurv.json (R: "id2 and y2 have different
# lengths"), one factor at a time: the option tstopname, an empty options list, the events of each subject. Public calls only.
# Run: cat <this file> | Rscript --vanilla -
suppressPackageStartupMessages(library(survival))
base <- data.frame(id = c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10), futime = c(24, 6, 21, 10, 22, 16, 18, 15, 14, 18), status = c(0, 0, 1, 0, 0, 0, 1, 0, 0, 0), entry = c(0, 2, 3, 2, 0, 3, 2, 1, 4, 4))
ev <- data.frame(id = c(1, 1, 2, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8, 9, 10, 10, 10), day = c(15, 10, 12, 11, 16, 21, 21, 14, 23, 21, 17, 16, 4, 3, 17, 9, 6, 13, 23, 13, 11, 1))
try1 <- function(lbl, e) cat(sprintf("%-36s %s\n", lbl, tryCatch({ r <- e; paste("e", paste(r$e, collapse = ",")) }, error = function(e) paste("ERROR", conditionMessage(e)))))
t1 <- tmerge(base, base, id = id, death = event(futime, status), options = list(tstopname = "to"))
t0 <- tmerge(base, base, id = id, death = event(futime, status))
try1("tstopname to, cumevent", tmerge(t1, ev, id = id, e = cumevent(day)))
try1("tstopname to, cumevent, options = list()", tmerge(t1, ev, id = id, e = cumevent(day), options = list()))
try1("no tstopname, cumevent, options = list()", tmerge(t0, ev, id = id, e = cumevent(day), options = list()))
try1("no tstopname, cumevent", tmerge(t0, ev, id = id, e = cumevent(day)))
try1("tstopname to, event", tmerge(t1, ev, id = id, e = event(day)))
for (k in unique(ev$id)) try1(paste("subject", k, "dropped, cumevent"), tmerge(t0, ev[ev$id != k, ], id = id, e = cumevent(day)))
print(t0[, c("id", "tstart", "tstop", "death")])
print(ev[order(ev$id, ev$day), ])
