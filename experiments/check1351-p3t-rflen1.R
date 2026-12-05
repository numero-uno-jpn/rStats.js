# 1.35.1 P3t: the lengths rfree1way and power.free1way.test accept for alloc_ratio (the groups after the first) and
# strata_ratio (the blocks after the first). Public calls only.
f <- function(lab, expr) { set.seed(1); z <- tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))); cat(lab, if (is.character(z)) z else paste(paste(names(table(z$groups)), table(z$groups), collapse = " "), "|", paste(names(table(z$blocks)), table(z$blocks), collapse = " ")), "\n") }
f("K2 alloc1", rfree1way(4, alloc_ratio = 2))
f("K2 alloc2", rfree1way(4, alloc_ratio = c(2, 3)))
f("K3 alloc1", rfree1way(4, delta = c(0.5, 1), alloc_ratio = 2))
f("K3 alloc2", rfree1way(4, delta = c(0.5, 1), alloc_ratio = c(2, 3)))
f("K3 alloc3", rfree1way(4, delta = c(0.5, 1), alloc_ratio = c(2, 3, 4)))
f("B1 strata1", rfree1way(4, strata_ratio = 2))
f("B1 strata2", rfree1way(4, strata_ratio = c(2, 3)))
f("B2 strata1", rfree1way(4, blocks = 2, strata_ratio = 2))
f("B2 strata2", rfree1way(4, blocks = 2, strata_ratio = c(2, 3)))
f("B3 strata1", rfree1way(4, blocks = 3, strata_ratio = 2))
f("B3 strata2", rfree1way(4, blocks = 3, strata_ratio = c(2, 3)))
f("B3 strata3", rfree1way(4, blocks = 3, strata_ratio = c(2, 3, 4)))
p <- function(lab, expr) cat(lab, tryCatch(sprintf("%.6f", expr$power), error = function(e) paste("ERROR:", conditionMessage(e))), "\n")
p("power K2 alloc2", power.free1way.test(n = 10, delta = 0.5, alloc_ratio = c(2, 3)))
p("power B2 strata2", power.free1way.test(n = 10, delta = 0.5, blocks = 2, strata_ratio = c(2, 3)))
