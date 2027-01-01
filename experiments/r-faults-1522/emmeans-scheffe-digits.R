# The rank of emmeans' Scheffe method depends on options(digits) (R 4.6.2, emmeans 2.0.4)
d <- data.frame(g = factor(rep(c("a", "b", "c"), c(5, 7, 8))), h = factor(rep(c("p", "q"), 10)),
  y = c(4.1, 5.2, 3.9, 6.1, 4.4, 5.0, 4.7, 5.5, 5.1, 6.6, 5.8, 6.0, 5.5, 7.1, 6.2, 6.9, 7.0, 6.2, 6.8, 8.1))
fit <- lm(y ~ g + h, data = d)
e <- emmeans::contrast(emmeans::emmeans(fit, ~ g | h), "eff", adjust = "scheffe")
cat("critical values for rank 2 and 3:", sqrt(2 * qf(.95, 2, 16)), sqrt(3 * qf(.95, 3, 16)), "\n")
for (k in c(7, 10, 15, 16, 17, 22)) {
  options(digits = k)
  s <- summary(e, infer = c(TRUE, TRUE))
  a <- as.data.frame(s)
  m <- attr(s, "mesg")
  options(digits = 7)
  cat("digits", k, ": critical value", (a$upper.CL[1] - a$estimate[1]) / a$SE[1], ", p", format(a$p.value[1:3], digits = 6), "\n")
  cat("   ", grep("scheffe", m, value = TRUE), sep = " | "); cat("\n")
}
cat("the contrasts:\n"); print(e@linfct, digits = 17)
