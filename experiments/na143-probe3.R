# 1.43.0 stage 3, probe 3: (a) whether the formula methods of kruskal.test, friedman.test, quade.test, fligner.test,
# bartlett.test and PMCMRplus::pageTest take na.action (na.fail with an NA in a used row errs only if it is applied;
# na.omit and na.exclude give the same statistic as the data without the row); (b) what lm.influence() and influence()
# of lm and glm fits with na.exclude return at the rows left out.
suppressPackageStartupMessages(library(PMCMRplus))
show <- function(label, expr) cat(label, ":", tryCatch(paste(format(expr, digits = 10), collapse = " "), error = function(e) paste("ERROR:", substr(conditionMessage(e), 1, 100))), "\n")
d <- data.frame(y = c(3.1, 4.2, 5.9, 2.2, 6.1, 7.3, 4.4, 5.5, 8.0, 3.3, 6.6, 7.7),
  g = factor(rep(c("a", "b", "c"), 4)), b = factor(rep(1:4, each = 3)))
na <- d; na$y[5] <- NA
cc <- d[-5, ]
for (a in c("none", "omit", "exclude", "fail", "pass")) {
  act <- switch(a, none = NULL, omit = na.omit, exclude = na.exclude, fail = na.fail, pass = na.pass)
  args <- if (is.null(act)) list() else list(na.action = act)
  show(paste("kruskal", a), do.call(function(...) kruskal.test(y ~ g, data = na, ...), args)$statistic)
  show(paste("fligner", a), do.call(function(...) fligner.test(y ~ g, data = na, ...), args)$statistic)
  show(paste("bartlett", a), do.call(function(...) bartlett.test(y ~ g, data = na, ...), args)$statistic)
  show(paste("friedman", a), do.call(function(...) friedman.test(y ~ g | b, data = na, ...), args)$statistic)
  show(paste("quade", a), do.call(function(...) quade.test(y ~ g | b, data = na, ...), args)$statistic)
  show(paste("Page test", a), do.call(function(...) pageTest(y ~ g | b, data = na, ...), args)$statistic)
}
show("kruskal complete", kruskal.test(y ~ g, data = cc)$statistic)
show("fligner complete", fligner.test(y ~ g, data = cc)$statistic)
show("bartlett complete", bartlett.test(y ~ g, data = cc)$statistic)
show("friedman 3 blocks", friedman.test(y ~ g | b, data = d[d$b != 2, ])$statistic)
show("quade 3 blocks", quade.test(y ~ g | b, data = d[d$b != 2, ])$statistic)
show("Page test 3 blocks", pageTest(y ~ g | b, data = d[d$b != 2, ])$statistic)
# (b) influence under na.exclude
x <- c(1.2, 2.3, NA, 4.1, 5.0, 6.2, 7.1, 8.3, 9.0, 10.4)
yy <- c(2.0, 2.9, 4.2, 5.1, NA, 7.3, 7.9, 9.4, 10.1, 11.8)
f <- lm(yy ~ x, na.action = na.exclude)
for (fn in c("lm.influence", "influence")) {
  i <- if (fn == "lm.influence") lm.influence(f) else influence(f)
  cat(fn, "lm names:", names(i), "\n")
  for (k in names(i)) if (is.numeric(i[[k]])) cat("  ", k, "dim/len:", NROW(i[[k]]), "rows 3 and 5:", format(if (is.matrix(i[[k]])) i[[k]][c(3, 5), ] else i[[k]][c(3, 5)]), "\n")
}
yb <- c(0, 0, 1, 0, NA, 1, 0, 1, 1, 1)
g <- glm(yb ~ x, family = binomial, na.action = na.exclude)
for (fn in c("lm.influence", "influence")) {
  i <- if (fn == "lm.influence") lm.influence(g) else influence(g)
  cat(fn, "glm names:", names(i), "\n")
  for (k in names(i)) if (is.numeric(i[[k]])) cat("  ", k, "dim/len:", NROW(i[[k]]), "rows 3 and 5:", format(if (is.matrix(i[[k]])) i[[k]][c(3, 5), ] else i[[k]][c(3, 5)]), "\n")
}
cat("do.coef FALSE:", names(lm.influence(f, do.coef = FALSE)), "\n")
# (c) the value of sigma at the rows left out against the fits' residual standard errors
cat("lm sigma:", format(summary(f)$sigma, digits = 10), " glm sqrt(deviance/df):", format(sqrt(deviance(g) / df.residual(g)), digits = 10), " glm sqrt(pearson/df):", format(sqrt(sum(residuals(g, "pearson")^2, na.rm = TRUE) / df.residual(g)), digits = 10), "\n")
cat("lm sigma rows 1, 2:", format(lm.influence(f)$sigma[1:2], digits = 10), "\n")
