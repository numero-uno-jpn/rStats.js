# Block J5: PMCMRplus::shirleyWilliamsTest for x and -x (htest6 H5); car, nortest, TOSTER
options(digits = 15)
suppressMessages(library(PMCMRplus))
run <- function(x, g, alt = "two.sided") { set.seed(1); r <- suppressMessages(shirleyWilliamsTest(x, g, alternative = alt, nperm = 4000)); print(list(alt = alt, statistic = c(r$statistic), p = c(r$p.value), crit = c(r$crit.value))) }
x <- c(1:6, 7:12, seq(1.5, 6.5, 1)); g <- factor(rep(0:2, each = 6))
cat("## up-down x\n"); run(x, g)
cat("## up-down -x\n"); run(-x, g)
cat("## up-down x greater, less\n"); run(x, g, "greater"); run(x, g, "less")
cat("## up-down -x greater, less\n"); run(-x, g, "greater"); run(-x, g, "less")
x2 <- c(12, 11, 10, 9.5, 9, 8, 7, 6.5, 5, 4, 3, 2); g2 <- factor(rep(0:3, each = 3))
cat("## falling\n"); run(x2, g2); cat("## rising\n"); run(-x2, g2)
{
  y <- c(1.1,1.3,2.4,2.6,3.0,3.2); h <- factor(c(1,1,2,2,3,3))
  print(car::leveneTest(y, h)); print(suppressWarnings(car::leveneTest(round(10 * y), h)))
}
{
  z <- c(6,2,5,4,5,11,1,5,6,11,10); print(unlist(nortest::pearson.test(z)[c("statistic", "p.value")])); print(unlist(nortest::pearson.test(z / 10)[c("statistic", "p.value")]))
}
{
  t <- TOSTER::tsum_TOST(m1 = 1, sd1 = 1, n1 = 1000, m2 = 0, sd2 = 3, n2 = 1000, eqb = .5, glass = "glass1"); print(t$effsize)
}
