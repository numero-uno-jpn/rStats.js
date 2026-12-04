# 1.35.1 P3h: does geepack use a given zcor with corstr other than "userdefined" (the covering array's rows with zcor
# and unstructured, ar1, exchangeable or independence gave R's alpha one per zcor column)? Public calls only.
suppressPackageStartupMessages(library(geepack))
set.seed(6)
d <- data.frame(id = rep(1:8, each = 4), x1 = round(rnorm(32, 0, 2), 3), x2 = round(runif(32), 3))
d$y <- round(5 + d$x1 - d$x2 + rep(rnorm(8, 0, 0.5), each = 4) + rnorm(32), 3)
z <- do.call(rbind, rep(list(cbind(c(1, 0, 0, 1, 0, 1), c(0, 1, 1, 0, 1, 0))), 8))
ctl <- geese.control(epsilon = 1e-10, maxit = 200)
for (cs in c("independence", "exchangeable", "ar1", "unstructured", "userdefined")) {
  f <- geeglm(y ~ x1 + x2, id = id, data = d, corstr = cs, zcor = z, control = ctl)
  g <- geeglm(y ~ x1 + x2, id = id, data = d, corstr = cs, control = if (cs == "userdefined") ctl else ctl, zcor = if (cs == "userdefined") z else NULL)
  cat(cs, "with zcor:", format(coef(f), digits = 12), "alpha", format(summary(f)$corr$Estimate, digits = 8), "\n")
  cat(cs, "without :", format(coef(g), digits = 12), "alpha", format(summary(g)$corr$Estimate, digits = 8), "\n")
}
