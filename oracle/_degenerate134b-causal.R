# 1.34.0 X3b (experiments/check134-X3b-log.md): causal inference on degenerate data: Match with a constant covariate,
# one treated unit, more treated than controls, M above the controls; bal.tab with a constant covariate, one constant
# in a group, a binary covariate all 1; weightit with a constant covariate, separation, one treated unit; trim of equal
# weights; tableone's SMD of a constant, a constant per group, a level absent in a group; sim_slopes with an exact fit
# and a constant moderator; the Sobel quantities of an exact outcome; mediate with a constant mediator and an exact
# outcome. Each call records R's value, its warnings, or its error (time limit 60 s; printed output to stderr).
# One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(Matching); library(cobalt); library(WeightIt); library(tableone)
  library(interactions); library(mediation) })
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
out <- list(version = R.version.string)
# Match (ties = FALSE, replace = FALSE, after set.seed(1234)) and bal.tab of the matches
mres <- function(m) list(indexTreated = m$index.treated, indexControl = m$index.control, weights = m$weights)
mt <- function(tr, X, ...) { set.seed(1234); Match(Tr = tr, X = X, ties = FALSE, replace = FALSE, ...) }
tr8 <- c(1, 0, 1, 0, 0, 1, 0, 0)
message("match")
out$match <- list(
  const_x = run(mres(mt(tr8, rep(2, 8)))),
  one_treated = run(mres(mt(c(1, 0, 0, 0, 0), c(3, 1, 2, 5, 4)))),
  more_treated = run(mres(mt(c(1, 1, 1, 0), c(1, 2, 3, 4)))),
  m_above = run(mres(mt(c(1, 0, 0), c(1, 2, 3), M = 3))),
  ate_const = run(mres(mt(tr8, rep(2, 8), estimand = "ATE"))),
  two = run(mres(mt(c(1, 0), c(1, 5)))),
  # M above the number of controls with two treated units, and M equal to it
  m_above2 = run(mres(mt(c(1, 0, 0, 1, 0), c(1, 2, 3, 4, 5), M = 4))),
  m_above3 = run(mres(mt(c(1, 1, 0, 0, 0, 0), c(1, 6, 2, 3, 4, 5), M = 5))),
  m_equal = run(mres(mt(c(1, 0, 0), c(1, 2, 3), M = 2))))
bal <- function(b) list(diffUn = b$Balance$Diff.Un, diffAdj = b$Balance$Diff.Adj, vRatioUn = b$Balance$V.Ratio.Un, vRatioAdj = b$Balance$V.Ratio.Adj)
xb <- c(1, 4, 2, 5, 3, 7, 6, 8)
m8 <- mt(tr8, xb)
bd <- function(v) data.frame(tr = tr8, v = v)
message("baltab")
out$baltab <- list(
  const = run(bal(bal.tab(m8, formula = tr ~ v, data = bd(rep(3, 8)), un = TRUE, disp.v.ratio = TRUE))),
  const_treated = run(bal(bal.tab(m8, formula = tr ~ v, data = bd(c(2, 1, 2, 4, 3, 2, 5, 6)), un = TRUE, disp.v.ratio = TRUE))),
  binary_all1 = run(bal(bal.tab(m8, formula = tr ~ v, data = bd(rep(1, 8)), un = TRUE, disp.v.ratio = TRUE, binary = "std"))),
  equal_tr = run(bal(bal.tab(m8, formula = tr ~ v, data = bd(tr8 * 2 + 1), un = TRUE, disp.v.ratio = TRUE))))
# weightit (glm, ATE) and bal.tab of its weights
wv <- function(w) list(weights = unname(w$weights), ps = unname(w$ps))
message("weightit")
out$weightit <- list(
  const_x = run(wv(weightit(tr ~ x, data = data.frame(tr = tr8, x = rep(1, 8)), method = "glm", estimand = "ATE"))),
  sep = run(wv(weightit(tr ~ x, data = data.frame(tr = c(0, 0, 0, 1, 1, 1, 0, 1), x = c(1, 2, 3, 6, 7, 8, 4, 5)), method = "glm", estimand = "ATE"))),
  one_treated = run(wv(weightit(tr ~ x, data = data.frame(tr = c(1, 0, 0, 0, 0, 0), x = c(3, 1, 2, 5, 4, 6)), method = "glm", estimand = "ATE"))),
  att_one = run(wv(weightit(tr ~ x, data = data.frame(tr = c(1, 0, 0, 0, 0, 0), x = c(3, 1, 2, 5, 4, 6)), method = "glm", estimand = "ATT"))),
  const_x_bal = run(bal(bal.tab(weightit(tr ~ x + z, data = data.frame(tr = tr8, x = xb, z = rep(1, 8)), method = "glm", estimand = "ATE"), un = TRUE, disp.v.ratio = TRUE))))
message("trim")
out$trim <- list(equal = run(trim(rep(2, 6), at = 0.8)), two = run(trim(c(1, 5), at = 0.5)), equal_lower = run(trim(rep(2, 6), at = 0.8, lower = TRUE)))
# tableone: the SMD of two groups
smd <- function(v, g, factor = FALSE) { d <- data.frame(v = v, g = g)
  t1 <- if (factor) CreateTableOne(vars = "v", strata = "g", data = d, factorVars = "v", test = FALSE) else CreateTableOne(vars = "v", strata = "g", data = d, test = FALSE)
  unname(as.vector(ExtractSmd(t1))) }
gg <- c("a", "a", "a", "a", "b", "b", "b", "b")
message("tableone")
out$smd <- list(
  const = run(smd(rep(2, 8), gg)),
  const_per_group = run(smd(c(1, 1, 1, 1, 3, 3, 3, 3), gg)),
  one_const = run(smd(c(1, 1, 1, 1, 2, 4, 3, 5), gg)),
  level_absent = run(smd(c("x", "y", "x", "y", "x", "x", "x", "x"), gg, TRUE)),
  one_level = run(smd(rep("x", 8), gg, TRUE)))
# sim_slopes: an exact fit, a moderator taking two values, a constant moderator
ssv <- function(ss) { sl <- ss$slopes
  list(values = sl[[1]], estimate = sl[["Est."]], se = sl[["S.E."]], lower = sl[[4]], upper = sl[[5]], statistic = sl[[6]], p = sl[["p"]]) }
X <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10)
W <- c(2, 5, 1, 4, 3, 6, 2, 5, 4, 3)
E <- c(0.3, -0.2, 0.1, 0.4, -0.3, 0.2, -0.1, 0.25, 0.05, -0.15)
Wb <- c(0, 1, 0, 1, 0, 1, 0, 1, 0, 1)
message("simslopes")
out$simslopes <- list(
  exact = run(ssv(sim_slopes(lm(Y ~ X * W, data = data.frame(Y = 1 + X + W + 0.5 * X * W, X = X, W = W)), pred = X, modx = W, johnson_neyman = FALSE))),
  two_values = run(ssv(sim_slopes(lm(Y ~ X * W, data = data.frame(Y = X * (1 + Wb) + E, X = X, W = Wb)), pred = X, modx = W, modx.values = c(0, 1), johnson_neyman = FALSE))),
  const_w = run(ssv(sim_slopes(lm(Y ~ X * W, data = data.frame(Y = X + E, X = X, W = rep(2, 10))), pred = X, modx = W, johnson_neyman = FALSE))))
# Sobel quantities from the two fits (as oracle/mediation.R): an outcome fitted exactly by X and M, no effect on M
sob <- function(fm, fy) { a <- coef(summary(fm))["X", 1]; sa <- coef(summary(fm))["X", 2]; b <- coef(summary(fy))["M", 1]; sb <- coef(summary(fy))["M", 2]
  se <- sqrt(b^2 * sa^2 + a^2 * sb^2); list(a = a, sa = sa, b = b, sb = sb, ab = a * b, se = se, z = a * b / se, p = 2 * pnorm(abs(a * b / se), lower.tail = FALSE)) }
Mv <- c(1.2, 2.5, 2.9, 4.4, 5.1, 5.8, 7.4, 8.1, 8.8, 10.3)
X3 <- c(1, 1, 1, 2, 2, 2, 3, 3, 3, 2)
M3 <- c(3, 1, 2, 3, 1, 2, 3, 1, 2, 2)
message("sobel")
out$sobel <- list(
  exact_y = run(sob(lm(M ~ X, data = data.frame(M = Mv, X = X)), lm(Y ~ X + M, data = data.frame(Y = 2 * X + 3 * Mv, X = X, M = Mv)))),
  no_effect = run(sob(lm(M ~ X, data = data.frame(M = M3, X = X3)), lm(Y ~ X + M, data = data.frame(Y = W, X = X3, M = M3)))))
# mediate (quasi-Bayesian, 100 simulations after set.seed(1234))
keys <- c("d0", "d1", "z0", "z1", "tau", "n0", "n1")
medv <- function(r) { o <- list(); for (k in keys) { pk <- if (k == "tau") "tau.coef" else k
  o[[paste0(k, "_est")]] <- r[[pk]]; o[[paste0(k, "_ci")]] <- unname(r[[paste0(k, ".ci")]]); o[[paste0(k, "_p")]] <- r[[paste0(k, ".p")]] }; o }
message("mediate")
out$mediate <- list(
  const_m = run({ d <- data.frame(M = rep(2, 10), Xb = Wb, Y = W); set.seed(1234)
    medv(mediate(lm(M ~ Xb, data = d), lm(Y ~ Xb + M, data = d), treat = "Xb", mediator = "M", sims = 100)) }),
  exact_m = run({ d <- data.frame(M = 1 + 2 * Wb, Xb = Wb, Y = W); set.seed(1234)
    medv(mediate(lm(M ~ Xb, data = d), lm(Y ~ Xb + M, data = d), treat = "Xb", mediator = "M", sims = 100)) }),
  exact_y = run({ d <- data.frame(M = Mv, Xb = Wb, Y = 1 + Wb + 2 * Mv); set.seed(1234)
    medv(mediate(lm(M ~ Xb, data = d), lm(Y ~ Xb + M, data = d), treat = "Xb", mediator = "M", sims = 100)) }))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null"), "\n")
