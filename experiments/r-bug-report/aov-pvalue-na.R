# the sphericity corrections of summary() of car's Anova where they cannot be computed: fewer subjects than conditions
suppressMessages(library(car))
set.seed(1)
for (n in c(3, 8)) {
  y <- matrix(round(rnorm(n * 4, rep(c(5, 6, 6, 7), each = n)), 2), n)
  a <- Anova(lm(y ~ 1), idata = data.frame(t = factor(1:4)), idesign = ~t, type = 3)
  s <- summary(a, multivariate = FALSE)
  cat("subjects", n, "\n"); print(s$pval.adjustments); print(s$sphericity.tests)
}
