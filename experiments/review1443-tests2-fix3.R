# 1.44.3 review of the tests, second part (U1): R's fisher.test with the default workspace on the tables near the work
# limit of rStats.js (4 x 4 of equal counts 8 and 9, 3 x 5 of 30, 5 x 5 of 5).
options(digits = 15)
show <- function(label, expr) cat(label, ":", tryCatch(paste(format(expr, digits = 15), collapse = " "), error = function(e) paste("ERROR:", conditionMessage(e))), "\n")
show("4x4 of 8", fisher.test(matrix(8, 4, 4))$p.value)
show("4x4 of 9", fisher.test(matrix(9, 4, 4))$p.value)
show("3x5 of 30", fisher.test(matrix(30, 3, 5))$p.value)
show("5x5 of 5", fisher.test(matrix(5, 5, 5))$p.value)
