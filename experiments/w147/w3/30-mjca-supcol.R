# W3 batch 3 (mv-3): ca's mjca with supplementary variables before or between the active ones, and the adjusted colcor
suppressPackageStartupMessages(library(ca))
pr <- function(label, f) {
  cat(label, "\n")
  cat(" sv", format(f$sv, digits = 17), "\n")
  cat(" colcoord\n"); write.table(format(round(f$colcoord, 12)), sep = " ", col.names = FALSE)
  cat(" colcor\n"); write.table(format(round(f$colcor, 12)), sep = " ", col.names = FALSE)
}
# case 522: v2 supplementary between v1 and v3, then the same data with v2 last
d <- data.frame(v1 = c("a2","a2","a1","a1","a1","a1","a2","a3"), v2 = c("b2","b3","b1","b1","b2","b3","b1","b2"),
                v3 = c("c2","c2","c1","c2","c3","c3","c1","c1"), stringsAsFactors = TRUE)
pr("A: adjusted, v2 sup in the middle", mjca(d, lambda = "adjusted", supcol = 2))
pr("B: adjusted, v2 sup last", mjca(d[, c(1, 3, 2)], lambda = "adjusted", supcol = 3))
pr("C: indicator, v2 sup in the middle", mjca(d, lambda = "indicator", supcol = 2))
pr("D: indicator, v2 sup last", mjca(d[, c(1, 3, 2)], lambda = "indicator", supcol = 3))
# case 594: v1 and v3 supplementary, v2 and v4 active; then the active ones first
e <- data.frame(v1 = c("a3","a2","a2","a1","a3"), v2 = c("b2","b1","b2","b1","b2"), v3 = c("c1","c1","c1","c2","c1"),
                v4 = c("d1","d2","d2","d1","d2"), stringsAsFactors = TRUE)
pr("E: Burt, v1 and v3 sup", mjca(e, lambda = "Burt", supcol = c(1, 3)))
pr("F: Burt, v1 and v3 sup moved last", mjca(e[, c(2, 4, 1, 3)], lambda = "Burt", supcol = c(3, 4)))
# a designed adjusted case of four active variables (the colcor denominator: off-diagonal Burt inertia over mass)
g <- data.frame(p = c("x","x","y","y","z","z","x","y","z","x"), q = c("u","v","u","v","u","v","v","u","u","u"),
                r = c("m","m","n","n","m","n","o","o","m","n"), s = c("h","k","h","k","k","h","h","k","h","k"), stringsAsFactors = TRUE)
pr("G: adjusted, four active", mjca(g, lambda = "adjusted"))
cat(" colpcoord\n"); write.table(format(round(mjca(g, lambda = "adjusted")$colpcoord, 12)), sep = " ", col.names = FALSE)
