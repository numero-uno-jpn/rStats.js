# 1.35.1 P3 (tests group B, model selection): the columns of the path ($anova) of step and stepAIC of an lm fit with
# scale > 0 (experiments/check1351-bsel-log.md). Black-box probe. Run: Rscript --vanilla - < experiments/check1351-bsel-probe4.R
suppressPackageStartupMessages({ library(jsonlite); library(MASS) })
d <- data.frame(
  y = c(2.1, 5.3, 1.2, 7.4, 4.1, 3.3, 6.2, 9.1, 2.4, 5.5, 8.3, 6.1),
  x1 = c(0.3, 1.2, -0.5, 2.1, 0.8, -0.2, 1.5, 2.4, -1.1, 0.9, 1.7, 1.1),
  x2 = c(1.4, -0.3, 0.6, 0.2, -1.2, 0.9, 0.4, -0.8, 1.1, -0.1, 0.7, -0.6),
  x3 = c(-0.4, 0.8, 1.3, -1.0, 0.2, 0.5, -0.7, 1.1, 0.0, -0.3, 0.9, 1.4))
f0 <- lm(y ~ x1 + x2 + x3, d)
a1 <- step(f0, scale = 2, trace = 0)$anova
a2 <- stepAIC(f0, scale = 2, trace = 0)$anova
a3 <- step(f0, trace = 0)$anova
out <- list(step_names = names(a1), step = as.list(a1), stepAIC_names = names(a2), stepAIC = as.list(a2),
  plain_names = names(a3), drop = as.list(drop1(f0, scale = 2)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
