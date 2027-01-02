# lmerTest's Type II table with an aliased interaction column, the covariate far from 0 and centred. Numbers of R only.
d <- data.frame(
  x1 = c(100030.8, 100025.1, 100027.3, 100022.4, 100026.4, 100019.4, 100020.7, 100023.6, 100024.2, 100027.9),
  g = c("yes", "no", "unknown", "no", "no", "no", "no", "no", "unknown", "no"),
  id = rep(c("s10", "s11"), each = 5),
  y = c(6.5, 4.7, 5.7, 2.8, 6.1, 3.7, 4.3, 5.1, 3.1, 3.9))
for (o in c(0, 100000, 100025)) {
  e <- d; e$x1 <- d$x1 - o
  a <- anova(lmerTest::lmer(y ~ x1 * g + (1 | id), data = e), type = 2)
  cat("origin", o, "| NumDF", a$NumDF, "| F", format(a[["F value"]], digits = 7), "| df", format(a$DenDF, digits = 6), "\n")
}
