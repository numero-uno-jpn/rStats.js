# 1.35.1 P3n: probe 1 of qcc's sizes given with a matrix (NEW-qcc-3, the owner's decision of 2026-12-05: use them as
# qcc does). Rows of 2 or 3 values with sizes given: which of the statistics, center, std.dev and limits use them.
# Run: Rscript --vanilla - < experiments/check1351-p3n-qcc-sizes1.R. Public calls only.
suppressPackageStartupMessages(library(qcc))
m <- rbind(c(1, 3), c(2, 5), c(4, 4), c(3, 7), c(2, 2))
m3 <- rbind(c(1, 3, NA), c(2, 5, 6), c(4, 4, 1), c(3, 7, 2), c(2, 2, 5))
show <- function(lab, q) {
  cat(lab, "\n  stats:", format(q$statistics), "\n  sizes:", format(q$sizes), "\n  center:", format(q$center),
    " std.dev:", format(q$std.dev), "\n  limits:", format(c(q$limits)), "\n")
  if (!is.null(q$newstats)) cat("  newstats:", format(q$newstats), " newsizes:", format(q$sizes[-seq_along(q$statistics)]), "\n")
}
for (ty in c("xbar", "R", "S")) {
  show(paste(ty, "no sizes"), qcc(m, type = ty, plot = FALSE))
  show(paste(ty, "sizes 9"), qcc(m, type = ty, sizes = 9, plot = FALSE))
  show(paste(ty, "sizes 2:6"), qcc(m, type = ty, sizes = 2:6, plot = FALSE))
  show(paste(ty, "m3 no sizes"), qcc(m3, type = ty, plot = FALSE))
  show(paste(ty, "m3 sizes 3"), qcc(m3, type = ty, sizes = 3, plot = FALSE))
  show(paste(ty, "sizes 9 std.dev 2"), qcc(m, type = ty, sizes = 9, std.dev = 2, plot = FALSE))
  show(paste(ty, "sizes 4 conf 0.9"), qcc(m, type = ty, sizes = 4, confidence.level = 0.9, plot = FALSE))
}
for (sd in c("UWAVE-R", "UWAVE-SD", "MVLUE-R", "MVLUE-SD", "RMSDF"))
  show(paste("xbar std.dev", sd, "sizes c(2,3,4,5,6)"), qcc(m, type = "xbar", sizes = c(2, 3, 4, 5, 6), std.dev = sd, plot = FALSE))
show("xbar newdata, sizes 9", qcc(m, type = "xbar", sizes = 9, newdata = m[1:2, ], plot = FALSE))
show("xbar newdata, sizes 9 newsizes 4", qcc(m, type = "xbar", sizes = 9, newdata = m[1:2, ], newsizes = 4, plot = FALSE))
show("xbar newdata, newsizes 4", qcc(m, type = "xbar", newdata = m[1:2, ], newsizes = 4, plot = FALSE))
show("xbar newdata, sizes 2:6 newsizes c(7,8)", qcc(m, type = "xbar", sizes = 2:6, newdata = m[1:2, ], newsizes = c(7, 8), plot = FALSE))
r <- tryCatch(qcc(m, type = "xbar", sizes = 2:3, plot = FALSE), error = function(e) conditionMessage(e))
if (is.character(r)) cat("sizes of length 2:", r, "\n") else show("sizes of length 2", r)
for (f in c("cusum", "ewma")) {
  q <- if (f == "cusum") cusum(m, sizes = 9, plot = FALSE) else ewma(m, sizes = 9, plot = FALSE)
  cat(f, "sizes 9: stats", format(q$statistics), " sizes", format(q$sizes), " center", format(q$center), " sd", format(q$std.dev), "\n")
  if (f == "cusum") cat("  pos", format(q$pos), "\n  neg", format(q$neg), "\n") else cat("  y", format(q$y), "\n  sigma", format(q$sigma), "\n  limits", format(c(q$limits)), "\n")
  q <- if (f == "cusum") cusum(m, sizes = 2:6, plot = FALSE) else ewma(m, sizes = 2:6, plot = FALSE)
  cat(f, "sizes 2:6: sizes", format(q$sizes), " center", format(q$center), " sd", format(q$std.dev), "\n")
  if (f == "cusum") cat("  pos", format(q$pos), "\n  neg", format(q$neg), "\n") else cat("  sigma", format(q$sigma), "\n")
  q <- if (f == "cusum") cusum(m, sizes = 9, newdata = m[1:2, ], newsizes = 4, plot = FALSE) else ewma(m, sizes = 9, newdata = m[1:2, ], newsizes = 4, plot = FALSE)
  cat(f, "sizes 9 newdata newsizes 4: sizes", format(q$sizes), "\n")
  if (f == "cusum") cat("  pos", format(q$pos), "\n") else cat("  sigma", format(q$sigma), "\n")
  q <- if (f == "cusum") cusum(m, newdata = m[1:2, ], newsizes = 4, plot = FALSE) else ewma(m, newdata = m[1:2, ], newsizes = 4, plot = FALSE)
  cat(f, "newdata newsizes 4 (no sizes): sizes", format(q$sizes), "\n")
  if (f == "cusum") cat("  pos", format(q$pos), "\n") else cat("  sigma", format(q$sigma), "\n")
}
