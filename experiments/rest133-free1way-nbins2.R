# free1way's nbins (designed probe 2, 2026-12-01, session 52): which quantile breaks give the bins of probe 1? Every
# quantile type and both closures, with probabilities k / (nbins + 1), against free1way's own tables
library(jsonlite)
g <- factor(rep(c("a", "b"), 10))
sets <- list(lin = 1:20, ties = c(1, 1, 1, 2, 2, 3, 3, 3, 3, 4, 5, 5, 6, 7, 7, 7, 8, 9, 9, 10))
out <- list()
for (nm in names(sets)) {
  v <- sets[[nm]]
  for (nb in c(1, 2, 3, 4, 5, 7)) {
    t <- free1way(v ~ g, data = data.frame(v = v, g = g), nbins = nb)$table
    R <- as.vector(rowSums(t))
    hits <- character(0)
    for (type in 1:9) for (right in c(TRUE, FALSE)) for (pr in c("eq", "pp")) {
      p <- if (pr == "pp") ppoints(nb + 1)[-(nb + 1)] else (1:nb) / (nb + 1)
      br <- unique(c(-Inf, quantile(v, p, type = type, names = FALSE), Inf))
      cnt <- as.vector(table(cut(v, br, right = right)))
      if (length(cnt) == length(R) && all(cnt == R)) hits <- c(hits, paste(type, right, pr))
    }
    out[[nm]][[paste0("nb", nb)]] <- list(R = R, hits = hits)
  }
}
cat(toJSON(out, auto_unbox = TRUE), "\n")
