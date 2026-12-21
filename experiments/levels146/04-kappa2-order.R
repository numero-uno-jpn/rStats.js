# levels 1.46.0 probe 4: irr's kappa2 ignores the levels of a factor (probe 3); the weighted kappa of the categories
# in the order c, a, b is that of the ratings recoded to numbers in that order (c = 1, a = 2, b = 3), and with an
# unused fourth category (d = 4) listed, the scale of the weights is widened
suppressPackageStartupMessages(library(irr))
options(digits = 15)
r1 <- c("a", "b", "c", "a", "b", "c", "a", "a", "b", "c", "c", "b", "a", "b", "c", "a", "b", "c", "a", "b")
r2 <- c("a", "b", "b", "a", "c", "c", "a", "b", "b", "c", "a", "b", "a", "b", "c", "c", "b", "c", "b", "b")
code <- c(c = 1, a = 2, b = 3)
cat("kappa2 equal c,a,b ", sprintf("%.15g", kappa2(data.frame(code[r1], code[r2]), "equal")$value), "\n")
cat("kappa2 squared c,a,b ", sprintf("%.15g", kappa2(data.frame(code[r1], code[r2]), "squared")$value), "\n")
# irr with numeric ratings 1, 2, 4 (3 unused): its scale has three categories
cat("kappa2 equal 1,2,4 ", sprintf("%.15g", kappa2(data.frame(c(1, 2, 4, 1, 2, 4), c(1, 4, 4, 2, 2, 1)), "equal")$value), "\n")
