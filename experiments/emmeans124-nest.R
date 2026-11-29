# emmeans124-nest.R: nested fixed effects in emmeans (1.24.0, experiment 2). Records the reference grid (the rows,
# .wgt., the linfct), the nesting found (str of the grid, the detection message), the means and their linear
# functions, contrasts (pairs, with and without by), the weights within nests, the nesting given as a string, a list
# and NULL, detection from the data (levels with one level of another factor) and from the terms (A:B without A),
# a three-level hierarchy, a covariate, joint_tests, glm and lmer fits with nesting.
library(jsonlite)
library(emmeans)
library(lme4)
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
  list(table = as.data.frame(s), mesg = attr(s, "mesg"), linfct = unname(g@linfct),
       grid = g@grid, nesting = g@model.info$nesting, by = g@misc$by.vars, levels = g@levels)
}

# The cows data of the vignette (messy-data): drugs nested in routes.
cows <- data.frame(
  route = factor(rep(c("injection", "oral"), c(5, 9))),
  drug = factor(rep(c("Bovineumab", "Charloisazepam", "Angustatin", "Herefordmycin", "Mollycoddle"), c(3, 2, 4, 2, 3))),
  resp = c(34, 35, 34, 44, 43, 36, 33, 36, 32, 26, 25, 25, 24, 24))
cows.lm <- lm(resp ~ route + drug, data = cows)
out$cows_coef <- unname(coef(cows.lm))
out$cows_rg <- run(ginfo(ref_grid(cows.lm)))
out$cows_route <- run(ginfo(emmeans(cows.lm, "route")))
out$cows_route_prop <- run(ginfo(emmeans(cows.lm, "route", weights = "proportional")))
out$cows_route_cells <- run(ginfo(emmeans(cows.lm, "route", weights = "cells")))
out$cows_route_outer <- run(ginfo(emmeans(cows.lm, "route", weights = "outer")))
out$cows_route_flat <- run(ginfo(emmeans(cows.lm, "route", weights = "flat")))
out$cows_drug <- run(ginfo(emmeans(cows.lm, "drug")))
out$cows_drug_by <- run(ginfo(emmeans(cows.lm, "drug", by = "route")))
out$cows_overall <- run(ginfo(emmeans(cows.lm, ~ 1)))
out$cows_pairs_route <- run(ginfo(pairs(emmeans(cows.lm, "route"), reverse = TRUE)))
out$cows_pairs_drug_by <- run(ginfo(pairs(emmeans(cows.lm, "drug", by = "route"), reverse = TRUE)))
out$cows_pairs_drug <- run(ginfo(pairs(emmeans(cows.lm, "drug"))))
out$cows_pairs_drug_byNULL <- run(ginfo(pairs(emmeans(cows.lm, "drug"), by = NULL)))
out$cows_trt_drug <- run(ginfo(contrast(emmeans(cows.lm, "drug"), "trt.vs.ctrl")))
out$cows_eff_drug <- run(ginfo(contrast(emmeans(cows.lm, "drug"), "eff")))
out$cows_joint <- run(ginfo(joint_tests(cows.lm)))
out$cows_nest_null <- run(ginfo(emmeans(cows.lm, "route", nesting = NULL)))
out$cows_nest_str <- run(ginfo(emmeans(cows.lm, "route", nesting = "drug %in% route")))
out$cows_nest_list <- run(ginfo(emmeans(cows.lm, "route", nesting = list(drug = "route"))))
out$cows_drug_pairs_contrast <- run(ginfo(contrast(pairs(emmeans(cows.lm, "drug", by = "route")), "identity")))

# Crossed data where the terms say nesting: y ~ A + A:B (B nested in A by the terms only).
A <- factor(rep(c("a1", "a2", "a3"), each = 6))
B <- factor(rep(c("b1", "b2"), times = 9))
y <- c(5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9)
dt <- data.frame(A = A, B = B, y = y)
tfit <- lm(y ~ A + A:B, data = dt)
out$terms_rg <- run(ginfo(ref_grid(tfit)))
out$terms_B <- run(ginfo(emmeans(tfit, "B")))
out$terms_A <- run(ginfo(emmeans(tfit, "A")))
out$terms_pairsB <- run(ginfo(pairs(emmeans(tfit, "B"))))
out$terms_null <- run(ginfo(emmeans(tfit, "B", nesting = NULL)))
tfit2 <- lm(y ~ A / B, data = dt)
out$slash_rg <- run(ginfo(ref_grid(tfit2)))
tfit3 <- lm(y ~ A * B, data = dt)
out$crossed_rg <- run(ginfo(ref_grid(tfit3)))

# Three levels: city in state in country, with a covariate and a crossed factor.
country <- factor(rep(c("C1", "C2"), c(12, 12)))
state <- factor(rep(c("S1", "S2", "S3", "S4"), each = 6))
city <- factor(rep(c("t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8"), each = 3))
trt <- factor(rep(c("x", "y", "x", "y", "x", "y"), 4))
x <- c(1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3, 0.5, 1.7, 2.1, 1.3, 0.6, 2.4)
yy <- c(5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9, 7.7, 8.1, 9.9, 8.4, 7.2, 10.1)
d3 <- data.frame(country, state, city, trt, x, yy)
f3 <- lm(yy ~ country + state + city + trt + x, data = d3)
out$h3_coef <- unname(coef(f3))
out$h3_rg <- run(ginfo(ref_grid(f3)))
out$h3_country <- run(ginfo(emmeans(f3, "country")))
out$h3_state <- run(ginfo(emmeans(f3, "state")))
out$h3_city <- run(ginfo(emmeans(f3, "city")))
out$h3_trt <- run(ginfo(emmeans(f3, "trt")))
out$h3_trt_country <- run(ginfo(emmeans(f3, ~ trt | country)))
out$h3_state_prop <- run(ginfo(emmeans(f3, "state", weights = "proportional")))
out$h3_pairs_state <- run(ginfo(pairs(emmeans(f3, "state"))))
out$h3_pairs_city <- run(ginfo(pairs(emmeans(f3, "city"))))
out$h3_joint <- run(ginfo(joint_tests(f3)))
out$h3_nest_given <- run(ginfo(emmeans(f3, "state", nesting = "state %in% country, city %in% (state*country)")))
out$h3_nest_partial <- run(ginfo(emmeans(f3, "city", nesting = "city %in% state")))

# glm and lmer with nesting
set.seed(3)
cnt <- c(2, 5, 3, 8, 6, 4, 9, 12, 7, 10, 3, 4, 6, 15)
cows$cnt <- cnt
gf <- glm(cnt ~ route + drug, family = poisson, data = cows)
out$glm_route <- run(ginfo(emmeans(gf, "route", type = "response")))
out$glm_drug_pairs <- run(ginfo(pairs(emmeans(gf, "drug"), type = "response")))
cows$S <- factor(rep(c("s1", "s2", "s3"), length.out = 14))
mf <- lmer(resp ~ route + drug + (1 | S), data = cows)
out$lmer_route <- run(ginfo(emmeans(mf, "route")))
out$lmer_drug_pairs <- run(ginfo(pairs(emmeans(mf, "drug"))))

cat(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "string", pretty = FALSE))
