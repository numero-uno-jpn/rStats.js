# cluster138 probe 16: classIntervals' remaining rules: largeN against the number of values or of distinct values, the
# sample size for samp_prop giving a fraction, bclust and kmeans with n at or above the number of distinct values, and
# whether style kmeans jitters on failure. Black box: public calls on data built here. Written for rStats.js.
suppressMessages(library(classInt))
pos <- function(seed, u) { force(u); set.seed(seed); U <- runif(1e5); which(U == u)[1] - 1 }
one <- function(tag, expr) {
  r <- tryCatch(withCallingHandlers(expr, warning = function(w) { cat("   warning:", gsub("\n", " / ", conditionMessage(w)), "\n"); invokeRestart("muffleWarning") }),
    error = function(e) paste("ERROR", conditionMessage(e)))
  if (is.character(r)) { cat(tag, r, "\n"); return(invisible()) }
  cat(sprintf("%s brks=%s | next runif %.17g\n", tag, paste(sprintf("%.17g", r$brks), collapse = ","), runif(1)))
}
set.seed(4); dup <- round(runif(5000) * 2000) / 10        # 5000 values, at most 2001 distinct
cat("dup: n", length(dup), "distinct", length(unique(dup)), "\n")
set.seed(11); one("dup fisher n=4", classIntervals(dup, n = 4, style = "fisher"))
set.seed(4); many <- round(runif(3500) * 1e6) / 100
cat("many: n", length(many), "distinct", length(unique(many)), "\n")
for (sp in c(0.1, 0.0995, 0.10005)) { set.seed(11); one(sprintf("many fisher samp_prop %g", sp), classIntervals(many, n = 4, style = "fisher", samp_prop = sp)) }
set.seed(11); one("many fisher largeN 3499", classIntervals(many, n = 4, style = "fisher", largeN = 3499))
set.seed(11); one("many fisher largeN 3500", classIntervals(many, n = 4, style = "fisher", largeN = 3500))
few <- c(10, 20, 30, 30)
set.seed(1); one("few bclust n=3", classIntervals(few, n = 3, style = "bclust", verbose = FALSE))
set.seed(1); one("few bclust n=5", classIntervals(few, n = 5, style = "bclust", verbose = FALSE))
set.seed(1); one("few kmeans n=3", classIntervals(few, n = 3, style = "kmeans"))
set.seed(1); one("few kmeans n=2", classIntervals(few, n = 2, style = "kmeans"))
v6 <- c(1, 1, 1, 2, 2, 9)
set.seed(1); one("v6 kmeans n=2", classIntervals(v6, n = 2, style = "kmeans"))
set.seed(5); one("v6 kmeans n=2 seed 5", classIntervals(v6, n = 2, style = "kmeans"))
set.seed(1); one("v6 kmeans n=2 nstart 3", classIntervals(v6, n = 2, style = "kmeans", nstart = 3))
