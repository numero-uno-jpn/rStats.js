# glm with the cauchit link on separated data counts a column too few (R 4.6.2)
d <- data.frame(x2 = c(4.17, 4.45, 4.53, 5.88, 3.25, 4.81, 6.34), g = c("A", "A", "B", "B", "B", "B", "B"), y = c(0, 0, 1, 1, 1, 0, 0))
for (l in c("logit", "probit", "cauchit")) {
  f <- suppressWarnings(glm(y ~ x2 + g + g:x2, data = d, family = binomial(link = l)))
  cat(l, ": rank of the design", qr(model.matrix(f))$rank, ", of the fit", f$rank, ", df.residual", f$df.residual, ", deviance", f$deviance, ", converged", f$converged, "\n")
  print(coef(f))
}
