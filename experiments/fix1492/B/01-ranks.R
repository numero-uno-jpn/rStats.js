# manyOneUTest, pageTest, quadeTest, williamsTest: outputs of public calls
suppressPackageStartupMessages(library(PMCMRplus))
x <- c(1:10, 11, 12, 13, 14, 15)
g <- factor(c(rep("a", 10), rep("b", 2), rep("c", 3)))
for (alt in c("two.sided", "greater", "less")) {
  r <- manyOneUTest(x, g, alternative = alt)
  cat("manyOneU", alt, "z", format(r$statistic, digits = 6), "p", format(r$p.value, digits = 6), "\n")
}
y <- matrix(c(1,2,3, 2,1,3, 1,3,2, 1,2,3, 3,1,2), ncol = 3, byrow = TRUE)
for (m in list(y, y[, 3:1], matrix(c(1,2,3, 3,2,1), ncol = 3, byrow = TRUE))) {
  for (alt in c("two.sided", "greater", "less")) {
    r <- pageTest(m, alternative = alt)
    cat("PageL", alt, "L", r$estimate, "z", format(r$statistic, digits = 6), "p", format(r$p.value, digits = 6), "\n")
  }
}
q <- quade.test(matrix(5, 10, 3))
cat("quade all tied", q$statistic, q$parameter, q$p.value, "\n")
q <- quade.test(matrix(c(1,1,1, 2,2,2), ncol = 3, byrow = TRUE))
cat("quade tied 2 blocks", q$statistic, q$p.value, "\n")
r <- williamsTest(c(1,1.1,5,5.1,9,9.1), factor(c(0,0,1,1,2,2)))
print(r$statistic); print(r$crit.value)
