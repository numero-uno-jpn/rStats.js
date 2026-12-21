# cluster138 probe 6: classInt's classIntervals for the random and the remaining styles: kmeans with set.seed (and the
# same values in another order), dpih beside KernSmooth's dpih bin width, bclust with set.seed, the condition of the
# fixedBreaks warning, and long inputs (largeN, samp_prop) for each style. Black box: public calls on data built here.
# Written for rStats.js (no ported code).
suppressMessages({ library(classInt); library(KernSmooth) })
one <- function(tag, expr) {
  r <- tryCatch(withCallingHandlers(expr, warning = function(w) { cat("   warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(e) paste("ERROR", conditionMessage(e)))
  if (is.character(r)) { cat(tag, r, "\n"); return(invisible()) }
  cat(sprintf("%s brks=%s\n", tag, paste(sprintf("%.17g", r$brks), collapse = ",")))
}
v <- c(1, 2, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144)
set.seed(1); w <- round(rnorm(40, 50, 15), 1)
cat("== kmeans\n")
for (s in c(1, 2, 138)) {
  set.seed(s); one(sprintf("v n=4 seed %d", s), classIntervals(v, n = 4, style = "kmeans"))
  set.seed(s); one(sprintf("rev(v) n=4 seed %d", s), classIntervals(rev(v), n = 4, style = "kmeans"))
  set.seed(s); one(sprintf("w n=5 seed %d", s), classIntervals(w, n = 5, style = "kmeans"))
  set.seed(s); one(sprintf("w n=5 nstart 5 seed %d", s), classIntervals(w, n = 5, style = "kmeans", nstart = 5))
}
set.seed(1); one("w n=5 kmeans direct seed 1 (cluster ranges below)", classIntervals(w, n = 5, style = "kmeans"))
set.seed(1); km <- kmeans(w, 5); for (k in 1:5) cat("   cluster", k, "range", range(w[km$cluster == k]), "\n")
cat("== dpih\n")
for (x in list(v, w, c(-3.1, -1.7, -0.9, -0.4, 0, 0.2, 0.7, 1.1, 1.9, 2.8, 4.4))) {
  cat("   dpih h =", sprintf("%.17g", dpih(x)), "\n")
  one("dpih", classIntervals(x, style = "dpih"))
  one("dpih n=3", classIntervals(x, n = 3, style = "dpih"))
}
one("dpih level 1", classIntervals(w, style = "dpih", level = 1))
cat("   dpih(w, level = 1) =", sprintf("%.17g", dpih(w, level = 1)), "\n")
cat("== bclust\n")
for (s in c(1, 2)) {
  set.seed(s); one(sprintf("w n=4 seed %d", s), classIntervals(w, n = 4, style = "bclust", verbose = FALSE))
}
cat("== fixed warning\n")
one("covers min only", classIntervals(v, style = "fixed", fixedBreaks = c(0, 10, 140)))
one("covers max only", classIntervals(v, style = "fixed", fixedBreaks = c(5, 10, 150)))
one("covers both", classIntervals(v, style = "fixed", fixedBreaks = c(0, 10, 150)))
one("equal ends", classIntervals(v, style = "fixed", fixedBreaks = c(1, 10, 144)))
cat("== largeN\n")
set.seed(7); big <- round(rexp(4000) * 100, 2)
for (st in c("quantile", "equal", "sd", "pretty", "fisher", "jenks", "hclust", "kmeans", "maximum", "headtails", "box")) {
  set.seed(11)
  one(paste("big", st), classIntervals(big, n = 4, style = st))
}
set.seed(11); one("big fisher samp_prop 0.05", classIntervals(big, n = 4, style = "fisher", samp_prop = 0.05))
set.seed(11); one("big fisher largeN 5000", classIntervals(big, n = 4, style = "fisher", largeN = 5000))
set.seed(11); one("big fisher warnLargeN FALSE", classIntervals(big, n = 4, style = "fisher", warnLargeN = FALSE))
