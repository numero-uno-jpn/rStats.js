# 1.34.0 X3b (experiments/check134-X3b-log.md): estimated marginal means on degenerate data: a level with one
# observation, an empty cell of an interaction (non-estimable means), a saturated fit (no residual df), an exact fit,
# a constant covariate, a factor of one level, pairs and poly contrasts of two levels, emtrends with a trend constant
# within groups, joint_tests without residual df, separated glm data, lmer with a singular fit and with groups of one
# (Kenward-Roger df; pbkrtest's vcovAdj). Each call records R's value, its warnings, or its error (time limit 60 s;
# printed output to stderr). One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(emmeans); library(lme4); library(pbkrtest) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
# the numeric columns of a summary
tab <- function(s) { d <- as.data.frame(s); d <- d[vapply(d, is.numeric, TRUE)]; lapply(as.list(d), unname) }
out <- list(version = R.version.string)
G <- c("a", "a", "a", "b", "b", "b", "c", "c")
H <- c("u", "v", "u", "v", "u", "v", "u", "u")
x <- c(1.2, 2.5, 3.1, 4.8, 5.0, 6.3, 1.0, 2.2)
y <- c(3.1, 4.0, 5.2, 6.1, 6.8, 8.2, 2.9, 3.6)
d <- data.frame(G = G, H = H, x = x, y = y)
message("emmeans lm")
out$lm <- list(
  one_obs = run(tab(emmeans(lm(y ~ G, data = data.frame(G = c("a", "a", "a", "b", "b", "b", "b", "c"), y = y)), "G"))),
  one_obs_pairs = run(tab(pairs(emmeans(lm(y ~ G, data = data.frame(G = c("a", "a", "a", "b", "b", "b", "b", "c"), y = y)), "G")))),
  empty_cell = run(tab(emmeans(lm(y ~ G * H, data = d), ~ G * H))),
  empty_cell_g = run(tab(emmeans(lm(y ~ G * H, data = d), "G"))),
  empty_cell_pairs = run(tab(pairs(emmeans(lm(y ~ G * H, data = d), ~ H | G)))),
  saturated = run(tab(emmeans(lm(y ~ G, data = data.frame(G = c("a", "b", "c"), y = c(1, 2, 4))), "G"))),
  saturated_pairs = run(tab(pairs(emmeans(lm(y ~ G, data = data.frame(G = c("a", "b", "c"), y = c(1, 2, 4))), "G")))),
  exact = run(tab(emmeans(lm(y ~ G, data = data.frame(G = G, y = c(1, 1, 1, 2, 2, 2, 4, 4))), "G"))),
  exact_pairs = run(tab(pairs(emmeans(lm(y ~ G, data = data.frame(G = G, y = c(1, 1, 1, 2, 2, 2, 4, 4))), "G")))),
  const_cov = run(tab(emmeans(lm(y ~ G + z, data = data.frame(G = G, y = y, z = rep(2, 8))), "G"))),
  one_level = run(tab(emmeans(lm(y ~ G + x, data = data.frame(G = rep("a", 8), y = y, x = x)), "G"))),
  one_level_pairs = run(tab(pairs(emmeans(lm(y ~ G + x, data = data.frame(G = rep("a", 8), y = y, x = x)), "G")))),
  poly2 = run(tab(contrast(emmeans(lm(y ~ H, data = d), "H"), "poly"))),
  eff_two = run(tab(contrast(emmeans(lm(y ~ H, data = d), "H"), "eff"))))
message("emtrends")
out$emtrends <- list(
  ordinary = run(tab(emtrends(lm(y ~ G * x, data = d), "G", var = "x"))),
  const_within = run(tab(emtrends(lm(y ~ G * x, data = data.frame(G = G, y = y, x = c(1, 2, 3, 1, 2, 3, 5, 5))), "G", var = "x"))),
  exact = run(tab(emtrends(lm(y ~ G * x, data = data.frame(G = G, x = x, y = 1 + 2 * x)), "G", var = "x"))))
message("joint_tests")
out$joint <- list(
  ordinary = run(tab(joint_tests(lm(y ~ G + H, data = d)))),
  saturated = run(tab(joint_tests(lm(y ~ G, data = data.frame(G = c("a", "b", "c"), y = c(1, 2, 4)))))),
  empty_cell = run(tab(joint_tests(lm(y ~ G * H, data = d)))),
  exact = run(tab(joint_tests(lm(y ~ G, data = data.frame(G = G, y = c(1, 1, 1, 2, 2, 2, 4, 4)))))))
message("glm")
out$glm <- list(
  sep = run(tab(emmeans(glm(k ~ G, family = binomial, data = data.frame(G = G, k = c(0, 0, 0, 1, 1, 1, 0, 1))), "G"))),
  sep_response = run(tab(emmeans(glm(k ~ G, family = binomial, data = data.frame(G = G, k = c(0, 0, 0, 1, 1, 1, 0, 1))), "G", type = "response"))),
  zero_counts = run(tab(emmeans(glm(k ~ G, family = poisson, data = data.frame(G = G, k = c(0, 0, 0, 2, 3, 1, 4, 2))), "G"))))
# lmer: Kenward-Roger df (emmeans' default for lmer) and pbkrtest's vcovAdj
g4 <- c("p", "p", "q", "q", "r", "r", "s", "s")
ys <- c(3.1, 4.0, 5.2, 6.1, 6.8, 8.2, 2.9, 3.6)
kr <- function(f) list(vcovAdj = as.vector(as.matrix(vcovAdj(f))))
message("lmer")
out$lmer <- list(
  singular = run(tab(emmeans(lmer(y ~ H + (1 | g), data = data.frame(y = c(1, 2, 3, 4, 5, 6, 7, 8), H = H, g = g4)), "H"))),
  singular_vcov = run(kr(lmer(y ~ H + (1 | g), data = data.frame(y = c(1, 2, 3, 4, 5, 6, 7, 8), H = H, g = g4)))),
  ordinary = run(tab(emmeans(lmer(y ~ H + (1 | g), data = data.frame(y = ys, H = H, g = g4)), "H"))),
  ordinary_vcov = run(kr(lmer(y ~ H + (1 | g), data = data.frame(y = ys, H = H, g = g4)))),
  between = run(tab(emmeans(lmer(y ~ B + (1 | g), data = data.frame(y = ys, B = c("m", "m", "m", "m", "n", "n", "n", "n"), g = g4)), "B"))),
  between_pairs = run(tab(pairs(emmeans(lmer(y ~ B + (1 | g), data = data.frame(y = ys, B = c("m", "m", "m", "m", "n", "n", "n", "n"), g = g4)), "B")))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null"), "\n")
