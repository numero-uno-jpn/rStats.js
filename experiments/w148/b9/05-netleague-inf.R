# b9 item 3: netleague's cells where exp overflows (TE 1e8 with sm "OR", case 44 of the netleague cases of
# fuzz1351-tests-Cnet): the estimate's text and width by digits, and an estimate that overflows next to finite ones
# (TE 800 and 0.5: exp(800) overflows, exp(0.5) does not)
suppressPackageStartupMessages(library(netmeta))
f <- suppressWarnings(netmeta(c(1e8, 1e8), c(0.345, 0.266), c("A", "B"), c("B", "C"), c("s01", "s02"), sm = "OR"))
for (d in c(0, 1, 2, 4, 6)) {
  t <- netleague(f, common = FALSE, random = TRUE, backtransf = TRUE, digits = d)$random
  cat("digits", d, ":", paste0("<", as.vector(t(as.matrix(t))), ">", collapse = " "), "\n")
}
g <- netmeta(c(800, 0.5), c(0.345, 0.266), c("A", "B"), c("B", "C"), c("s01", "s02"), sm = "OR")
for (d in c(2, 4)) {
  t <- netleague(g, common = FALSE, random = TRUE, backtransf = TRUE, digits = d)$random
  cat("mixed digits", d, ":", paste0("<", as.vector(t(as.matrix(t))), ">", collapse = " "), "\n")
}
g2 <- netmeta(c(-800, 0.5), c(0.345, 0.266), c("A", "B"), c("B", "C"), c("s01", "s02"), sm = "OR")
t <- netleague(g2, common = FALSE, random = TRUE, backtransf = TRUE, digits = 4)$random
cat("underflow digits 4 :", paste0("<", as.vector(t(as.matrix(t))), ">", collapse = " "), "\n")
