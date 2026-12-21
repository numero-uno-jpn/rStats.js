# check134-C2-causal.R: which warnings R gives in the causal functions whose rStats.js results have no `warnings`
# (1.34.0, group C2: warnings in every result): Matching's Match (the cases rStats.js follows: ties = FALSE, replace =
# FALSE), cobalt's bal.tab on a Match and a weightit object, WeightIt's summary of a weightit object, interactions'
# sim_slopes and johnson_neyman (lm and glm, HC3, an interval that cannot be found), on ordinary and designed data
# (more treated than controls, a caliper that drops everyone, constant and zero-variance covariates, extreme weights).
# Output: JSON on stdout (each call's warnings, or its error). Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages({ library(Matching); library(cobalt); library(WeightIt); library(interactions); library(sandwich) })
pdf(NULL)
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ expr; list(ok = TRUE) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") },
                                    message = function(c) invokeRestart("muffleMessage")),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(unique(w))
  r
}
res <- list(R = R.version.string)
tr <- c(1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1)
x <- c(0.4, -0.9, 1.2, 1.0, -1.5, 0.1, 0.3, -0.2, 0.8, -0.4, 0.6, 1.9)
set.seed(1)
res$match_att <- grab(Match(Tr = tr, X = x, ties = FALSE, replace = FALSE))
res$match_ate <- grab(Match(Tr = tr, X = x, estimand = "ATE", ties = FALSE, replace = FALSE))
res$match_atc <- grab(Match(Tr = tr, X = x, estimand = "ATC", ties = FALSE, replace = FALSE))
res$match_m2 <- grab(Match(Tr = tr, X = x, M = 2, ties = FALSE, replace = FALSE))
res$match_m3 <- grab(Match(Tr = tr, X = x, M = 3, ties = FALSE, replace = FALSE))
res$match_caliper <- grab(Match(Tr = tr, X = x, caliper = 0.1, ties = FALSE, replace = FALSE))
res$match_caliper_none <- grab(Match(Tr = tr, X = x, caliper = 1e-6, ties = FALSE, replace = FALSE))
tr2 <- c(1, 1, 1, 0, 1, 1, 0, 1)
x2 <- c(0.1, 0.5, 0.9, 0.4, 1.2, 0.3, 0.8, 1.5)
res$match_more_treated <- grab(Match(Tr = tr2, X = x2, ties = FALSE, replace = FALSE))
res$match_more_treated_ate <- grab(Match(Tr = tr2, X = x2, estimand = "ATE", ties = FALSE, replace = FALSE))
res$match_ties <- grab(Match(Tr = c(1, 0, 0, 1, 0, 0), X = c(1, 0, 2, 5, 4, 6), ties = FALSE, replace = FALSE))
res$match_m0 <- grab(Match(Tr = tr, X = x, M = 0.5, ties = FALSE, replace = FALSE))
# bal.tab on a Match object: ordinary, a constant covariate, a covariate constant within the controls, a binary one,
# a factor
age <- c(52, 40, 61, 58, 33, 47, 50, 45, 66, 38, 49, 70)
const <- rep(5, 12)
ctl0 <- ifelse(tr == 1, c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12), 3)
bin <- c(1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1)
fac <- c("a", "b", "c", "a", "b", "c", "a", "b", "c", "a", "b", "c")
m <- Match(Tr = tr, X = x, ties = FALSE, replace = FALSE)
d <- data.frame(tr = tr, age = age, const = const, ctl0 = ctl0, bin = bin, fac = fac)
res$baltab_match <- grab(bal.tab(m, formula = tr ~ age + bin + fac, data = d, un = TRUE, disp.v.ratio = TRUE))
res$baltab_match_const <- grab(bal.tab(m, formula = tr ~ age + const, data = d, un = TRUE, disp.v.ratio = TRUE))
res$baltab_match_ctl0 <- grab(bal.tab(m, formula = tr ~ ctl0, data = d, un = TRUE, disp.v.ratio = TRUE))
res$baltab_match_std <- grab(bal.tab(m, formula = tr ~ age + bin, data = d, un = TRUE, disp.v.ratio = TRUE, binary = "std"))
mc <- Match(Tr = tr, X = x, caliper = 0.1, ties = FALSE, replace = FALSE)
res$baltab_match_caliper <- grab(bal.tab(mc, formula = tr ~ age, data = d, un = TRUE, disp.v.ratio = TRUE))
# weightit: ordinary (ATE, ATT, ATO), extreme weights, separation; bal.tab and summary of each
dw <- data.frame(tr = tr, age = age, x = x, bin = bin, const = const)
for (est in c("ATE", "ATT", "ATC", "ATO")) {
  res[[paste0("weightit_", est)]] <- grab({
    w <- weightit(tr ~ age + x, data = dw, method = "glm", estimand = est)
    bal.tab(w, stats = c("mean.diffs", "variance.ratios"), un = TRUE)
    summary(w)
  })
}
res$weightit_baltab_const <- grab({
  w <- weightit(tr ~ age + x, data = dw, method = "glm", estimand = "ATE")
  bal.tab(w, stats = c("mean.diffs", "variance.ratios"), un = TRUE, addl = ~ const + bin)
})
xs <- c(0.1, 0.2, 2.9, 0.3, 0.25, 3.5, 0.15, 0.35, 2.7, 0.05, 0.4, 0.33)
res$weightit_extreme <- grab({
  w <- weightit(tr ~ xs, data = data.frame(tr = tr, xs = xs), method = "glm", estimand = "ATE")
  summary(w)
})
res$weightit_extreme_baltab <- grab({
  w <- weightit(tr ~ xs, data = data.frame(tr = tr, xs = xs), method = "glm", estimand = "ATE")
  bal.tab(w, stats = c("mean.diffs", "variance.ratios"), un = TRUE)
})
res$summary_extreme_only <- grab({
  w <- suppressWarnings(weightit(tr ~ xs, data = data.frame(tr = tr, xs = xs), method = "glm", estimand = "ATE"))
  summary(w)
})
# sim_slopes and johnson_neyman: lm, glm (binomial), HC3, an interval that cannot be found, a moderator with two values
dm <- data.frame(X = c(0, 0, 0, 0, 0, 1, 1, 1, 1, 1), M = c(1.1, 0.4, 0.9, 1.6, 0.2, 1.9, 1.3, 2.6, 1.0, 1.8),
                 Y = c(2.0, 1.1, 1.5, 2.4, 0.8, 3.1, 2.2, 3.9, 1.9, 2.8), W = c(3.1, 2.2, 4.0, 2.8, 3.5, 2.9, 3.8, 2.4, 3.3, 4.2),
                 B = c(0, 1, 0, 1, 1, 1, 0, 1, 1, 0), Wb = c(0, 1, 0, 1, 0, 1, 0, 1, 0, 1))
fit <- lm(Y ~ X * W, data = dm)
res$simslopes_lm <- grab(sim_slopes(fit, pred = "X", modx = "W", modx.values = "mean-plus-minus", johnson_neyman = TRUE, confint = TRUE))
res$simslopes_lm_hc3 <- grab(sim_slopes(fit, pred = "X", modx = "W", robust = "HC3", johnson_neyman = TRUE, confint = TRUE))
res$jn_lm <- grab(johnson_neyman(fit, pred = "X", modx = "W", plot = FALSE))
res$jn_lm_hc3 <- grab(johnson_neyman(fit, pred = "X", modx = "W", plot = FALSE, vmat = vcovHC(fit, type = "HC3")))
fitM <- lm(Y ~ M * W, data = dm)
res$jn_failed <- grab(johnson_neyman(fitM, pred = "M", modx = "W", plot = FALSE))
res$simslopes_failed <- grab(sim_slopes(fitM, pred = "M", modx = "W", johnson_neyman = TRUE, confint = TRUE))
fitB <- glm(B ~ M * W, data = dm, family = binomial)
res$simslopes_glm <- grab(sim_slopes(fitB, pred = "M", modx = "W", johnson_neyman = TRUE, confint = TRUE))
res$jn_glm <- grab(johnson_neyman(fitB, pred = "M", modx = "W", plot = FALSE))
fitWb <- lm(Y ~ X * Wb, data = dm)
res$simslopes_binary_modx <- grab(sim_slopes(fitWb, pred = "X", modx = "Wb", modx.values = c(0, 1), johnson_neyman = TRUE, confint = TRUE))
res$jn_binary_modx <- grab(johnson_neyman(fitWb, pred = "X", modx = "Wb", plot = FALSE))
res$simslopes_values <- grab(sim_slopes(fit, pred = "X", modx = "W", modx.values = c(0, 10), johnson_neyman = FALSE, confint = TRUE))
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null"))
