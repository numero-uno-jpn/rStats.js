# 1.35.0 fuzz135-emmixed: emmeans (lm and glm fits) and the mixed models (lme4, lmerTest, emmeans with pbkrtest's
# Kenward-Roger df) on random data with random formulas and options. The data come from R's own generator (set.seed
# below), rounded so that they print exactly; each case records the formula, the data (only the columns the case
# uses), the options (R's names; an option left out takes R's default) and R's result ({ value, warnings } or
# { error, warnings }), numbers as "%.17g" strings, "NA", "NaN", "Inf"; the data as "%.15g" (every value is rounded to
# at most 15 significant digits, so the strings give the same doubles). test/fuzz135-emmixed.test.ts makes the same
# call in rStats.js. Public calls only (experiments/check135-emmixed-log.md).
#
# The optimiser of lmer and glmer: lme4's default stops 1e-9 to 1e-5 (relative) from the optimum in theta (the
# differences database, D0542, D0555), so every lmer case would differ from rStats.js's exact optimum beyond 1e-6. The
# fits here use lme4's default optimiser (nloptwrap, BOBYQA) with tighter stopping rules (TIGHT and GTIGHT below, the
# options of ?lmerControl and ?nloptwrap), so that R's fit is close to its optimum and the comparison sees the rest.
suppressPackageStartupMessages({
  library(jsonlite)
  library(lme4)
  library(lmerTest)
  library(emmeans)
  library(pbkrtest)
})
set.seed(135006)
emm_options(msg.interaction = FALSE)

num <- function(v) {
  v <- as.vector(v)
  if (is.logical(v)) return(I(v))
  I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v)))))
}
dnum <- function(v) I(ifelse(is.na(v), "NA", sprintf("%.15g", v)))
# a call's value with its warnings (and, with msgs, the messages it gave as the value's field "messages")
run <- function(expr, msgs = FALSE) {
  w <- character(0)
  m <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "fzerr")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") },
    message = function(cnd) { m <<- c(m, sub("\n$", "", conditionMessage(cnd))); invokeRestart("muffleMessage") })
  if (inherits(v, "fzerr")) return(list(error = v[[1]], warnings = I(unique(w))))
  if (msgs) v$messages <- I(unique(m))
  list(value = v, warnings = I(unique(w)))
}
pick <- function(v) v[[sample(length(v), 1)]]
# options: each one left out (R's default) with probability 0.4, else one of its values
opt <- function(...) {
  sp <- list(...)
  o <- list()
  for (k in names(sp)) if (runif(1) < 0.6) o[[k]] <- pick(sp[[k]])
  o
}
standard <- function(x) {
  s <- sd(x)
  if (is.na(s) || s == 0) 0 * x else (x - mean(x)) / s
}
# a table (data frame) by columns: numbers as num(), the rest as strings; its column names
tabof <- function(d) {
  d <- as.data.frame(d)
  r <- list(cols = I(names(d)))
  # (labels without the padding R adds for printing: the "note" column of joint_tests is "   e")
  for (nm in names(d)) r[[nm]] <- if (is.numeric(d[[nm]])) num(d[[nm]]) else I(trimws(as.character(d[[nm]])))
  r
}
# an emmeans summary: its columns and its annotations
sumtab <- function(s) {
  r <- tabof(s)
  m <- attr(s, "mesg")
  r$mesg <- I(if (is.null(m)) character(0) else as.character(m))
  r
}
FACTORS <- c("A", "B", "C", "S", "I", "N")
cols <- function(D, vars) {
  out <- list()
  for (v in vars) out[[v]] <- if (v %in% FACTORS) I(as.character(D[[v]])) else dnum(D[[v]])
  out
}
VARS <- c("y", "yp", "yb", "sc", "fc", "cnt", "yg", "A", "B", "C", "x", "S", "I", "N", "w")
usedVars <- function(fms) VARS[vapply(VARS, function(v) any(grepl(paste0("\\b", v, "\\b"), fms, perl = TRUE)), TRUE)]

cases <- list()
add <- function(fn, input, opts, value) cases[[length(cases) + 1]] <<- list(fn = fn, input = input, opts = opts, r = value)

# covariates of several kinds and scales, each value rounded to at most 15 significant digits
KINDS <- c("normal", "normal", "ties", "big", "small", "offset")
genx <- function(n, kind) switch(kind,
  normal = round(rnorm(n, 5, 2), 3),
  ties = sample(0:4, n, TRUE),
  big = round(rnorm(n, 0, 1) * 1e4, 1),
  small = round(rnorm(n, 0, 1) * 1e-4, 7),
  offset = round(1000 + rnorm(n, 0, 1), 3))

# ==== emmeans on lm and glm ====
# factors A (2 to 4 levels), B (2 or 3), C (2), a covariate x of one of the kinds; a cell of A x B left empty in 15%;
# responses y (normal), yp (positive, for log(yp)), yb (0/1), sc and fc (successes and failures), cnt (counts),
# yg (positive, Gamma); weights w in a quarter of the lm cases
lmdata <- function() {
  n <- pick(c(8, 10, 12, 16, 24, 40, 60))
  kA <- pick(2:4); kB <- pick(2:3)
  A <- sample(paste0("a", 1:kA), n, TRUE); B <- sample(paste0("b", 1:kB), n, TRUE); C <- sample(c("c1", "c2"), n, TRUE)
  kind <- pick(KINDS); x <- genx(n, kind)
  eta <- c(0, 0.8, -0.5, 0.4)[match(A, paste0("a", 1:4))] + c(0, 0.5, -0.3)[match(B, paste0("b", 1:3))] +
    0.3 * (C == "c2") + 0.5 * standard(x) + 0.4 * standard(x) * (A == "a2")
  D <- data.frame(A = A, B = B, C = C, x = x, stringsAsFactors = FALSE)
  D$y <- round(10 + eta + rnorm(n, 0, pick(c(0.3, 1, 3))), 3)
  D$yp <- round(exp(0.3 * eta + rnorm(n, 0, 0.3)), 3) + 0.001
  p <- plogis(-0.2 + eta)
  D$yb <- rbinom(n, 1, p)
  m <- sample(1:10, n, TRUE); D$sc <- rbinom(n, m, p); D$fc <- m - D$sc
  D$cnt <- rpois(n, exp(pick(c(0, 1.5)) + 0.5 * eta))
  D$yg <- round(rgamma(n, shape = 3, rate = 3 / exp(1 + 0.3 * eta)), 3) + 0.001
  if (runif(1) < 0.25) D$w <- if (runif(1) < 0.5) sample(1:3, n, TRUE) else round(runif(n, 0.2, 3), 3)
  if (runif(1) < 0.15) {
    drop <- D$A == "a1" & D$B == "b2"
    if (sum(!drop) >= 6) D <- D[!drop, ]
  }
  D
}
LMFORMS <- c("y ~ A", "y ~ A + B", "y ~ A * B", "y ~ A + x", "y ~ A * x", "y ~ A * B + x", "y ~ A + B + C",
  "y ~ A * B * C", "log(yp) ~ A + B", "y ~ A + poly(x, 2)", "y ~ A + B + A:x", "sqrt(yp) ~ A * B")
GLMFAMS <- list(
  list(resp = "yb", family = "binomial", links = c("logit", "probit", "cloglog")),
  list(resp = "cbind(sc, fc)", family = "binomial", links = c("logit", "probit", "cloglog")),
  list(resp = "cnt", family = "poisson", links = c("log", "sqrt")),
  list(resp = "yg", family = "Gamma", links = c("log", "inverse", "identity")))
GLMRHS <- c("A", "A + B", "A * B", "A + x", "A * x", "A + B + C")
mkfam <- function(family, link) switch(family,
  binomial = if (is.null(link)) binomial() else binomial(link = link),
  poisson = if (is.null(link)) poisson() else poisson(link = link),
  Gamma = if (is.null(link)) Gamma() else Gamma(link = link))
# the fit in the global environment (emmeans re-evaluates the data of the fit's call)
fitlm <- function(fm, D) {
  GD <<- D
  GFM <<- as.formula(fm, env = globalenv())
  if (is.null(D$w)) lm(GFM, data = GD) else lm(GFM, data = GD, weights = w)
}
fitglm <- function(fm, D, family, link) {
  GD <<- D
  GFM <<- as.formula(fm, env = globalenv())
  GFAM <<- mkfam(family, link)
  glm(GFM, family = GFAM, data = GD)
}
factorsOf <- function(fm) intersect(c("A", "B", "C"), usedVars(fm))
# specs and by for a formula's factors
specsFor <- function(fm) {
  f <- factorsOf(fm)
  sp <- c("A", "~ A")
  if ("B" %in% f) sp <- c(sp, "~ A | B", "~ A * B", "B", "~ B | A")
  if ("C" %in% f) sp <- c(sp, "~ A | C")
  sp <- c(sp, "~ 1")
  s <- pick(sp)
  by <- NULL
  if (s %in% c("A", "~ A") && "B" %in% f && runif(1) < 0.3) by <- "B"
  list(specs = s, by = by)
}
specarg <- function(s) if (substr(s, 1, 1) == "~") as.formula(s, env = globalenv()) else s
# at: covariate values (x) or a factor's levels
atFor <- function(fm, D) {
  if ("x" %in% usedVars(fm) && runif(1) < 0.3) return(list(x = round(sort(sample(D$x, pick(1:2))), 7)))
  if ("B" %in% factorsOf(fm) && runif(1) < 0.1) return(list(B = sort(unique(D$B))[1]))
  NULL
}
WEIGHTS <- c("equal", "proportional", "outer", "cells", "flat")
INFER <- list(c(TRUE, TRUE), c(FALSE, TRUE), c(TRUE, FALSE), c(FALSE, FALSE))
MEANADJ <- c("none", "bonferroni", "sidak", "tukey", "holm", "scheffe", "mvt", "BH")
CONMETHODS <- c("pairwise", "pairwise", "revpairwise", "trt.vs.ctrl", "trt.vs.ctrlk", "consec", "poly", "eff", "del.eff", "mean_chg", "dunnett")
CONADJ <- c("tukey", "sidak", "bonferroni", "holm", "scheffe", "mvt", "none", "hochberg", "BH", "dunnettx", "fdr")
emmcall <- function(fit, sp, eo) do.call(function(...) emmeans(fit, specarg(sp$specs), ...), c(if (is.null(sp$by)) list() else list(by = sp$by), eo))

lmcase <- function() {
  D <- lmdata(); fm <- pick(LMFORMS)
  vars <- usedVars(fm)
  if (!is.null(D$w)) vars <- c(vars, "w")
  list(D = D, fm = fm, input = list(formula = fm, data = cols(D, vars)))
}
for (i in 1:100) {
  cc <- lmcase(); sp <- specsFor(cc$fm)
  eo <- opt(weights = WEIGHTS)
  at <- atFor(cc$fm, cc$D); if (!is.null(at)) eo$at <- at
  so <- opt(infer = INFER, level = c(0.9, 0.95, 0.99), adjust = MEANADJ, type = c("link", "response"))
  o <- c(list(specs = sp$specs), if (is.null(sp$by)) list() else list(by = sp$by), eo, list(summary = so))
  add("emmeans.lm", cc$input, o, run({
    f <- fitlm(cc$fm, cc$D)
    sumtab(do.call(function(...) summary(emmcall(f, sp, eo), ...), so))
  }))
}
for (i in 1:100) {
  cc <- lmcase(); sp <- specsFor(cc$fm)
  eo <- opt(weights = WEIGHTS)
  meth <- pick(CONMETHODS)
  co <- opt(adjust = CONADJ)
  if (meth %in% c("trt.vs.ctrl", "dunnett") && runif(1) < 0.5) co$ref <- pick(1:2)
  # (reverse is an argument of pairs(), not of contrast(): pairs(e, reverse = TRUE) is revpairwise; ?contrast)
  if (meth == "pairwise" && runif(1) < 0.4) co$reverse <- TRUE
  so <- opt(infer = INFER, level = c(0.9, 0.95, 0.99), type = c("link", "response"))
  o <- c(list(specs = sp$specs), if (is.null(sp$by)) list() else list(by = sp$by), eo, list(method = meth), co, list(summary = so))
  add("contrast.lm", cc$input, o, run({
    f <- fitlm(cc$fm, cc$D)
    e <- emmcall(f, sp, eo)
    k <- if (isTRUE(co$reverse)) do.call(function(...) pairs(e, ...), co) else do.call(function(...) contrast(e, meth, ...), co)
    sumtab(do.call(function(...) summary(k, ...), so))
  }))
}

glmcase <- function() {
  D <- lmdata(); D$w <- NULL
  fa <- pick(GLMFAMS); link <- if (runif(1) < 0.6) pick(fa$links) else NULL
  fm <- paste(fa$resp, "~", pick(GLMRHS))
  vars <- usedVars(fm)
  list(D = D, fm = fm, family = fa$family, link = link,
    input = list(formula = fm, family = fa$family, link = link, data = cols(D, vars)))
}
for (i in 1:60) {
  cc <- glmcase(); sp <- specsFor(cc$fm)
  eo <- opt(weights = WEIGHTS, regrid = c("response", "log", "none"))
  if (identical(eo$regrid, "none")) eo$regrid <- NULL
  so <- opt(infer = INFER, level = c(0.9, 0.95), adjust = c("none", "bonferroni", "sidak", "holm"), type = c("link", "response"))
  o <- c(list(specs = sp$specs), if (is.null(sp$by)) list() else list(by = sp$by), eo, list(summary = so))
  add("emmeans.glm", cc$input, o, run({
    f <- fitglm(cc$fm, cc$D, cc$family, cc$link)
    sumtab(do.call(function(...) summary(emmcall(f, sp, eo), ...), so))
  }))
}
for (i in 1:60) {
  cc <- glmcase(); sp <- specsFor(cc$fm)
  eo <- opt(weights = WEIGHTS, regrid = c("response", "log", "none"))
  if (identical(eo$regrid, "none")) eo$regrid <- NULL
  meth <- pick(c("pairwise", "revpairwise", "trt.vs.ctrl", "consec", "eff", "poly"))
  co <- opt(adjust = c("tukey", "sidak", "bonferroni", "holm", "none", "scheffe"))
  so <- opt(infer = INFER, level = c(0.9, 0.95), type = c("link", "response"))
  o <- c(list(specs = sp$specs), if (is.null(sp$by)) list() else list(by = sp$by), eo, list(method = meth), co, list(summary = so))
  add("contrast.glm", cc$input, o, run({
    f <- fitglm(cc$fm, cc$D, cc$family, cc$link)
    e <- emmcall(f, sp, eo)
    k <- do.call(function(...) contrast(e, meth, ...), co)
    sumtab(do.call(function(...) summary(k, ...), so))
  }))
}
for (i in 1:50) {
  isglm <- runif(1) < 0.35
  cc <- if (isglm) glmcase() else lmcase()
  jo <- list()
  if ("B" %in% factorsOf(cc$fm) && runif(1) < 0.3) jo$by <- "B"
  add("joint_tests", cc$input, jo, run({
    f <- if (isglm) fitglm(cc$fm, cc$D, cc$family, cc$link) else fitlm(cc$fm, cc$D)
    tabof(do.call(function(...) joint_tests(f, ...), jo))
  }))
}
# regrid() of a grid of means (the back-transformed means become the new linear scale; then pairs in 40%)
for (i in 1:40) {
  cc <- glmcase(); sp <- specsFor(cc$fm)
  eo <- opt(weights = WEIGHTS)
  ro <- opt(transform = c("response", "log", "logit", "probit", "cloglog", "sqrt"))
  if (!is.null(ro$transform) && ro$transform %in% c("logit", "probit", "cloglog") && cc$family != "binomial") ro$transform <- "log"
  ps <- runif(1) < 0.4
  so <- opt(infer = INFER, level = c(0.9, 0.95), type = c("link", "response"))
  o <- c(list(specs = sp$specs), if (is.null(sp$by)) list() else list(by = sp$by), eo, ro, list(pairs = ps, summary = so))
  add("regrid", cc$input, o, run({
    f <- fitglm(cc$fm, cc$D, cc$family, cc$link)
    g <- do.call(function(...) regrid(emmcall(f, sp, eo), ...), ro)
    if (ps) g <- pairs(g)
    sumtab(do.call(function(...) summary(g, ...), so))
  }))
}
TRFORMS <- c("y ~ A * x", "y ~ A * x + B", "y ~ A * B * x", "y ~ A * poly(x, 2)", "y ~ A + x + I(x^2)", "y ~ A * x + I(x^2)")
for (i in 1:50) {
  isglm <- runif(1) < 0.25
  D <- lmdata()
  if (isglm) { D$w <- NULL; fm <- pick(c("cnt ~ A * x", "yb ~ A + x", "cnt ~ A * x + B")) } else fm <- pick(TRFORMS)
  vars <- usedVars(fm); if (!is.null(D$w)) vars <- c(vars, "w")
  input <- list(formula = fm, family = if (isglm) (if (grepl("^yb", fm)) "binomial" else "poisson") else NULL, data = cols(D, vars))
  sp <- pick(c("A", "A", "~ A | B", "~ 1"))
  if (sp == "~ A | B" && !("B" %in% vars)) sp <- "A"
  to <- opt(max.degree = c(1, 2, 3), delta.var = c(0.01, 0.1), weights = c("equal", "proportional"))
  if (!("x" %in% vars)) to$delta.var <- NULL
  so <- opt(infer = INFER, level = c(0.9, 0.95), type = c("link", "response"))
  o <- c(list(specs = sp, var = "x"), to, list(summary = so))
  add("emtrends", input, o, run({
    f <- if (isglm) fitglm(fm, D, input$family, NULL) else fitlm(fm, D)
    tr <- do.call(function(...) emtrends(f, specarg(sp), var = "x", ...), to)
    sumtab(do.call(function(...) summary(tr, ...), so))
  }))
}

# ==== mixed models ====
TIGHT <- lmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
GTIGHT <- glmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
# k groups S (2 to 20) of 1 to 15 rows each; A (2 or 3 levels), B (2), crossed items I (3 to 8 levels), N nested in
# S (2 or 3 levels within each group); random intercepts and slopes of x with standard deviations from 0 (a singular
# fit) to 3; a cell of A x B left empty in 10%
mixdata <- function() {
  k <- pick(c(2, 3, 4, 5, 6, 8, 10, 12, 15, 20))
  m <- sample(1:15, k, TRUE)
  S <- rep(sprintf("s%02d", 1:k), m); n <- length(S)
  A <- sample(paste0("a", 1:pick(2:3)), n, TRUE); B <- sample(c("b1", "b2"), n, TRUE)
  kI <- pick(3:8); I <- sample(paste0("i", 1:kI), n, TRUE)
  N <- paste0("n", unlist(lapply(m, function(mi) sample(1:pick(2:3), mi, TRUE))))
  kind <- pick(KINDS); x <- genx(n, kind); xs <- standard(x)
  gi <- match(S, sprintf("s%02d", 1:k))
  u0 <- rnorm(k, 0, pick(c(0, 0, 0.001, 0.3, 1, 3)))[gi]
  u1 <- rnorm(k, 0, pick(c(0, 0.3, 1)))[gi]
  ui <- rnorm(kI, 0, pick(c(0, 0.5, 1)))[match(I, paste0("i", 1:kI))]
  un <- rnorm(length(unique(paste(S, N))), 0, pick(c(0, 0.5)))[match(paste(S, N), unique(paste(S, N)))]
  eta <- c(0, 0.6, -0.4)[match(A, paste0("a", 1:3))] + 0.3 * (B == "b2") + 0.5 * xs
  D <- data.frame(S = S, A = A, B = B, I = I, N = N, x = x, stringsAsFactors = FALSE)
  D$y <- round(5 + eta + u0 + u1 * xs + ui + un + rnorm(n, 0, pick(c(0.1, 1, 1, 3))), 3)
  geta <- 0.5 * eta + u0 / 2 + ui / 2
  D$yb <- rbinom(n, 1, plogis(geta))
  mm <- sample(1:8, n, TRUE); D$sc <- rbinom(n, mm, plogis(geta)); D$fc <- mm - D$sc
  D$cnt <- rpois(n, exp(pick(c(0, 1.5)) + geta))
  if (runif(1) < 0.1) {
    drop <- D$A == "a1" & D$B == "b2"
    if (sum(!drop) >= 8) D <- D[!drop, ]
  }
  D
}
# formulas with a smaller model nested in them (for the comparisons)
LMERFORMS <- list(
  c("y ~ x + (1 | S)", "y ~ 1 + (1 | S)"),
  c("y ~ A + x + (1 | S)", "y ~ x + (1 | S)"),
  c("y ~ A * B + (1 | S)", "y ~ A + B + (1 | S)"),
  c("y ~ x + (x | S)", "y ~ x + (1 | S)"),
  c("y ~ x + (x || S)", "y ~ x + (1 | S)"),
  c("y ~ A + (1 | S) + (1 | I)", "y ~ A + (1 | S)"),
  c("y ~ x + (1 | S/N)", "y ~ x + (1 | S)"),
  c("y ~ A + x + (1 | S) + (0 + x | S)", "y ~ A + x + (1 | S)"),
  c("y ~ B + (1 + B | S)", "y ~ B + (1 | S)"),
  c("y ~ A * x + (1 | S) + (1 | I)", "y ~ A + x + (1 | S) + (1 | I)"))
EMMFORMS <- LMERFORMS[c(2, 3, 6, 8, 9, 10)]
fitlmer <- function(fm, D, reml = TRUE) {
  GD <<- D
  GFM <<- as.formula(fm, env = globalenv())
  lmerTest::lmer(GFM, data = GD, REML = reml, control = TIGHT)
}
# the fit a follow-up function used: its criterion (REML criterion or ML deviance) and theta, so that a difference of
# the follow-up can be told from a difference of the fit (the optimiser, D0542)
fitinfo <- function(f, r, sfx = "") {
  r[[paste0("crit", sfx)]] <- num(if (isREML(f)) REMLcrit(f) else deviance(f))
  r[[paste0("theta", sfx)]] <- num(getME(f, "theta"))
  r
}
mixcase <- function(forms = LMERFORMS) {
  D <- mixdata(); f <- pick(forms)
  vars <- usedVars(f)
  list(D = D, f = f, input = list(formula = f[1], small = f[2], data = cols(D, vars)))
}
# lme4's fit: fixed effects, their covariance, theta, sigma, VarCorr's standard deviations and correlations (as
# as.data.frame(VarCorr()) orders them), the likelihood, the conditional modes and fitted values
lmerfit <- function(f) {
  vc <- as.data.frame(VarCorr(f))
  re <- ranef(f)
  list(fixef = num(fixef(f)), se = num(sqrt(diag(as.matrix(vcov(f))))), theta = num(getME(f, "theta")),
    sigma = num(sigma(f)), sdcor = num(vc$sdcor), vcgroups = I(vc$grp), logLik = num(logLik(f)),
    REMLcrit = if (isREML(f)) num(REMLcrit(f)) else NULL, deviance = num(deviance(f, REML = FALSE)),
    AIC = num(AIC(f)), BIC = num(BIC(f)), singular = isSingular(f), regroups = I(names(re)),
    ranef = num(unlist(lapply(re, function(r) unlist(r)))), fitted = num(fitted(f)))
}
for (i in 1:110) {
  cc <- mixcase(); o <- opt(REML = c(TRUE, FALSE))
  add("lmer", cc$input, o, run(lmerfit(fitlmer(cc$input$formula, cc$D, if (is.null(o$REML)) TRUE else o$REML)), msgs = TRUE))
}
for (i in 1:60) {
  cc <- mixcase(); o <- opt(REML = c(TRUE, FALSE), ddf = c("Satterthwaite", "lme4"))
  add("summary.lmerModLmerTest", cc$input, o, run({
    f <- suppressMessages(fitlmer(cc$input$formula, cc$D, if (is.null(o$REML)) TRUE else o$REML))
    s <- if (is.null(o$ddf)) summary(f) else summary(f, ddf = o$ddf)
    r <- tabof(coef(s)); r$names <- I(rownames(coef(s))); fitinfo(f, r)
  }))
}
for (i in 1:60) {
  cc <- mixcase(); o <- opt(REML = c(TRUE, FALSE), type = c("I", "II", "III"))
  add("anova.lmerModLmerTest", cc$input, o, run({
    f <- suppressMessages(fitlmer(cc$input$formula, cc$D, if (is.null(o$REML)) TRUE else o$REML))
    a <- if (is.null(o$type)) anova(f) else anova(f, type = o$type)
    r <- tabof(a); r$terms <- I(rownames(a)); fitinfo(f, r)
  }, msgs = TRUE))
}
for (i in 1:35) {
  cc <- mixcase(); o <- opt(REML = c(TRUE, FALSE), refit = c(TRUE, FALSE))
  cc$input$data <- c(cc$input$data, cols(cc$D, setdiff(usedVars(cc$input$small), names(cc$input$data))))
  add("anova.merMod", cc$input, o, run({
    reml <- if (is.null(o$REML)) TRUE else o$REML
    f1 <- suppressMessages(fitlmer(cc$input$formula, cc$D, reml))
    f0 <- suppressMessages(fitlmer(cc$input$small, cc$D, reml))
    a <- if (is.null(o$refit)) anova(f0, f1) else anova(f0, f1, refit = o$refit)
    r <- tabof(a); r$names <- I(rownames(a)); fitinfo(f1, fitinfo(f0, r, "0"), "1")
  }, msgs = TRUE))
}
# confint: Wald (any formula) and the profile (slow: 20 to 90 s a case on the emulated x86_64 for the larger models,
# so only 5 cases of y ~ x + (1 | S) and y ~ 1 + (1 | S))
for (i in 1:35) {
  prof <- i > 30
  cc <- if (prof) mixcase(list(LMERFORMS[[1]], rev(LMERFORMS[[1]]))) else mixcase()
  o <- opt(REML = c(TRUE, FALSE), level = c(0.95, 0.9, 0.99))
  o$method <- if (prof) "profile" else "Wald"
  add("confint.merMod", cc$input, o, run({
    f <- suppressMessages(fitlmer(cc$input$formula, cc$D, if (is.null(o$REML)) TRUE else o$REML))
    ci <- do.call(function(...) confint(f, ...), o[intersect(names(o), c("method", "level"))])
    fitinfo(f, list(names = I(rownames(ci)), lower = num(ci[, 1]), upper = num(ci[, 2])))
  }))
}
# new rows: levels of S (and I, N) of the fit and new ones
newrows <- function(D, m = 4) {
  nd <- data.frame(S = sample(c(unique(D$S), "s99"), m, TRUE), A = sample(unique(D$A), m, TRUE),
    B = sample(unique(D$B), m, TRUE), I = sample(c(unique(D$I), "i99"), m, TRUE), N = sample(c(unique(D$N), "n9"), m, TRUE),
    x = round(sample(D$x, m) * 1.1, 7), stringsAsFactors = FALSE)
  nd
}
for (i in 1:50) {
  cc <- mixcase()
  nd <- if (runif(1) < 0.8) newrows(cc$D) else NULL
  o <- opt(re.form = c("NA", "NULL"), allow.new.levels = c(TRUE, FALSE), se.fit = c(TRUE, FALSE))
  if (!is.null(nd)) cc$input$newdata <- cols(nd, intersect(names(nd), usedVars(cc$input$formula)))
  add("predict.merMod", cc$input, o, run({
    f <- suppressMessages(fitlmer(cc$input$formula, cc$D))
    a <- list()
    if (!is.null(nd)) a$newdata <- nd
    if (identical(o$re.form, "NA")) a$re.form <- NA
    if (!is.null(o$allow.new.levels)) a$allow.new.levels <- o$allow.new.levels
    if (!is.null(o$se.fit)) a$se.fit <- o$se.fit
    p <- do.call(function(...) predict(f, ...), a)
    fitinfo(f, if (is.list(p)) list(fit = num(p$fit), se = num(p$se.fit)) else list(fit = num(p)))
  }))
}
LMERDF <- c("kenward-roger", "satterthwaite", "asymptotic")
for (i in 1:45) {
  cc <- mixcase(EMMFORMS); sp <- specsFor(cc$input$formula)
  if (!("A" %in% usedVars(cc$input$formula))) sp <- list(specs = "B", by = NULL)
  eo <- opt(lmer.df = LMERDF, weights = c("equal", "proportional", "cells"))
  so <- opt(infer = INFER, level = c(0.9, 0.95), adjust = c("none", "bonferroni", "sidak"))
  o <- c(list(specs = sp$specs), if (is.null(sp$by)) list() else list(by = sp$by), eo, list(summary = so))
  add("emmeans.lmer", cc$input, o, run({
    f <- suppressMessages(fitlmer(cc$input$formula, cc$D))
    fitinfo(f, sumtab(do.call(function(...) summary(emmcall(f, sp, eo), ...), so)))
  }))
}
for (i in 1:35) {
  cc <- mixcase(EMMFORMS); sp <- specsFor(cc$input$formula)
  if (!("A" %in% usedVars(cc$input$formula))) sp <- list(specs = "B", by = NULL)
  eo <- opt(lmer.df = LMERDF)
  meth <- pick(c("pairwise", "revpairwise", "trt.vs.ctrl", "consec", "eff", "poly"))
  co <- opt(adjust = c("tukey", "sidak", "bonferroni", "holm", "none", "scheffe"))
  so <- opt(infer = INFER, level = c(0.9, 0.95))
  o <- c(list(specs = sp$specs), if (is.null(sp$by)) list() else list(by = sp$by), eo, list(method = meth), co, list(summary = so))
  add("contrast.lmer", cc$input, o, run({
    f <- suppressMessages(fitlmer(cc$input$formula, cc$D))
    e <- emmcall(f, sp, eo)
    k <- do.call(function(...) contrast(e, meth, ...), co)
    fitinfo(f, sumtab(do.call(function(...) summary(k, ...), so)))
  }))
}
for (i in 1:20) {
  cc <- mixcase(EMMFORMS)
  jo <- opt(lmer.df = LMERDF)
  add("joint_tests.lmer", cc$input, jo, run({
    f <- suppressMessages(fitlmer(cc$input$formula, cc$D))
    fitinfo(f, tabof(do.call(function(...) joint_tests(f, ...), jo)))
  }))
}

# glmer: binary, successes and failures, counts
GLMERFORMS <- c("yb ~ x + (1 | S)", "yb ~ A + x + (1 | S)", "cbind(sc, fc) ~ A + (1 | S)", "cbind(sc, fc) ~ x + (x | S)",
  "cnt ~ x + (1 | S)", "cnt ~ A + x + (1 | S) + (1 | I)", "cnt ~ x + (x | S)", "yb ~ A + (1 | S) + (1 | I)", "cnt ~ A * B + (1 | S)")
fitglmer <- function(fm, D, family, link, nAGQ) {
  GD <<- D
  GFM <<- as.formula(fm, env = globalenv())
  GFAM <<- if (family == "binomial") (if (is.null(link)) binomial() else binomial(link = link)) else poisson()
  glmer(GFM, data = GD, family = GFAM, nAGQ = if (is.null(nAGQ)) 1 else nAGQ, control = GTIGHT)
}
glmercase <- function() {
  D <- mixdata(); fm <- pick(GLMERFORMS)
  family <- if (grepl("^cnt", fm)) "poisson" else "binomial"
  o <- list(family = family)
  if (family == "binomial" && runif(1) < 0.5) o$link <- pick(c("logit", "probit", "cloglog"))
  scalar <- !grepl("x \\| S|\\(1 \\| I\\)", fm)
  if (runif(1) < 0.6) o$nAGQ <- if (scalar) pick(c(0, 1, 5, 9)) else pick(c(0, 1))
  list(D = D, fm = fm, o = o, input = list(formula = fm, data = cols(D, usedVars(fm))))
}
for (i in 1:60) {
  cc <- glmercase()
  add("glmer", cc$input, cc$o, run({
    f <- fitglmer(cc$fm, cc$D, cc$o$family, cc$o$link, cc$o$nAGQ)
    cf <- coef(summary(f))
    vc <- as.data.frame(VarCorr(f))
    list(fixef = num(fixef(f)), se = num(cf[, 2]), z = num(cf[, 3]), p = num(cf[, 4]), theta = num(getME(f, "theta")),
      sdcor = num(vc$sdcor), logLik = num(logLik(f)), deviance = num(deviance(f)), AIC = num(AIC(f)), BIC = num(BIC(f)),
      singular = isSingular(f))
  }, msgs = TRUE))
}
for (i in 1:15) {
  cc <- glmercase(); cc$o$nAGQ <- NULL
  if (!grepl("A", cc$fm)) cc$fm <- sub("~ x", "~ A + x", cc$fm)
  cc$input <- list(formula = cc$fm, data = cols(cc$D, usedVars(cc$fm)))
  meth <- pick(c("none", "none", "pairwise", "trt.vs.ctrl"))
  so <- opt(type = c("link", "response"), infer = INFER, adjust = c("none", "bonferroni", "tukey"))
  if (meth == "none") so$adjust <- NULL
  o <- c(cc$o, list(specs = "A", method = meth, summary = so))
  add("emmeans.glmer", cc$input, o, run({
    f <- suppressMessages(fitglmer(cc$fm, cc$D, cc$o$family, cc$o$link, NULL))
    e <- emmeans(f, "A")
    if (meth != "none") e <- contrast(e, meth)
    r <- sumtab(do.call(function(...) summary(e, ...), so))
    r$theta <- num(getME(f, "theta")); r$deviance <- num(deviance(f)); r$logLik <- num(logLik(f)); r
  }))
}

cat(toJSON(list(R = R.version.string, packages = list(lme4 = as.character(packageVersion("lme4")),
  lmerTest = as.character(packageVersion("lmerTest")), emmeans = as.character(packageVersion("emmeans")),
  pbkrtest = as.character(packageVersion("pbkrtest"))), cases = cases), auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
