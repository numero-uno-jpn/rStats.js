# emmeans124-nest2.R: follow-up of experiment 2 (1.24.0, experiment 2b). The weights other than equal with a nesting
# (the overall mean of the cows example), the tukey family size printed when the nests' by groups differ in size (the
# larger group first), the detection rules probed with designed data (a factor whose levels are partly in one level
# of another; two factors that are relabelings of each other; a one-level grouping factor; A:B with neither main
# effect; A*B + A:C; a three-way term without a main effect), joint_tests with nesting, emmeans of a grid, emtrends.
library(jsonlite)
library(emmeans)
out <- list(R = R.version.string, arch = R.version$arch, emmeans = as.character(packageVersion("emmeans")))
run <- function(expr) {
  warns <- character()
  msgs <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
                             message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") })
  if (is.list(val) && !is.null(val$error)) return(list(error = val$error, warnings = warns, messages = msgs))
  list(value = val, warnings = warns, messages = msgs)
}
ginfo <- function(g, ...) {
  s <- summary(g, ...)
  list(table = as.data.frame(s), mesg = attr(s, "mesg"), linfct = unname(g@linfct), nesting = g@model.info$nesting,
       by = g@misc$by.vars)
}
jinfo <- function(j) list(table = as.data.frame(j), mesg = attr(j, "mesg"), est.fcns = lapply(attr(j, "est.fcns"), unname))
cows <- data.frame(
  route = factor(rep(c("injection", "oral"), c(5, 9))),
  drug = factor(rep(c("Bovineumab", "Charloisazepam", "Angustatin", "Herefordmycin", "Mollycoddle"), c(3, 2, 4, 2, 3))),
  resp = c(34, 35, 34, 44, 43, 36, 33, 36, 32, 26, 25, 25, 24, 24))
cows.lm <- lm(resp ~ route + drug, data = cows)
for (w in c("equal", "proportional", "outer", "cells", "flat")) {
  out[[paste0("overall_", w)]] <- run(ginfo(emmeans(cows.lm, ~ 1, weights = w)))
  out[[paste0("drug_", w)]] <- run(ginfo(emmeans(cows.lm, "drug", weights = w)))
}
out$route_vec <- run(ginfo(emmeans(cows.lm, "route", weights = c(1, 2, 3, 4, 5))))
out$route_vec2 <- run(ginfo(emmeans(cows.lm, "route", weights = c(1, 2))))
# the tukey family with by groups of different sizes, the larger first
cows2 <- cows
cows2$route <- factor(cows2$route, levels = c("oral", "injection"))
c2 <- lm(resp ~ route + drug, data = cows2)
out$fam_larger_first <- run(ginfo(pairs(emmeans(c2, "drug", by = "route"))))
out$fam_ci <- run(ginfo(confint(pairs(emmeans(c2, "drug", by = "route")))))
out$fam_mvt <- run({ set.seed(1); ginfo(pairs(emmeans(c2, "drug", by = "route")), adjust = "mvt") })
out$fam_scheffe <- run(ginfo(pairs(emmeans(c2, "drug", by = "route")), adjust = "scheffe"))
out$fam_emm_by <- run(ginfo(emmeans(c2, "drug", by = "route")))
out$fam_emm_by_bonf <- run(ginfo(emmeans(c2, "drug", by = "route"), infer = c(TRUE, TRUE), adjust = "bonferroni"))
out$fam_consec <- run(ginfo(contrast(emmeans(c2, "drug", by = "route"), "trt.vs.ctrl")))
out$cows_joint <- run(jinfo(joint_tests(cows.lm)))
out$cows_joint_by <- run(jinfo(joint_tests(cows.lm, by = "route")))
out$cows_rg_emm <- run(ginfo(emmeans(ref_grid(cows.lm), "route")))
out$cows_rg_emm2 <- run(ginfo(emmeans(emmeans(cows.lm, "drug"), "route")))
out$cows_test_joint <- run(as.data.frame(test(pairs(emmeans(cows.lm, "drug", by = "route")), joint = TRUE)))

# Detection probes. y and a balanced layout of 24 rows.
y <- c(5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9, 7.7, 8.1, 9.9, 8.4, 7.2, 10.1)
# (1) partly nested: P's levels p1, p2 only in g1, p3 only in g2, p4 in both
g <- factor(rep(c("g1", "g2"), each = 12))
P <- factor(c(rep(c("p1", "p2", "p4"), each = 4), rep(c("p3", "p4"), each = 6)))
d1 <- data.frame(g, P, y)
out$partial <- run(ginfo(ref_grid(lm(y ~ g + P, data = d1))))
# (2) relabelings: Q is g with other labels
Q <- factor(ifelse(g == "g1", "q1", "q2"))
d2 <- data.frame(g, Q, y, P)
out$relabel <- run(ginfo(ref_grid(lm(y ~ g + Q + P, data = d2))))
# (3) a one-level factor and a nested one
one <- factor(rep("o", 24))
K <- factor(rep(c("k1", "k2", "k3"), 8))
d3 <- data.frame(one, K, g, y)
out$onelevel <- run(ginfo(ref_grid(lm(y ~ g + K, data = d3))))
# (4) terms: A:B only, A*B + A:C, A*B + A:B:C
A <- factor(rep(c("a1", "a2"), each = 12))
B <- factor(rep(rep(c("b1", "b2", "b3"), each = 4), 2))
C <- factor(rep(c("c1", "c2"), 12))
d4 <- data.frame(A, B, C, y)
out$t_AB_only <- run(ginfo(ref_grid(lm(y ~ A:B, data = d4))))
out$t_AB_AC <- run(ginfo(ref_grid(lm(y ~ A * B + A:C, data = d4))))
out$t_AB_ABC <- run(ginfo(ref_grid(lm(y ~ A * B + A:B:C, data = d4))))
out$t_AB_ABC_C <- run(ginfo(emmeans(lm(y ~ A * B + A:B:C, data = d4), "C")))
out$t_AB_ABC_A <- run(ginfo(emmeans(lm(y ~ A * B + A:B:C, data = d4), "A")))
out$t_AB_ABC_joint <- run(jinfo(joint_tests(lm(y ~ A * B + A:B:C, data = d4))))
# (5) a covariate with nesting, and emtrends
x <- c(1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3, 0.5, 1.7, 2.1, 1.3, 0.6, 2.4)
d5 <- data.frame(g, P = factor(c(rep(c("p1", "p2", "p3"), each = 4), rep(c("p4", "p5"), each = 6))), x, y)
f5 <- lm(y ~ g + P + x, data = d5)
out$cov_rg <- run(ginfo(ref_grid(f5)))
out$cov_g <- run(ginfo(emmeans(f5, "g")))
f5b <- lm(y ~ g + P + g:x, data = d5)
out$trend_g <- run(ginfo(emtrends(f5b, "g", var = "x")))
out$trend_P <- run(ginfo(emtrends(f5b, "P", var = "x")))
# (6) nesting given for a crossed fit, and a list with two grouping factors
f6 <- lm(y ~ A + B + C, data = d4)
out$given_crossed <- run(ginfo(emmeans(f6, "B", nesting = "B %in% A")))
out$given_crossed_A <- run(ginfo(emmeans(f6, "A", nesting = "B %in% A")))
out$given_bad <- run(ginfo(emmeans(f6, "B", nesting = "B %in% Z")))
out$given_list2 <- run(ginfo(emmeans(f6, "C", nesting = list(C = c("A", "B")))))

cat(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "string", pretty = FALSE))
