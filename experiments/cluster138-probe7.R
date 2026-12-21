# cluster138 probe 7: KernSmooth's dpih taken apart with its own arguments: level 0 (the normal reference, which shows
# the scale used), each scalest, a fine grid, truncate FALSE, and level 1 and 2, on two vectors. Black box: public calls.
# Written for rStats.js (no ported code).
suppressMessages(library(KernSmooth))
v <- c(1, 2, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144)
s <- c(-3.1, -1.7, -0.9, -0.4, 0, 0.2, 0.7, 1.1, 1.9, 2.8, 4.4)
for (x in list(v, s)) {
  cat("sd", sprintf("%.17g", sd(x)), "IQR/1.349", sprintf("%.17g", IQR(x) / 1.349), "n", length(x), "\n")
  for (lv in 0:3) for (sc in c("minim", "stdev", "iqr")) cat(sprintf("  level %d %-5s h=%.17g\n", lv, sc, dpih(x, scalest = sc, level = lv)))
  cat("  gridsize 10001:", sprintf("%.17g", dpih(x, gridsize = 10001)), " truncate FALSE:", sprintf("%.17g", dpih(x, truncate = FALSE)),
    " range wider:", sprintf("%.17g", dpih(x, range.x = range(x) + c(-1, 1) * diff(range(x)))), "\n")
}
