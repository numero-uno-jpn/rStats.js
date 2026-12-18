# W3 batch 2, UNRESOLVED-surv-2: survivalROC (method KM) at a predict.time before every observed time: designed data
# (times 1..6, the first an event or censored, markers 1..6), predict.time 0.5 and 1.5; the survival it reports and
# its TP and FP at the cut values. Public calls only.
suppressPackageStartupMessages(library(survivalROC))
g <- function(x) paste(sprintf("%.6g", x), collapse = " ")
for (st in list(c(1, 1, 1, 1, 1, 1), c(0, 1, 1, 1, 1, 1), c(1, 0, 1, 0, 1, 1))) {
  for (pt in c(0.5, 1, 1.5, 2.5)) {
    r <- survivalROC(Stime = 1:6, status = st, marker = c(3, 1, 4, 6, 2, 5), predict.time = pt, method = "KM")
    cat("status", st, "predict.time", pt, ": Survival", g(r$Survival), " TP", g(r$TP), " FP", g(r$FP), "\n")
  }
}
