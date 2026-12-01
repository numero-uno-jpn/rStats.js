# 1.29.0 experiment 6e: the smallest informative case. Sizes (1, 3), alternative "greater": D+ = 1 - (r - 1)/3 tells
# the rank r of the single first-sample value among the 4. For many seeds: the three uniforms after the seed and the
# rank, to read the rule (log section 6). Public functions only.
suppressPackageStartupMessages(library(jsonlite))
rows <- lapply(1:400, function(s) {
  set.seed(s); d <- rsmirnov(1, sizes = c(1, 3), alternative = "greater")
  set.seed(s); u <- runif(3)
  c(seed = s, rank = round(1 + (1 - d) * 3), u1 = u[1], u2 = u[2], u3 = u[3])
})
m <- do.call(rbind, rows)
# how the rank depends on the first uniform: the rank's range of u1, and of u1 * 4
out <- list(
  by_rank_u1 = lapply(split(m[, "u1"], m[, "rank"]), range),
  by_rank_u3 = lapply(split(m[, "u3"], m[, "rank"]), range),
  counts = as.vector(table(m[, "rank"])),
  head = m[1:12, ]
)
cat(toJSON(out, auto_unbox = TRUE, digits = 6))
cat("\n")
late <- m[m[, "rank"] >= 2, ]
cat(toJSON(list(
  u2_by_rank_given_not1 = lapply(split(late[, "u2"], late[, "rank"]), range),
  u3_by_rank_given_not12 = lapply(split(m[m[, "rank"] >= 3, "u3"], m[m[, "rank"] >= 3, "rank"]), range),
  u2_given_rank34 = range(m[m[, "rank"] >= 3, "u2"])
), auto_unbox = TRUE, digits = 6))
