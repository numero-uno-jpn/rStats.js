# W3 batch 4, plot-3: the two offset cases the rule of 38 (the offset added after regrid, on the new scale) does not
# explain. #179: lm log(y) ~ A * B + x with x near 1e294 (multiples of 2^-18 1e300), at x = 3, 7, nuisance B; as
# recorded, with offset 0, and with x and at times 2^-977 (exact). #269: lmer log(y) ~ A * B + x + (1 | S) of 7
# complete rows and 7 fixed coefficients, x near 1e8; as recorded and with x - 1e8 (exact). D: nuisance with regrid on
# designed data (does R's offset rule hold there). Public calls only.
suppressPackageStartupMessages({ library(emmeans); library(lme4) })
options(digits = 15, width = 200)
e <- function(expr) tryCatch(withCallingHandlers(expr, warning = function(w) { cat("WARNING:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
  error = function(err) paste("ERROR", conditionMessage(err)))
show <- function(lab, v) { cat("==", lab, "\n"); print(v) }
d179 <- data.frame(y = c(2.7570000000000001, 3.3039999999999998, 2.77, 1.976, 10.391999999999999, 1.665, 2.855, 2.8279999999999998, 1.847, 2.246, 1.6799999999999999, 1.46, 4.4930000000000003, NA, 2.4649999999999999),
  A = factor(c("a1", "a2", "a3", "a1", "a2", "a3", "a3", "a3", "a2", "a3", "a3", "a1", "a2", "a2", "a1")),
  B = factor(c("b1", "b1", "b1", "b2", "b2", "b2", "b2", "b1", "b1", "b1", "b1", "b2", "b1", "b2", "b1")),
  x = c(3.8146972656250002e+294, 1.9073486328125001e+294, 5.7220458984375003e+294, 3.8146972656250002e+294, 5.7220458984375003e+294, 3.8146972656250002e+294, 5.7220458984375003e+294, 3.8146972656250002e+294, 5.7220458984375003e+294, 5.7220458984375003e+294, 7.6293945312500004e+294, 5.7220458984375003e+294, 5.7220458984375003e+294, 3.8146972656250002e+294, 3.8146972656250002e+294))
f179 <- lm(log(y) ~ A * B + x, d179)
show("179 coef as recorded", coef(f179))
ip179 <- function(fit, at, off) e(emmip(fit, ~ A, plotit = FALSE, level = 0.99, wt.nuis = "proportional", offset = off, lmer.df = "asymptotic",
  regrid = "response", weights = "equal", at = list(x = at), nuisance = I("B")))
show("179 as recorded", ip179(f179, c(3, 7), 0.5))
show("179 as recorded, offset 0", ip179(f179, c(3, 7), 0))
s179 <- d179; s179$x <- d179$x * 2^-977
g179 <- lm(log(y) ~ A * B + x, s179)
show("179 x times 2^-977: coef", coef(g179))
show("179 x times 2^-977, at times 2^-977", ip179(g179, c(3, 7) * 2^-977, 0.5))
show("179 x times 2^-977, at times 2^-977, offset 0", ip179(g179, c(3, 7) * 2^-977, 0))
show("179 x times 2^-977, at 0 (the at values of the record, in the rescaled units: 1.5e-294 and 3.5e-294)", ip179(g179, c(0, 0), 0))
show("179 x times 2^-977, no nuisance, offset 0", e(emmip(g179, ~ A, plotit = FALSE, regrid = "response", at = list(x = c(0, 0)))))
TIGHT <- lmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
d269 <- data.frame(y = c(1.4990000000000001, 5.5309999999999997, 2.4500000000000002, 4.5960000000000001, 2.6800000000000002, 3.6960000000000002, NA, 101.29999999999998),
  A = factor(c("a1", "a2", "a3", "a1", "a2", "a3", "a3", "a3")),
  B = factor(c("b1", "b1", "b1", "b2", "b2", "b2", "b1", "b2")),
  x = c(100000006.26100001, 100000007.735, 100000007.10600001, 100000002.92299999, 100000002.836, 100000005.789, 100000003.589, 100000002.67900001),
  S = factor(c("s1", "s2", "s1", "s3", "s1", "s1", "s1", "s3")))
ip269 <- function(fit, off) e(emmip(fit, A ~ x, plotit = FALSE, wt.nuis = "equal", offset = off, lmer.df = "satterthwaite", df = 0.5,
  regrid = "response", weights = "cells", cov.reduce = mean, cov.keep = 3, by = I("B"), sigma = 0.4))
f269 <- e(lmer(log(y) ~ A * B + x + (1 | S), d269, control = TIGHT))
show("269 fit as recorded: fixef, sigma, theta", e(list(fixef(f269), sigma(f269), getME(f269, "theta"))))
show("269 as recorded", ip269(f269, 2))
show("269 as recorded, offset 0", ip269(f269, 0))
s269 <- d269; s269$x <- d269$x - 1e8
g269 <- e(lmer(log(y) ~ A * B + x + (1 | S), s269, control = TIGHT))
show("269 x - 1e8: fixef, sigma, theta", e(list(fixef(g269), sigma(g269), getME(g269, "theta"))))
show("269 x - 1e8, offset 0", ip269(g269, 0))
show("269 lm of the same fixed part, x - 1e8", coef(lm(log(y) ~ A * B + x, s269)))
d <- data.frame(A = factor(rep(c("a1", "a2", "a3"), 4)), B = factor(rep(c("b1", "b1", "b1", "b2", "b2", "b2"), 2)), x = (1:12) / 2,
  y = c(2.1, 3.5, 1.8, 2.9, 4.2, 2.2, 3.1, 5.0, 2.6, 3.3, 4.8, 2.7))
fd <- lm(log(y) ~ A * B + x, d)
ipd <- function(off, wn) e(emmip(fd, ~ A, plotit = FALSE, wt.nuis = wn, offset = off, regrid = "response", at = list(x = c(3, 7)), nuisance = I("B")))
show("D nuisance B proportional, offset 0.5", ipd(0.5, "proportional"))
show("D nuisance B proportional, offset 0", ipd(0, "proportional"))
show("D nuisance B equal, offset 0", ipd(0, "equal"))
show("D no nuisance, offset 0", e(emmip(fd, ~ A, plotit = FALSE, regrid = "response", at = list(x = c(3, 7)))))
show("D no nuisance, offset 0.5", e(emmip(fd, ~ A, plotit = FALSE, offset = 0.5, regrid = "response", at = list(x = c(3, 7)))))
