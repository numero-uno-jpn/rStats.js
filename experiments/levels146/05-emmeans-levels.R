# 1.46.0: emmeans of a fit whose numeric column is a factor through rStats.js's levels option (R: the column made a
# factor with the same levels before the fit). The same data as test/emmeansLevels146.test.ts.
suppressPackageStartupMessages(library(emmeans))
i <- 0:23
wd <- c(1, 5, 10)[i %% 3 + 1]
wx <- sin(i * 1.7) * 2 + i / 6
wy <- wx + ifelse(wd == 10, 1, 0) + cos(i * 3.1)
wb <- as.integer(wy + sin(i * 7) > 2)
d <- data.frame(y = wy, yb = wb, x = wx, dose = factor(wd, levels = c(10, 1, 5)))
s <- summary(emmeans(lm(y ~ x + dose, d), "dose"))
cat("lm dose:", as.character(s$dose), "\n")
cat("lm emmean:", format(s$emmean, digits = 17), "\n")
cat("lm SE:", format(s$SE, digits = 17), "\n")
cat("lm df:", format(s$df, digits = 17), "\n")
s2 <- summary(emmeans(glm(yb ~ x + dose, binomial, d), "dose"))
cat("glm dose:", as.character(s2$dose), "\n")
cat("glm emmean:", format(s2$emmean, digits = 17), "\n")
cat("glm SE:", format(s2$SE, digits = 17), "\n")
