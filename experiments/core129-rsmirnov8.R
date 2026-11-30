# 1.29.0 experiment 6h: rsmirnov for sizes (2, 2), "greater" and "less" after the same seed (the same draws): D+ and
# D- together tell the arrangement of the four values (which two belong to the first sample), against the three
# uniforms drawn after the seed (log section 6).
suppressPackageStartupMessages(library(jsonlite))
rows <- t(vapply(1:600, function(s) {
  set.seed(s); dp <- rsmirnov(1, sizes = c(2, 2), alternative = "greater")
  set.seed(s); dm <- rsmirnov(1, sizes = c(2, 2), alternative = "less")
  set.seed(s); u <- runif(3)
  c(dp, dm, u)
}, numeric(5)))
key <- paste(rows[, 1], rows[, 2])
out <- lapply(split(seq_len(nrow(rows)), key), function(i) list(n = length(i), u1 = range(rows[i, 3]), u2 = range(rows[i, 4]), u3 = range(rows[i, 5])))
cat(toJSON(out, auto_unbox = TRUE, digits = 4))
