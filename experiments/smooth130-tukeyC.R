# 1.30.0 experiment 3b: the compound kinds 3RS3R, 3RSS and 3RSR with every endrule and do.ends on the designed inputs of experiment 3 (kind = "S") on designed inputs: 2-flats and 3-flats that are peaks, valleys and
# steps, at the ends, with do.ends
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
cases <- list(
  peak2 = c(0, 1, 2, 5, 5, 2, 1, 0),
  peak2b = c(0, 1, 2, 5, 5, 3, 1, 0),
  peak2c = c(0, 3, 4, 9, 9, 2, 6, 7),
  valley2 = c(9, 8, 6, 2, 2, 5, 7, 9),
  valley2b = c(9, 8, 6, 2, 2, 3, 7, 4),
  step2 = c(1, 2, 5, 5, 8, 9, 10),
  step2b = c(1, 2, 5, 5, 4, 9, 10),
  peak3 = c(0, 1, 2, 5, 5, 5, 2, 1, 0),
  peak3b = c(0, 1, 3, 5, 5, 5, 2, 1, 4),
  valley3 = c(9, 8, 6, 2, 2, 2, 5, 7, 9),
  step3 = c(1, 2, 5, 5, 5, 8, 9),
  flat4 = c(0, 1, 5, 5, 5, 5, 1, 0),
  flat4b = c(0, 1, 5, 5, 5, 5, 1, 0, 3, 3, 0),
  end2_left = c(5, 5, 2, 1, 0, 3),
  end2_right = c(3, 0, 1, 2, 5, 5),
  end2_left_hi = c(5, 5, 8, 1, 0, 3),
  end3_left = c(5, 5, 5, 2, 1, 0, 3),
  end3_right = c(3, 0, 1, 2, 5, 5, 5),
  near_end_left = c(1, 5, 5, 2, 1, 0, 3),
  near_end_left2 = c(1, 7, 7, 2, 1, 0, 3),
  near_end_right = c(3, 0, 1, 2, 5, 5, 1),
  two_adj = c(0, 1, 5, 5, 1, 0, 0, 4, 4, 1, 0),
  shared = c(0, 4, 4, 0, 0, 4, 4, 0),
  asym = c(0, 2, 7, 7, 3, 0, 0),
  extrap_big = c(0, 0, 10, 10, 1, 2),
  extrap_big2 = c(9, 0, 10, 10, 1, 2, 3),
  len4 = c(1, 5, 5, 1),
  len5 = c(1, 5, 5, 1, 0),
  len5b = c(0, 1, 5, 5, 1),
  len3flat = c(2, 2, 2),
  len5_32 = c(2, 7, 7, 7, 2)
)
out <- list()
set.seed(3)
for (i in 1:12) cases[[paste0("rnd", i)]] <- sample(0:6, 8 + i, replace = TRUE)
for (nm in names(cases)) {
  x <- cases[[nm]]
  for (kd in c("3RS3R", "3RSS", "3RSR")) for (de in c(FALSE, TRUE)) for (er in c("Tukey", "copy")) {
    r <- tryCatch(smooth(x, kind = kd, endrule = er, do.ends = de), error = function(e) conditionMessage(e))
    out[[sprintf("%s|%s|%s|%s", nm, kd, de, er)]] <- list(x = x, y = num(r), iter = attr(r, "iter"))
  }
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
