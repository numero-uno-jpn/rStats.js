# Which number of values does classInt draw for style "fisher" above largeN? The breaks of classIntervals() with
# samp_prop against those of samples drawn by hand of k values, with the range added (once, or not at all).
library(classInt)
x <- round(100 * (sin((0:23) * 1.3) + ((0:23) %% 3) * 1.5)) / 100
fits <- function(x, p, s) {
  set.seed(s); a <- suppressWarnings(classIntervals(x, 3, style = "fisher", largeN = 10, samp_prop = p))$brks
  hit <- character()
  for (k in 4:length(x)) for (how in c("both", "none")) {
    set.seed(s); v <- x[sample.int(length(x), k)]
    if (how == "both") v <- c(range(x), v)
    b <- classIntervals(v, 3, style = "fisher")$brks
    b[c(1, 4)] <- range(x)
    if (isTRUE(all.equal(a, b))) hit <- c(hit, paste0(k, substr(how, 1, 1)))
  }
  hit
}
common <- function(x, p) Reduce(intersect, lapply(1:12, function(s) fits(x, p, s)))
for (p in c(0.3, 0.5, 0.6, 0.7, 0.9)) cat("wave", p, "n p =", p * 24, "->", common(x, p), "\n")
y <- (1:12) + 0.5
for (p in c(0.5, 0.6, 0.7, 0.9)) cat("line", p, "n p =", p * 12, "->", common(y, p), "\n")
z <- sort(x)
for (p in c(0.3, 0.6)) cat("sorted wave", p, "->", common(z, p), "\n")
