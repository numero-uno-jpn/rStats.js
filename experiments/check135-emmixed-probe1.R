# check135-emmixed-probe1: three questions of the first comparison of fuzz135-emmixed (experiments/check135-emmixed-log.md,
# section 2), on the data of three cases of its first run (written in here; cases 25, 133 and 557 of that run).
#  1. emmeans' weights = "proportional" with covariate values given in `at`: are the frequencies those of the rows of
#     the data with exactly those values (case 25: the values were drawn from the data)? The same with values that
#     are not in the data.
#  2. The Scheffe adjustment of the 15 pairwise differences of 6 cell means, one of them not estimable (case 133):
#     the critical value R uses, against sqrt(r qf(0.95, r, df)) for r = 4 (the rank of the estimable differences)
#     and r = 5.
#  3. lmer(y ~ x + (x || S)) (case 557): the REML criterion at lme4's theta and at rStats.js's (0, 0.1165...): a fit
#     started there with one evaluation of the optimiser (maxeval = 1, no restart at the edge; ?lmerControl), its theta
#     recorded to show that it stayed at the start.
# Public calls only.
suppressPackageStartupMessages({ library(jsonlite); library(lme4); library(emmeans) })
num <- function(v) I(sprintf("%.17g", as.vector(v)))
out <- list(R = R.version.string, emmeans = as.character(packageVersion("emmeans")), lme4 = as.character(packageVersion("lme4")))
# case 25: y ~ A + B + A:x
d25 <- data.frame(y = c(14.693, 9.842, 12.122, 14.917, 17.571, 16.379, 8.588, 8.988), A = c("a2", "a1", "a1", "a1", "a3", "a2", "a3", "a1"), B = c("b2", "b1", "b2", "b2", "b2", "b1", "b1", "b2"), x = c(5.668, 6.613, 4.174, 2.578, 5.257, 3.742, 3.72, 8.288), stringsAsFactors = FALSE)
# case 133: y ~ A * B + x
d133 <- data.frame(y = c(9.162, 7.985, 10.435, 10.066, 10.718, 11.296, 9.693, 12.906, 11.532, 8.885, 8.688, 7.708), A = c("a1", "a1", "a1", "a1", "a1", "a3", "a3", "a3", "a1", "a1", "a3", "a1"), B = c("b3", "b3", "b1", "b1", "b2", "b3", "b2", "b2", "b1", "b1", "b3", "b2"), x = c(0.0000256, 0.0000205, -0.0000823, 0.0001347, -0.000058, 0.0000397, -0.0000179, 0.0000439, -0.0000496, -0.0000558, -0.0000822, -0.000105), stringsAsFactors = FALSE)
# case 557: y ~ x + (x || S)
d557 <- data.frame(y = c(4.87, 7.57, 8.053, 4.16, 5.758, 2.198, 2.001, 4.948, 2.461, 5.801, 6.34, 4.75, 7.87, 6.766, 5.442, 4.743, 7.67, 4.955, 6.938, 9.909, 2.17, 2.216, 5.085, 6.056, 7.754, 3.202, 7.783, 9.144, 5.041), x = c(4.06, 6.202, 3.087, 1.19, 6.26, 4.708, 5.204, 2.825, 8.268, 5.11, 2.914, 6.336, 4.635, 3.82, 4.227, 4.056, 5.968, 5.306, 4.359, 7.161, 0.536, 3.024, 2.864, 6.312, 4.716, 2.617, 6.405, 7.526, 2.865), S = c("s01", "s01", "s01", "s01", "s01", "s01", "s01", "s01", "s01", "s01", "s01", "s01", "s02", "s02", "s02", "s02", "s03", "s03", "s03", "s03", "s03", "s03", "s03", "s03", "s03", "s03", "s03", "s03", "s03"), stringsAsFactors = FALSE)
js557 <- c(0.0000000000000000, 0.11651542041445274); jscrit557 <- 119.92710653533783
# 1
f25 <- lm(y ~ A + B + A:x, data = d25)
p1 <- list()
for (at in list(c(4.174, 5.668), c(4.1745, 5.6685))) {
  rg <- ref_grid(f25, at = list(x = at))
  e <- emmeans(f25, ~ A, weights = "proportional", at = list(x = at))
  p1[[length(p1) + 1]] <- list(at = num(at), grid = as.data.frame(rg@grid), weights = num(weights(rg)),
    emmean = num(summary(e)$emmean), mesg = I(attr(summary(e), "mesg")))
}
out$weights <- p1
out$xcounts <- as.list(table(d25$x[d25$x %in% c(4.174, 5.668)]))
# 2
f133 <- lm(y ~ A * B + x, data = d133)
k <- contrast(emmeans(f133, ~ A * B), "revpairwise", adjust = "scheffe")
s <- summary(k, infer = c(TRUE, FALSE))
crit <- (s$estimate - s$lower.CL) / s$SE
out$scheffe <- list(crit = num(crit[!is.na(crit)]), df = num(s$df[1]), mesg = I(attr(s, "mesg")),
  r4 = num(sqrt(4 * qf(0.95, 4, s$df[1]))), r5 = num(sqrt(5 * qf(0.95, 5, s$df[1]))))
# 3
f557 <- lmer(y ~ x + (x || S), data = d557)
at <- function(th) {
  g <- suppressWarnings(lmer(y ~ x + (x || S), data = d557, start = list(theta = th),
    control = lmerControl(restart_edge = FALSE, boundary.tol = 0, calc.derivs = FALSE, optCtrl = list(maxeval = 1))))
  list(theta = num(getME(g, "theta")), crit = num(REMLcrit(g)))
}
out$local <- list(thetaR = num(getME(f557, "theta")), critR = num(REMLcrit(f557)), atR = at(getME(f557, "theta")),
  atJs = at(js557), jscrit = num(jscrit557))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
