# 1.35.1 P3w: survival's tmerge with cumtdc: the start of the sum (tdcstart, init), values missing with na.rm FALSE
# and TRUE, counts without values; one factor at a time. Public calls and the help page only.
# Run: cat <this file> | Rscript --vanilla -
suppressPackageStartupMessages(library(survival))
base <- data.frame(id = 1:2, futime = c(20, 20), status = c(1, 0))
t1 <- tmerge(base, base, id = id, death = event(futime, status))
lab <- data.frame(id = c(1, 1, 1, 2, 2), day = c(3, 6, 9, 4, 8), v = c(1, 2, 4, 10, 20))
labNA2 <- lab; labNA2$v[2] <- NA
labNA1 <- lab; labNA1$v[1] <- NA
show <- function(lbl, e) {
  r <- tryCatch(e, error = function(e) NULL)
  if (is.null(r)) { cat(sprintf("%-34s ERROR\n", lbl)); return(invisible()) }
  cat(sprintf("%-34s id %s | tstart %s | v %s\n", lbl, paste(r$id, collapse = ","), paste(r$tstart, collapse = ","), paste(r$v, collapse = ",")))
}
show("cumtdc", tmerge(t1, lab, id = id, v = cumtdc(day, v)))
show("cumtdc tdcstart 2", tmerge(t1, lab, id = id, v = cumtdc(day, v), options = list(tdcstart = 2)))
show("cumtdc tdcstart 0", tmerge(t1, lab, id = id, v = cumtdc(day, v), options = list(tdcstart = 0)))
show("cumtdc init 5", tmerge(t1, lab, id = id, v = cumtdc(day, v, 5)))
show("cumtdc init 5 tdcstart 2", tmerge(t1, lab, id = id, v = cumtdc(day, v, 5), options = list(tdcstart = 2)))
show("cumtdc no values", tmerge(t1, lab, id = id, v = cumtdc(day)))
show("cumtdc no values tdcstart 2", tmerge(t1, lab, id = id, v = cumtdc(day), options = list(tdcstart = 2)))
show("cumtdc no values init 5", tmerge(t1, lab, id = id, v = cumtdc(day, , 5)))
show("cumtdc NA 2nd na.rm F", tmerge(t1, labNA2, id = id, v = cumtdc(day, v), options = list(na.rm = FALSE)))
show("cumtdc NA 2nd na.rm T", tmerge(t1, labNA2, id = id, v = cumtdc(day, v), options = list(na.rm = TRUE)))
show("cumtdc NA 1st na.rm F", tmerge(t1, labNA1, id = id, v = cumtdc(day, v), options = list(na.rm = FALSE)))
show("cumtdc NA 2nd na.rm F tdcst 2", tmerge(t1, labNA2, id = id, v = cumtdc(day, v), options = list(na.rm = FALSE, tdcstart = 2)))
show("tdc tdcstart 2", tmerge(t1, lab, id = id, v = tdc(day, v), options = list(tdcstart = 2)))
show("tdc NA 2nd na.rm F", tmerge(t1, labNA2, id = id, v = tdc(day, v), options = list(na.rm = FALSE)))
show("cumtdc delay 1 tdcstart 2", tmerge(t1, lab, id = id, v = cumtdc(day, v), options = list(delay = 1, tdcstart = 2)))
