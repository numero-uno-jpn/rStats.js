# cluster138 probe 9: classIntervals' styles bclust and dpih in detail. bclust: e1071's bclust called directly with
# set.seed (its public result: the base centers, their tree's cut, each value's cluster, the final centers) and the
# random state after it (one runif), classIntervals' breaks for several n and seeds, and short data (where bclust fails
# and classInt jitters). dpih: n against the number of distinct values, dpih's own arguments through classIntervals.
# Black box: public calls on data built here. Written for rStats.js (no ported code).
suppressMessages({ library(classInt); library(KernSmooth); library(e1071) })
one <- function(tag, expr) {
  r <- tryCatch(withCallingHandlers(expr, warning = function(w) { cat("   warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(e) paste("ERROR", conditionMessage(e)))
  if (is.character(r)) { cat(tag, r, "\n"); return(invisible()) }
  cat(sprintf("%s brks=%s | next runif %.17g\n", tag, paste(sprintf("%.17g", r$brks), collapse = ","), runif(1)))
}
set.seed(1); w <- round(rnorm(40, 50, 15), 1)
v <- c(1, 2, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144)
cat("== bclust direct\n")
for (s in c(1, 5)) {
  set.seed(s); b <- bclust(w, 4, verbose = FALSE)
  cat("seed", s, "allcenters (sorted):", sprintf("%.17g", sort(b$allcenters)), "\n")
  cat("   allcenters in order (first 25):", sprintf("%.17g", b$allcenters[1:25]), "\n")
  cat("   number of allcenters", length(b$allcenters), "\n")
  cat("   cluster:", b$cluster, "\n   centers:", sprintf("%.17g", b$centers), "\n   size:", b$size, "\n")
  cat("   next runif", sprintf("%.17g", runif(1)), "\n")
}
cat("== bclust style\n")
for (s in c(1, 2, 3, 4)) for (k in 3:5) { set.seed(s); one(sprintf("w n=%d seed %d", k, s), classIntervals(w, n = k, style = "bclust", verbose = FALSE)) }
set.seed(1); one("w n=4 iter.base 5", classIntervals(w, n = 4, style = "bclust", verbose = FALSE, iter.base = 5))
set.seed(1); one("w n=4 base.centers 8", classIntervals(w, n = 4, style = "bclust", verbose = FALSE, base.centers = 8))
set.seed(1); one("w n=4 hclust.method complete", classIntervals(w, n = 4, style = "bclust", verbose = FALSE, hclust.method = "complete"))
for (s in c(1, 2)) { set.seed(s); one(sprintf("v n=3 seed %d (short)", s), classIntervals(v, n = 3, style = "bclust", verbose = FALSE)) }
set.seed(1); one("v n=3 rtimes 5", classIntervals(v, n = 3, style = "bclust", verbose = FALSE, rtimes = 5))
set.seed(1); x30 <- round(runif(30) * 100)
set.seed(3); one("x30 n=4 seed 3", classIntervals(x30, n = 4, style = "bclust", verbose = FALSE))
cat("== dpih\n")
one("v n=12 (> nobs 11)", classIntervals(v, n = 12, style = "dpih"))
one("v n=11 (= nobs)", classIntervals(v, n = 11, style = "dpih"))
one("v level 0", classIntervals(v, style = "dpih", level = 0))
one("v level 3", classIntervals(v, style = "dpih", level = 3))
one("v scalest stdev", classIntervals(v, style = "dpih", scalest = "stdev"))
one("v gridsize 101", classIntervals(v, style = "dpih", gridsize = 101))
one("v truncate FALSE", classIntervals(v, style = "dpih", truncate = FALSE))
one("v range.x 0..200", classIntervals(v, style = "dpih", range.x = c(0, 200)))
one("w", classIntervals(w, style = "dpih"))
one("w with NA", classIntervals(c(w, NA), style = "dpih"))
cat("   dpih(v, gridsize 101)", sprintf("%.17g", dpih(v, gridsize = 101)), " level 3", sprintf("%.17g", dpih(v, level = 3)), "\n")
