# check1351-emmixed-mixedprobe1 (1.35.1 P1): designed probes of fuzz1351-mixed-new differences
# (experiments/check1351-p1-emmixed-log.md). The data are the cases' own. Public calls only.
#  P1 (case 679): simulate of an lmer fit with newparams theta and beta but no sigma: does lme4 warn
#     "some parameters not specified"? (1.35.0's experiment feat135-mixed-sim1 warned for theta + beta)
#  P2 (case 102): bootMer of a binomial cbind() glmer fit with one row missing: every run fails with "number of items
#     to replace": the length of the statistic of a refit against the fit's
#  P3 (cases 302, 175): the profile intervals of lmer fits with a finer grid (delta.cutoff 1/8 is the default): does
#     R's endpoint move towards rStats.js's (302: lower 0.2465 vs R 0.2481 of .sig01; 175: .sig01 lower 0.76728)?
#  P4 (case 620): bootMer of a glmer fit (nAGQ 5) with x = 1e8 + x: the intercepts of the refits
#  P5 (case 734): simulate of a crossed lmer fit with re.form ~(1 | S) and newparams sigma 0.5: which term is
#     conditioned on, against the same call without newparams and against predict(re.form)
suppressPackageStartupMessages(library(lme4))
TIGHT <- lmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
GTIGHT <- glmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
options(digits = 15)
warns <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  list(value = v, warnings = w)
}
D679 <- data.frame(y = c(3.457, 4.553, NA, 5.813, 104.67699999999999, 3.745), x = c(1.9073486328125e+294, 1.9073486328125e+294, 1.9073486328125e+294, 1.9073486328125e+294, 1.9073486328125e+294, 1.9073486328125e+294), S = c("s01", "s01", "s02", "s02", "s03", "s03"))
D102 <- data.frame(sc = c(3, 2, 0, 1, 4, 1, 1, 0, 2, 1, 3, 3, 2, 4, 2, 0, 1, 1, 2, 2, NA, 5, 1, 1, 0, 3, 2, 2, 2, 4, 0, 3, 2, 1), fc = c(4, 0, 1, 0, 3, 3, 2, 7, 4, 3, 4, 2, 3, 2, 2, 3, 3, 4, 2, 2, NA, 3, 3, 2, 3, 1, 0, 4, 1, 1, 1, 3, 1, 1), A = c("a1", "a2", "a3", "a3", "a1", "a2", "a1", "a3", "a1", "a3", "a2", "a1", "a2", "a2", "a2", "a1", "a3", "a2", "a2", "a2", "a3", "a2", "a2", "a3", "a3", "a2", "a2", "a2", "a1", "a2", "a1", "a1", "a2", "a2"), S = c("s01", "s01", "s02", "s02", "s02", "s02", "s02", "s03", "s03", "s04", "s04", "s04", "s04", "s04", "s04", "s04", "s04", "s05", "s05", "s05", "s06", "s06", "s06", "s06", "s06", "s07", "s07", "s07", "s07", "s07", "s07", "s07", "s08", "s08"))
D302 <- data.frame(y = c(4.617, 7.737, 7.088, 5.889, 4.247, 4.673, 4.677, 4.856, 6.46, 5.509, 5.425, 3.621, 4.273, 5.037, 4.917, 4.357, 4.713, 7.55, 6.875, 4.986, 3.695, 6.585, 5.256, 5.414, 5.523, 4.815, 5.693, 2.709, 4.264, 3.564, 7.336, 6.027, 3.616, 5.442, 4.55, 5.279, 5.245, 5.599, 4.507, 6.011, 6.486, 4.099, 4.242, 6.238, 5.356, 6.408), x = c(2.817, 9.485, 6.909, 6.111, 5.682, 5.299, 6.766, 5.313, 7.795, 6.039, 5.433, 6.283, 3.666, 5.266, 8.652, 3.194, 5.775, 6.355, 5.282, 5.383, 3.571, 5.468, 5.183, 3.658, 4.491, 2.264, 11.524, 4.118, 5.207, 4.054, 7.27, 5.863, 4.484, 4.815, 4.023, 4.764, 2.218, 8.932, 6.924, 6.021, 5.957, 5.311, 5.921, 7.583, 5.881, 8.056), S = c("s01", "s01", "s01", "s01", "s01", "s01", "s02", "s02", "s02", "s02", "s02", "s02", "s02", "s02", "s03", "s03", "s03", "s03", "s03", "s04", "s04", "s04", "s04", "s04", "s04", "s04", "s05", "s05", "s05", "s05", "s05", "s05", "s05", "s06", "s06", "s06", "s07", "s07", "s08", "s08", "s08", "s08", "s08", "s08", "s08", "s08"))
D175 <- data.frame(y = c(4.889, 7.916, 7.751, NA, 4.593, 4.976), A = c("a1", "a2", "a1", "a2", "a1", "a1"), x = c(100000005.19, 100000005.19, 100000005.19, 100000005.19, 100000005.19, 100000005.19), S = c("s01", "s01", "s02", "s02", "s03", "s03"))
D620 <- data.frame(yb = c(0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 0, 1, 0), x = c(100000000.00000405, 100000000.00000545, 100000000.00000575, 100000000.00000647, 100000000.00000747, 100000000.00000256, 100000000.00000331, 100000000.00000367, 100000000.00000562, 100000000.0000026, 100000000.00000319, 100000000.00000432, 100000000.00000598, 99999999.99999936, 100000000.00000438, 100000000.00000499, 100000000.0000027, 100000000.00000393, 100000000.00000492, 100000000.00000538, 100000000.00000644, 100000000.00000307, 100000000.0000046, 100000000.00000411, 100000000.00000556, 100000000.00000387, 100000000.00000586, 100000000.0000037, 100000000.00000489, 100000000.00000389, 100000000.00000381, 100000000.00000456, 100000000.00000454, 100000000.00000349, 100000000.00000286, 100000000.00000799, 100000000.00000511, 100000000.00000334, 100000000.00000119, 100000000.0000026, 100000000.00000614, 100000000.00000452, 100000000.00000528, 100000000.00000417, 100000000.00000377, 100000000.00000358, 100000000.00000256, 100000000.00000627, 100000000.00000714, 100000000.00000459, 100000000.00000055, 100000000.00000471, 100000000.0000059, 100000000.000002, 100000000.00000557, 100000000.00000322), S = c("s01", "s01", "s01", "s01", "s01", "s01", "s02", "s02", "s02", "s02", "s02", "s02", "s03", "s03", "s03", "s04", "s04", "s04", "s04", "s05", "s05", "s05", "s06", "s06", "s06", "s06", "s06", "s07", "s07", "s08", "s08", "s08", "s08", "s09", "s09", "s09", "s09", "s09", "s10", "s10", "s10", "s10", "s10", "s10", "s10", "s11", "s11", "s11", "s12", "s12", "s12", "s12", "s12", "s12", "s12", "s12"))
D734 <- data.frame(y = c(3.92, 6.957, 4.117, 5.243, 5.31, 5.822, 6.675, 5.75, 4.903, NA, 5.927, 7.227, 6.181, 4.309, 4.792, 4.432, 6.444, 5.739, 4.664, 5.383, 4.549, 6.997, 3.306, 5.511, 4.962, 4.734), A = c("a1", "a2", "a1", "a1", "a2", "a1", "a1", "a3", "a1", "a3", "a2", "a2", "a3", "a1", "a1", "a3", "a3", "a1", "a1", "a1", "a1", "a1", "a3", "a1", "a1", "a1"), S = c("s01", "s01", "s01", "s02", "s02", "s02", "s02", "s02", "s02", "s03", "s03", "s03", "s03", "s03", "s04", "s04", "s05", "s05", "s06", "s06", "s07", "s07", "s07", "s08", "s08", "s08"), I = c("i2", "i3", "i2", "i1", "i2", "i3", "i3", "i3", "i2", "i3", "i1", "i3", "i3", "i2", "i1", "i2", "i3", "i1", "i1", "i1", "i2", "i3", "i1", "i2", "i2", "i2"))

cat("P1\n")
f1 <- lmer(y ~ x + (1 | S), data = D679, REML = TRUE, control = TIGHT)
for (np in list(list(theta = 0.1, beta = 24.699), list(theta = 0.1, beta = unname(fixef(f1))), list(theta = 0.1), list(beta = 24.699), list(theta = 0.1, beta = 24.699, sigma = 1))) {
  r <- warns(simulate(f1, nsim = 1, seed = 0, use.u = FALSE, newparams = np))
  cat(paste(names(np), collapse = "+"), "fixef", length(fixef(f1)), "warnings:", length(r$warnings), r$warnings, "\n")
}
D679b <- transform(D679, x = c(1.2, 2.5, 3.1, 0.7, 1.9, 2.2))
f1b <- lmer(y ~ x + (1 | S), data = D679b, REML = TRUE, control = TIGHT)
r <- warns(simulate(f1b, nsim = 1, seed = 0, newparams = list(theta = 0.1, beta = c(1, 2))))
cat("x varies, theta+beta warnings:", length(r$warnings), r$warnings, "\n")
f1c <- lmer(Reaction ~ Days + (1 | Subject), data = sleepstudy, control = TIGHT)
r <- warns(simulate(f1c, nsim = 1, seed = 0, newparams = list(theta = 1, beta = c(250, 10))))
cat("sleepstudy, theta+beta warnings:", length(r$warnings), r$warnings, "\n")

cat("P2\n")
f2 <- glmer(cbind(sc, fc) ~ A + (1 | S), data = D102, family = binomial(), control = GTIGHT)
stat <- function(f) c(fixef(f), sapply(VarCorr(f), function(v) attr(v, "stddev")), -2 * as.numeric(logLik(f)))
cat("t0", length(stat(f2)), stat(f2), "\n")
s <- simulate(f2, nsim = 2, seed = 1)
for (k in 1:2) {
  r <- warns({ g <- refit(f2, s[[k]]); stat(g) })
  cat("refit", k, "class of sim", class(s[[k]]), "dim", dim(s[[k]]), "stat length", length(r$value), r$value, "warnings", r$warnings, "\n")
}
D102b <- D102[!is.na(D102$sc), ]
f2b <- glmer(cbind(sc, fc) ~ A + (1 | S), data = D102b, family = binomial(), control = GTIGHT)
r <- warns(bootMer(f2b, stat, nsim = 2, seed = 1))
cat("without the NA row: bootMer t", if (is.character(r$value)) r$value else r$value$t, "warnings", r$warnings, "\n")
r <- warns(bootMer(f2, stat, nsim = 2, seed = 1))
cat("with the NA row: bootMer t", if (is.character(r$value)) r$value else r$value$t, "warnings", r$warnings, "\n")

cat("P3\n")
f3 <- lmer(y ~ x + (1 | S), data = D302, REML = TRUE, control = TIGHT)
for (dc in c(1 / 8, 1 / 32, 1 / 128)) {
  r <- warns(confint(profile(f3, delta.cutoff = dc, maxpts = 1000), level = 0.95))
  cat("302 delta.cutoff", dc, "\n"); print(r$value); cat("warnings", length(r$warnings), "\n")
}
f4 <- lmer(y ~ A + x + (1 | S), data = D175, REML = TRUE, control = TIGHT)
for (dc in c(1 / 8, 1 / 32, 1 / 128)) {
  r <- warns(confint(profile(f4, which = "theta_", delta.cutoff = dc, maxpts = 1000), level = 0.9))
  cat("175 delta.cutoff", dc, "\n"); print(r$value); cat("warnings", length(r$warnings), "\n")
}

cat("P4\n")
f5 <- glmer(yb ~ x + (1 | S), data = D620, family = binomial(), nAGQ = 5, control = GTIGHT)
print(fixef(f5)); print(getME(f5, "theta"))
r <- warns(bootMer(f5, function(f) fixef(f), nsim = 5, seed = 0))
print(r$value$t); cat("warnings", r$warnings, "\n")
D620c <- transform(D620, x = x - 1e8)
f5c <- glmer(yb ~ x + (1 | S), data = D620c, family = binomial(), nAGQ = 5, control = GTIGHT)
cat("x - 1e8:\n"); print(fixef(f5c)); print(getME(f5c, "theta"))

cat("P5\n")
f6 <- lmer(y ~ A + (1 | S) + (1 | I), data = D734, REML = TRUE, control = TIGHT)
print(getME(f6, "theta")); print(sigma(f6))
a <- warns(simulate(f6, nsim = 1, seed = 0, re.form = ~(1 | S), newparams = list(sigma = 0.5)))$value[[1]]
b <- simulate(f6, nsim = 1, seed = 0, re.form = ~(1 | S))[[1]]
cc <- warns(simulate(f6, nsim = 1, seed = 0, re.form = ~(1 | S), newparams = list(theta = getME(f6, "theta"), beta = fixef(f6), sigma = 0.5)))$value[[1]]
pS <- predict(f6, re.form = ~(1 | S)); pI <- predict(f6, re.form = ~(1 | I)); pN <- predict(f6, re.form = NA)
cat("newparams sigma vs none:", head(a - b), "\n")
cat("newparams sigma vs full newparams:", max(abs(a - cc)), "\n")
cat("none minus predict S:", head(b - pS), "\n")
cat("sigma minus predict S:", head(a - pS), "\n")
cat("sigma minus predict I:", head(a - pI), "\n")
cat("sigma minus predict NA:", head(a - pN), "\n")
