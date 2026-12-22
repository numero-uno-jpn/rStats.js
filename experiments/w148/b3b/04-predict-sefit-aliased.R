# B3b probe 4 (public calls only): lme4's predict with se.fit on newdata for the lmer fit of fuzz1351-mixed-w148 case
# 613 (x constant at 1e8, so its column is dropped as aliased): R gives every row the same standard error; the same fit
# without x in the formula, and with x made to vary, for comparison.
suppressPackageStartupMessages(library(lme4))
D <- data.frame(y = c(11.112, 108.143, 8.0009999999999994, NA, 5.6479999999999997, 6.5519999999999996), x = c(100000000.00000191, 100000000.00000191, 100000000.00000191, 100000000.00000191, 100000000.00000191, 100000000.00000191), A = c("a1", "a2", "a1", "a1", "a3", "a2"), S = c("s01", "s01", "s02", "s02", "s03", "s03"), o = c(0.40799999999999997, 0.124, -0.29099999999999998, 0.48899999999999999, -0.058999999999999997, 0.441), stringsAsFactors = FALSE)
ND <- data.frame(S = c("s99", "s02", "s03", "s02"), A = c("a2", "a1", "a1", "a1"), x = c(110000000.0000021, 110000000.0000021, 110000000.0000021, 110000000.0000021), o = c(-0.36699999999999999, 0.374, -0.16500000000000001, -0.187), stringsAsFactors = FALSE)
ctl <- lmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
p <- function(label, f) { cat("==", label, "\n"); print(fixef(f), digits = 12); r <- predict(f, newdata = ND, allow.new.levels = TRUE, se.fit = TRUE); print(rbind(fit = r$fit, se = r$se.fit), digits = 12) }
p("y ~ x + A + (1 | S), x constant", lmer(y ~ x + A + (1 | S), D, control = ctl))
p("y ~ A + (1 | S)", lmer(y ~ A + (1 | S), D, control = ctl))
D2 <- D; D2$x <- D2$x + c(0, 1, 2, 0, 1, 2)
p("y ~ x + A + (1 | S), x varying", lmer(y ~ x + A + (1 | S), D2, control = ctl))
# the same calls on balanced data without aliasing or missing values: does lme4's se.fit vary with the group and the
# level of A (groups of 1, 2 and 4 rows)?
set.seed(148401)
E <- data.frame(S = c("s01", "s02", "s02", "s03", "s03", "s03", "s03", "s04", "s04", "s04"), A = rep(c("a1", "a2"), 5), stringsAsFactors = FALSE)
E$y <- round(5 + c(a1 = 0, a2 = 1)[E$A] + rnorm(4)[match(E$S, c("s01", "s02", "s03", "s04"))] + rnorm(10, 0, 0.5), 3)
NE <- data.frame(S = c("s01", "s02", "s03", "s99", "s01"), A = c("a1", "a1", "a1", "a1", "a2"), stringsAsFactors = FALSE)
fe <- lmer(y ~ A + (1 | S), E, control = ctl)
print(c(theta = getME(fe, "theta"), sigma = sigma(fe)), digits = 12)
re <- predict(fe, newdata = NE, allow.new.levels = TRUE, se.fit = TRUE)
print(rbind(fit = re$fit, se = re$se.fit), digits = 12)
print(sqrt(diag(as.matrix(vcov(fe)))), digits = 12)
cat("E$y", sprintf("%.17g", E$y), "
")
