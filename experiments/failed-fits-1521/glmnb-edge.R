d <- data.frame(x1 = c(120, 289, 240, 341, 343, 300, 201, 274, 248, 62, 321, 249, 243, 273, 241, 374, 331),
  g = c("placebo", "drug2", "drug", "placebo", "placebo", "drug", "drug2", "drug2", "drug3", "drug2", "drug2", "drug3", "drug3", "placebo", "drug3", "drug2", "placebo"),
  y = c(4, 12, 2, 4, 5, 0, 4, 2, 1, 9, 2, 1, 0, 0, 3, 1, 1))
f <- MASS::glm.nb(y ~ x1 + g + g:x1, data = d, link = sqrt); print(f$twologlik, digits = 10); print(f$theta); print(signif(fitted(f), 4)); print(f$converged); print(f$th.warn); print(coef(f)); print(warnings())
