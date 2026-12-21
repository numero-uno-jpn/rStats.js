# 1.35.1 check1351-p2c-plot-probe2 (one option level at a time, recorded as cases for test/fuzz1351-plot-emmip.test.ts with FUZZ_CASES_FILE, from fuzz1351-plot-emmip; P2, briefs/check-1.35.1.ja.md section 5): emmeans' emmip(fit, formula, plotit = FALSE)
# (rStats.js's emmipData) on covering arrays of its options (those of emmeans and ref_grid, CIs and level), the fit, the
# formula and the input axes (node scripts/fuzz-array.mjs fuzz1351-plot-emmip; briefs/check-1.35.1/arrays/). Run with
# the shared part: cat experiments/fuzz1351-lib.R experiments/fuzz1351-plot-emmip.R | Rscript --vanilla -. The data are
# recorded with num() (17 digits); lmer fits with tighter stopping rules of lme4's optimiser (as fuzz1351-emmeans-new).
# Public calls only.
suppressPackageStartupMessages({
  library(emmeans)
  library(lme4)
  library(ordinal)
})
emm_options(msg.interaction = FALSE)



pick <- function(v) v[[sample(length(v), 1)]]
TIGHT <- lmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
FACTORS <- c("A", "B", "S", "ord")
cols <- function(D, vars) {
  out <- list()
  for (v in vars) out[[v]] <- if (v %in% FACTORS) I(as.character(D[[v]])) else num(D[[v]])
  out
}
tabof <- function(d) {
  d <- as.data.frame(d)
  r <- list(cols = I(names(d)))
  for (nm in names(d)) r[[nm]] <- if (is.numeric(d[[nm]])) num(d[[nm]]) else I(trimws(as.character(d[[nm]])))
  r
}
# ---- the data: factors A (3 levels), B (2), groups S; a covariate x; responses y (positive), yb (0/1), cnt (counts),
# y1, y2 (a bivariate response), ord (an ordered factor of 3 levels). The axes: ties, constant on x; outlier on the
# responses; na one row's responses missing; then the scales and the location of x.
ipdata <- function(row, n = NULL) {
  if (is.null(n)) n <- if (!is.null(row) && fz_has(row, "smallN")) pick(c(8, 10)) else pick(c(15, 20, 30, 50))
  A <- sample(c("a1", "a2", "a3"), n, TRUE); A[1:6] <- c("a1", "a2", "a3", "a1", "a2", "a3")
  B <- sample(c("b1", "b2"), n, TRUE); B[1:6] <- c("b1", "b1", "b1", "b2", "b2", "b2")
  k <- pick(c(3, 5)); S <- sample(sprintf("s%d", 1:k), n, TRUE); S[1:2] <- c("s1", "s2")
  u <- rnorm(k, 0, pick(c(0.3, 1)))[match(S, sprintf("s%d", 1:k))]
  x <- round(rnorm(n, 5, 2), 3)
  eta <- c(0, 0.6, -0.4)[match(A, c("a1", "a2", "a3"))] + 0.3 * (B == "b2") + 0.2 * (x - 5) + 0.3 * (A == "a2") * (B == "b2") + u
  D <- data.frame(A = A, B = B, S = S, stringsAsFactors = FALSE)
  D$y <- round(exp(1 + 0.4 * eta + rnorm(n, 0, pick(c(0.1, 0.3, 0.8)))), 3)
  D$yb <- rbinom(n, 1, plogis(eta))
  D$cnt <- rpois(n, exp(0.5 + 0.5 * eta))
  D$y1 <- round(10 + eta + rnorm(n), 3); D$y2 <- round(12 - eta + rnorm(n), 3)
  z <- eta + rlogis(n)
  D$ord <- c("lo", "mid", "hi")[1 + (z > -0.3) + (z > 0.7)]
  D$ord[1:3] <- c("lo", "mid", "hi")
  for (a in c("ties", "constant")) if (!is.null(row) && fz_has(row, a)) x <- with_axis(x, a)
  if (!is.null(row) && fz_has(row, "outlier")) {
    i <- sample(n, 1)
    D$y[i] <- D$y[i] * 50; D$cnt[i] <- D$cnt[i] + 60; D$y1[i] <- D$y1[i] + 100
  }
  if (!is.null(row) && fz_has(row, "na")) {
    i <- sample(7:n, 1)
    for (v in c("y", "yb", "cnt", "y1", "y2")) D[[v]][i] <- NA
  }
  for (a in c("scaleHuge", "scaleTiny", "pow2", "offset")) if (!is.null(row) && fz_has(row, a)) x <- with_axis(x, a)
  D$x <- x
  D
}
MODELS <- list(
  default = list(f = "y ~ A * B + x", vars = c("y", "A", "B", "x")),
  log = list(f = "log(y) ~ A * B + x", vars = c("y", "A", "B", "x")),
  logit = list(f = "yb ~ A + B + x", family = "binomial", vars = c("yb", "A", "B", "x")),
  poisson = list(f = "cnt ~ A * B + x", family = "poisson", vars = c("cnt", "A", "B", "x")),
  lmer = list(f = "log(y) ~ A * B + x + (1 | S)", mixed = TRUE, vars = c("y", "A", "B", "x", "S")),
  mlm = list(f = "cbind(y1, y2) ~ A * B + x", vars = c("y1", "y2", "A", "B", "x")),
  clm = list(f = "ord ~ A + B + x", clm = TRUE, vars = c("ord", "A", "B", "x"))
)
# the fit in the global environment (emmeans evaluates the data of the fit's call again)
fitmodel <- function(name, D) {
  m <- MODELS[[name]]
  GD <<- D
  if (isTRUE(m$clm)) GD$ord <<- factor(D$ord, levels = c("lo", "mid", "hi"), ordered = TRUE)
  GFM <<- as.formula(m$f, env = globalenv())
  GF <<- if (isTRUE(m$mixed)) lme4::lmer(GFM, data = GD, control = TIGHT) else if (isTRUE(m$clm)) ordinal::clm(GFM, data = GD) else
    if (is.null(m$family)) lm(GFM, data = GD) else glm(GFM, family = if (m$family == "binomial") binomial() else poisson(), data = GD)
  GF
}
FORMS <- list(default = A ~ B, rev = B ~ A, one = ~ A, cov = A ~ x)
FORM_TEXT <- c(default = "A ~ B", rev = "B ~ A", one = "~ A", cov = "A ~ x")
# the R values of the custom options (the recorded value in rec: JSON for rStats.js)
custom <- function(row, D) {
  o <- list(); rec <- list()
  put <- function(k, v, r = v) { o[[k]] <<- v; rec[[k]] <<- r }
  if (row[["at"]] == "given") put("at", list(x = c(3, 7)))
  cr <- row[["covReduce"]]
  if (cr == "mean") put("cov.reduce", mean, "mean")
  if (cr == "median") put("cov.reduce", stats::median, "median")
  if (cr == "range") put("cov.reduce", range, "range")
  if (cr == "given") put("cov.reduce", function(v) stats::quantile(v, 0.25, names = FALSE), "q25")
  ck <- row[["covKeep"]]
  if (ck != "default") put("cov.keep", switch(ck, "<0" = -1, "0" = 0, "(0,1)" = 0.5, ">=1" = 3, given = I("x")))
  if (row[["nuisance"]] == "given") put("nuisance", I("B"))
  if (row[["multName"]] == "string") put("mult.name", "resp")
  if (row[["rescale"]] == "given") put("rescale", c(0, 10))
  ns <- row[["nesting"]]
  if (ns == "string") put("nesting", "B %in% A")
  if (ns == "given") put("nesting", list(B = "A"))
  if (row[["multLevs"]] == "given") put("mult.levs", list(resp = c("p", "q")))
  cf <- row[["counterfactuals"]]
  if (cf == "string") put("counterfactuals", "A")
  if (cf == "given") put("counterfactuals", c("A", "B"))
  by <- row[["by"]]
  if (by == "string") put("by", "B")
  if (by == "given") put("by", I(c("B")))
  if (row[["weights"]] == "given") put("weights", c(1, 2, 3))
  sg <- row[["sigma"]]
  if (sg != "default") put("sigma", switch(sg, "<0" = -0.5, "0" = 0, "(0,1)" = 0.4, ">=1" = 1.5))
  list(o = o, rec = rec)
}


# ---- each option level alone (the others at their defaults) on each model, formula A ~ B: ok or R's error ----
LEVELS <- list(CIs = list(TRUE, FALSE), level = list(0.5, 0.95, 0.99), at = "given", cov.reduce = c("mean", "median", "range", "given"),
  cov.keep = c("<0", "0", "(0,1)", ">=1", "given"), nuisance = "given", wt.nuis = list("equal", "proportional"), offset = list(-1, 0, 0.5, 2),
  lmer.df = list("asymptotic", "kenward-roger", "satterthwaite"), df = list(-1, 0, 0.5, 5), type = list("link", "response"),
  regrid = list("cloglog", "identity", "log", "logit", "probit", "response", "sqrt"), mult.name = "string",
  mode = list("cum.prob", "exc.prob", "latent", "linear.predictor", "mean.class", "prob", "scale"), rescale = "given",
  nesting = c("string", "given"), sigma = c("<0", "0", "(0,1)", ">=1"), bias.adjust = list(TRUE, FALSE), mult.levs = "given",
  counterfactuals = c("string", "given"), by = c("string", "given"), weights = list("cells", "equal", "flat", "outer", "proportional", "given"))
CUSTOM <- c("at", "cov.reduce", "cov.keep", "nuisance", "mult.name", "rescale", "nesting", "mult.levs", "counterfactuals", "by", "sigma")
KEY <- c(cov.reduce = "covReduce", cov.keep = "covKeep", mult.name = "multName", mult.levs = "multLevs")
set.seed(1351400)
D <- ipdata(NULL, 30)
for (name in names(MODELS)) {
  fit <- fitmodel(name, D)
  for (k in names(LEVELS)) for (lv in LEVELS[[k]]) {
    row <- list(at = "default", covReduce = "default", covKeep = "default", nuisance = "default", multName = "default", rescale = "default",
      nesting = "default", multLevs = "default", counterfactuals = "default", by = "default", weights = "default", sigma = "default")
    o <- list()
    if (k %in% CUSTOM) { row[[if (k %in% names(KEY)) KEY[[k]] else k]] <- lv } else if (k == "weights" && identical(lv, "given")) row$weights <- "given" else o[[k]] <- lv
    row$model <- name
    cu <- custom(row, D)
    sv <- Filter(function(v) is.character(v) && length(v) > 1 || inherits(v, "AsIs"), cu$rec)
    rec <- c(o, cu$rec)
    add_case("emmip", c(list(model = name, data = cols(D, MODELS[[name]]$vars), formula = "A ~ B"),
      if (length(sv) > 0) list(sopts = lapply(sv, function(v) I(as.character(v)))) else list()), if (length(rec) > 0) rec else list(),
      run(tabof(do.call(function(...) emmip(fit, A ~ B, plotit = FALSE, ...), c(o, cu$o)))))
  }
}
emit()
