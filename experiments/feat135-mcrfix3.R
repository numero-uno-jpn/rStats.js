# 1.35.0 mcrfix (experiments/feat135-mcrfix-log.md): designed dyadic data (exact differences) for the ties in the
# analytical SEs of PBequi and TS: one pair tied in x with dy > 0 or dy < 0, the same pair in the other row order, two
# tied pairs, and the "ties" data of mcrfix1 rounded to eighths (three points on one line of the median slope).
# Only mcreg's output is used (no package code).
suppressPackageStartupMessages(library(mcr))
suppressPackageStartupMessages(library(jsonlite))
d <- list()
x <- c(1, 2.5, 3.25, 4, 5.5, 6, 7.75, 8.5, 9, 10.25, 11.5, 12)
y <- c(1.375, 2.25, 3.875, 4.25, 5.125, 6.875, 7.5, 9.25, 9.125, 10.75, 11.875, 13.25)
d$base <- list(x = x, y = y)
x1 <- x; x1[7] <- x1[3]                         # x[3] = x[7] = 3.25, y[7] > y[3]
d$xtie_up <- list(x = x1, y = y)
y2 <- y; y2[c(3, 7)] <- y[c(7, 3)]
d$xtie_down <- list(x = x1, y = y2)             # the same pair with y[7] < y[3]
o <- c(7, 1:6, 8:12)
d$xtie_up_reordered <- list(x = x1[o], y = y[o])
x4 <- x1; x4[11] <- x4[9]
d$xtie_two <- list(x = x4, y = y)
d$ties8 <- list(x = c(1, 2, 2, 3, 4, 4, 5, 6, 7, 8), y = c(1.125, 1.875, 2.375, 3.25, 3.875, 4.375, 5.25, 5.75, 7.375, 7.875))
out <- list()
for (nm in names(d)) for (m in c("PBequi", "TS")) {
  r <- tryCatch(mcreg(d[[nm]]$x, d[[nm]]$y, method.reg = m, method.ci = "analytical"), error = function(e) conditionMessage(e))
  key <- paste(nm, m)
  if (is.character(r)) out[[key]] <- list(error = r) else
    out[[key]] <- list(data = nm, method = m, para = as.vector(r@para), xmean = r@xmean)
}
cat(toJSON(list(data = d, fits = out), digits = NA, auto_unbox = TRUE, na = "string"))
