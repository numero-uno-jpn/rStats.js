# check1351-emmixed-sqrtneg1 (1.35.1 P1): the back-transformation of the sqrt scale below 0 (fuzz1351-emmeans-new case
# 303: R shows no null column for null = -0.5 on the response scale, so its inverse there is 0). The response, SE and
# bias-adjusted response of a predicted sqrt mean below 0, and the regrid. Public calls only.
suppressPackageStartupMessages(library(emmeans))
d <- data.frame(x = 1:8, y = c(9.1, 7.2, 6.3, 4.1, 3.2, 2.4, 1.1, 0.6))
f <- lm(sqrt(y) ~ x, data = d)
print(coef(f), digits = 15)
e <- emmeans(f, "x", at = list(x = c(2, 12, 14)))
print(as.data.frame(summary(e)), digits = 15)
print(as.data.frame(summary(e, type = "response")), digits = 15)
print(as.data.frame(summary(e, type = "response", bias.adjust = TRUE, sigma = 0.4)), digits = 15)
print(as.data.frame(summary(regrid(e))), digits = 15)
print(as.data.frame(summary(regrid(e, bias.adjust = TRUE, sigma = 0.4))), digits = 15)
print(as.data.frame(test(e, null = -0.5, type = "response")), digits = 15)
print(as.data.frame(summary(e, type = "response", infer = TRUE, null = -0.5)), digits = 15)
