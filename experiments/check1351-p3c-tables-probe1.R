# 1.35.1 P3 (p3c): probe 1 of fuzz1351-descriptive-tables (experiments/check1351-p3a-log.md section 7): which levels
# xtabs keeps with drop.unused.levels = TRUE where a row has NA in another factor. Run:
# Rscript --vanilla - < experiments/check1351-p3c-tables-probe1.R. Public calls only.
show <- function(label, t) cat(label, ": dim", dim(t), "| levels", unlist(dimnames(t)), "| counts", as.vector(t), "\n")
d <- data.frame(g = c("a", NA, "b"), h = c("p", "q", "p"))
show("xtabs(~ g + h, d, drop.unused.levels = TRUE)", xtabs(~ g + h, d, drop.unused.levels = TRUE))
show("xtabs(~ g + h, d)", xtabs(~ g + h, d))
show("xtabs(~ g + h, d, addNA = TRUE, drop.unused.levels = TRUE)", xtabs(~ g + h, d, addNA = TRUE, drop.unused.levels = TRUE))
d2 <- data.frame(g = factor(c("a", NA), levels = c("a", "z")), h = factor(c("p", "q"), levels = c("p", "q", "r")))
show("xtabs(~ g + h, d2, drop.unused.levels = TRUE)", xtabs(~ g + h, d2, drop.unused.levels = TRUE))
show("xtabs(~ g + h, d2)", xtabs(~ g + h, d2))
d3 <- data.frame(g = NA_character_, h = "q", w = 2)
show("xtabs(w ~ g + h, d3, drop.unused.levels = TRUE)", xtabs(w ~ g + h, d3, drop.unused.levels = TRUE))
