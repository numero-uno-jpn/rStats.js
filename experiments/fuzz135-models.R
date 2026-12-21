# 1.35.0 fuzz135-models: R's lm and glm (stats) and their follow-up functions on random data with random formulas and
# options. The data come from R's own generator (set.seed below), rounded so that they print exactly; each case records
# the formula, the data (only the columns the case uses), the options (R's names; an option left out takes R's
# default) and R's result ({ value, warnings } or { error, warnings }), numbers as "%.17g" strings, "NA", "NaN", "Inf".
# test/fuzz135-models.test.ts makes the same call in rStats.js. Public calls only (experiments/check135-models-log.md).
suppressPackageStartupMessages(library(jsonlite))
set.seed(135002)

num <- function(v) {
  v <- as.vector(v)
  if (is.logical(v)) return(I(v))
  I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v)))))
}
run <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "fzerr")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  if (inherits(v, "fzerr")) list(error = v[[1]], warnings = I(unique(w))) else list(value = v, warnings = I(unique(w)))
}
pick <- function(v) v[[sample(length(v), 1)]]
# options: each one left out (R's default) with probability 0.4, else one of its values
opt <- function(...) {
  sp <- list(...)
  o <- list()
  for (k in names(sp)) if (runif(1) < 0.6) o[[k]] <- pick(sp[[k]])
  o
}

# ---- data ----
# x1 of one of the kinds; x2 normal; x3 = x1 nearly (collinear to 1e-3); x4 = x1 + x2 (exactly collinear up to
# rounding); z positive (for log(z)); o an offset; g a factor of 2 to 4 levels, h of 2; w weights
KINDS <- c("normal", "heavy", "skew", "ties", "discrete", "big", "huge", "tiny", "na")
SIZES <- c(5, 6, 8, 10, 12, 15, 20, 30, 40)
genx <- function(n, kind) switch(kind,
  normal = round(rnorm(n, 10, 3), 3),
  heavy = round(2 * rt(n, 2), 3),
  skew = round(rlnorm(n, 1, 1), 3),
  ties = round(rnorm(n, 5, 2)),
  discrete = sample(0:3, n, TRUE),
  big = 1e8 + round(rnorm(n, 0, 1), 3),
  huge = round(rnorm(n, 0, 1), 3) * 1e8,
  tiny = round(rnorm(n, 0, 1), 3) * 1e-8,
  na = { u <- round(rnorm(n, 0, 1), 3); u[sample(n, 1)] <- NA; u })
standard <- function(x) {
  s <- sd(x, na.rm = TRUE)
  z <- if (is.na(s) || s == 0) 0 * x else (x - mean(x, na.rm = TRUE)) / s
  ifelse(is.na(z), 0, z)
}
gendata <- function(n = pick(SIZES), kind = pick(KINDS)) {
  x1 <- genx(n, kind)
  k <- pick(2:4)
  d <- list(x1 = x1, x2 = round(rnorm(n), 3), x3 = x1 + 0.001 * sample(-1:1, n, TRUE), z = round(rlnorm(n), 3) + 0.001,
    o = round(runif(n, -0.5, 0.5), 3), g = sample(letters[1:k], n, TRUE), h = sample(c("p", "q"), n, TRUE))
  d$x4 <- d$x1 + d$x2
  ge <- c(0, 0.6, -0.4, 0.3)[match(d$g, letters)]
  he <- ifelse(d$h == "q", 0.3, 0)
  d$eta <- 0.8 * standard(x1) + 0.4 * d$x2 + ge + he
  d$kind <- kind
  d
}
newdata <- function(d) {
  m <- 3
  x1 <- genx(m, if (d$kind == "na") "normal" else d$kind)
  ok <- !is.na(d$x1)
  nd <- list(x1 = x1, x2 = round(rnorm(m), 3), x3 = x1 + 0.001, z = round(rlnorm(m), 3) + 0.001,
    o = round(runif(m, -0.5, 0.5), 3), g = sample(unique(d$g[ok]), m, TRUE), h = sample(unique(d$h[ok]), m, TRUE))
  nd$x4 <- nd$x1 + nd$x2
  nd
}
# formulas with a smaller model nested in them (for the comparisons)
FORMULAS <- list(
  c("y ~ x1", "y ~ 1"),
  c("y ~ x1 + x2", "y ~ x1"),
  c("y ~ g", "y ~ 1"),
  c("y ~ x1 + g", "y ~ x1"),
  c("y ~ x1 * g", "y ~ x1 + g"),
  c("y ~ g * h", "y ~ g + h"),
  c("y ~ poly(x1, 2) + x2", "y ~ x2"),
  c("y ~ x1 + I(x1^2)", "y ~ x1"),
  c("y ~ x1 + x3", "y ~ x1"),
  c("y ~ x1 + x2 + x4", "y ~ x1 + x2"),
  c("y ~ 0 + x1 + g", "y ~ 0 + x1"),
  c("y ~ log(z) + x2", "y ~ x2"),
  c("y ~ x1 + offset(o)", "y ~ 1 + offset(o)"),
  c("y ~ x2 + g:x1", "y ~ x2"),
  c("y ~ x2 + h", "y ~ h"))
VARS <- c("x1", "x2", "x3", "x4", "z", "o", "g", "h")
usedVars <- function(fms) VARS[vapply(VARS, function(v) any(grepl(paste0("\\b", v, "\\b"), fms, perl = TRUE)), TRUE)]
cols <- function(d, vars) {
  out <- list()
  for (v in vars) out[[v]] <- if (is.character(d[[v]])) I(d[[v]]) else num(d[[v]])
  out
}
CONTRASTS <- c("contr.treatment", "contr.sum", "contr.helmert")
# contrasts for g (and h) in about a third of the cases
contr <- function() {
  if (runif(1) < 0.67) return(NULL)
  ct <- list(g = pick(CONTRASTS))
  if (runif(1) < 0.3) ct$h <- pick(CONTRASTS)
  ct
}

# ---- lm ----
# the response: the linear predictor plus noise, rounded, on one of several scales; weights in about a third
lmcase <- function() {
  d <- gendata(); f <- pick(FORMULAS)
  y <- round(1 + d$eta + rnorm(length(d$eta), 0, pick(c(0.1, 1, 3))), 3)
  if (runif(1) < 0.15) y <- round(y)
  ys <- pick(c(1, 1, 1, 1, 1e8, 1e-8))
  D <- d[VARS]; D$y <- y * ys
  vars <- usedVars(f)
  input <- list(formula = f[1], small = f[2], data = c(list(y = num(D$y)), cols(D, vars)))
  if (runif(1) < 0.3) {
    D$w <- if (runif(1) < 0.5) sample(1:3, length(y), TRUE) else round(runif(length(y), 0.2, 3), 3)
    if (runif(1) < 0.2) D$w[sample(length(y), 1)] <- 0
    input$data$w <- num(D$w)
  }
  list(D = as.data.frame(D[c("y", vars, if (is.null(D$w)) NULL else "w")], stringsAsFactors = FALSE), input = input, nd = newdata(d))
}
fitlm <- function(fm, D, ctr) {
  if (is.null(D$w)) lm(as.formula(fm), data = D, contrasts = ctr) else lm(as.formula(fm), data = D, weights = w, contrasts = ctr)
}
lmsum <- function(f) {
  s <- summary(f)
  cf <- s$coefficients
  r <- list(coef = num(coef(f)), est = num(cf[, 1]), se = num(cf[, 2]), t = num(cf[, 3]), p = num(cf[, 4]), sigma = num(s$sigma),
    r2 = num(s$r.squared), adjr2 = num(s$adj.r.squared), df = f$df.residual, rank = f$rank)
  if (!is.null(s$fstatistic)) {
    r$f <- num(s$fstatistic)
    r$fp <- num(pf(s$fstatistic[1], s$fstatistic[2], s$fstatistic[3], lower.tail = FALSE))
  }
  r
}
tab <- function(a) {
  r <- list(rows = I(rownames(a)))
  for (nm in names(a)) r[[nm]] <- num(a[[nm]])
  r
}

cases <- list()
add <- function(fn, input, opts, value) cases[[length(cases) + 1]] <<- list(fn = fn, input = input, opts = opts, r = value)

for (i in 1:300) {
  cc <- lmcase(); o <- list(); ct <- contr(); if (!is.null(ct)) o$contrasts <- ct
  add("lm", cc$input, o, run(lmsum(fitlm(cc$input$formula, cc$D, ct))))
}
for (i in 1:100) {
  cc <- lmcase(); o <- opt(level = c(0.95, 0.9, 0.99, 0.5))
  add("confint.lm", cc$input, o, run({
    f <- suppressWarnings(fitlm(cc$input$formula, cc$D, NULL))
    ci <- if (is.null(o$level)) confint(f) else confint(f, level = o$level)
    list(lower = num(ci[, 1]), upper = num(ci[, 2]))
  }))
}
for (i in 1:150) {
  cc <- lmcase(); o <- opt(interval = c("none", "confidence", "prediction"), level = c(0.95, 0.9, 0.99, 0.5))
  nd <- cc$nd
  cc$input$newdata <- cols(nd, usedVars(cc$input$formula))
  add("predict.lm", cc$input, o, run({
    f <- suppressWarnings(fitlm(cc$input$formula, cc$D, NULL))
    p <- do.call(function(...) predict(f, as.data.frame(nd, stringsAsFactors = FALSE), se.fit = TRUE, ...), o)
    if (is.matrix(p$fit)) list(fit = num(p$fit[, 1]), lwr = num(p$fit[, 2]), upr = num(p$fit[, 3]), se = num(p$se.fit))
    else list(fit = num(p$fit), se = num(p$se.fit))
  }))
}
for (i in 1:120) {
  cc <- lmcase()
  add("anova.lm", cc$input, list(), run({ f <- suppressWarnings(fitlm(cc$input$formula, cc$D, NULL)); tab(anova(f)) }))
}
for (i in 1:60) {
  cc <- lmcase()
  cc$input$data <- c(cc$input$data, cols(cc$D, setdiff(usedVars(cc$input$small), names(cc$input$data))))
  add("anova.lm2", cc$input, list(), run({
    f1 <- suppressWarnings(fitlm(cc$input$formula, cc$D, NULL)); f0 <- suppressWarnings(fitlm(cc$input$small, cc$D, NULL))
    tab(anova(f0, f1))
  }))
}
for (i in 1:120) {
  cc <- lmcase(); o <- opt(type = c("sd.1", "predictive"))
  add("influence.lm", cc$input, o, run({
    f <- suppressWarnings(fitlm(cc$input$formula, cc$D, NULL))
    list(hat = num(hatvalues(f)), rstandard = num(if (is.null(o$type)) rstandard(f) else rstandard(f, type = o$type)),
      rstudent = num(rstudent(f)), cooks = num(cooks.distance(f)), dffits = num(dffits(f)), covratio = num(covratio(f)),
      dfbetas = num(dfbetas(f)), res = num(residuals(f)), fitted = num(fitted(f)))
  }))
}

# ---- glm ----
FAMS <- list(
  gaussian = c("identity", "log", "inverse"),
  binomial = c("logit", "probit", "cauchit", "log", "cloglog"),
  quasibinomial = c("logit", "probit", "cloglog"),
  poisson = c("log", "identity", "sqrt"),
  quasipoisson = c("log", "identity", "sqrt"),
  Gamma = c("inverse", "identity", "log"),
  inverse.gaussian = c("1/mu^2", "inverse", "identity", "log"),
  quasi = c("identity", "log", "inverse"))
FAMNAMES <- c("gaussian", "binomial", "binomial", "binomial", "quasibinomial", "poisson", "poisson", "quasipoisson",
  "Gamma", "Gamma", "inverse.gaussian", "quasi")
mkfam <- function(name, link, variance) {
  lk <- if (is.null(link)) NULL else link
  switch(name,
    gaussian = if (is.null(lk)) gaussian() else gaussian(link = lk),
    binomial = if (is.null(lk)) binomial() else binomial(link = lk),
    quasibinomial = if (is.null(lk)) quasibinomial() else quasibinomial(link = lk),
    poisson = if (is.null(lk)) poisson() else poisson(link = lk),
    quasipoisson = if (is.null(lk)) quasipoisson() else quasipoisson(link = lk),
    Gamma = if (is.null(lk)) Gamma() else Gamma(link = lk),
    inverse.gaussian = if (is.null(lk)) inverse.gaussian() else inverse.gaussian(link = lk),
    quasi = do.call(function(...) quasi(...), list(link = if (is.null(lk)) "identity" else lk, variance = variance)))
}
# a glm case: the family (link in 60%), the response for it, weights and offset (argument) sometimes, control
glmcase <- function() {
  fam <- pick(FAMNAMES)
  o <- list(family = fam)
  if (runif(1) < 0.6) o$link <- pick(FAMS[[fam]])
  if (fam == "quasi") o$variance <- pick(c("constant", "mu", "mu^2", "mu^3"))
  d <- gendata(); f <- pick(FORMULAS); n <- length(d$eta)
  D <- d[VARS]
  sep <- runif(1) < 0.1
  resp <- "y"
  if (fam %in% c("binomial", "quasibinomial")) {
    p <- plogis(-0.2 + 1.2 * d$eta)
    form <- pick(c("binary", "binary", "prop", "cbind"))
    if (form == "binary") D$y <- if (sep) as.numeric(d$eta > 0) else rbinom(n, 1, p)
    else {
      m <- sample(1:8, n, TRUE); s <- rbinom(n, m, p)
      if (sep) s <- ifelse(d$eta > 0, m, 0)
      if (form == "prop") { D$s <- s; D$nt <- m; D$y <- s / m; D$w <- m; resp <- "prop" }
      else { D$s <- s; D$f <- m - s; resp <- "cbind" }
    }
  } else if (fam %in% c("poisson", "quasipoisson")) {
    D$y <- rpois(n, exp(pick(c(-0.5, 1, 3)) + 0.5 * d$eta))
    if (sep) D$y[d$eta < 0] <- 0
  } else if (fam == "gaussian" && (is.null(o$link) || o$link == "identity")) {
    D$y <- round(1 + d$eta + rnorm(n, 0, pick(c(0.1, 1, 3))), 3) * pick(c(1, 1, 1, 1e8, 1e-8))
  } else {
    mu <- exp(0.5 + 0.4 * d$eta); sh <- pick(c(0.5, 2, 10))
    D$y <- pmax(round(rgamma(n, shape = sh, rate = sh / mu), 3), 0.001) * pick(c(1, 1, 1, 1e8, 1e-8))
  }
  if (resp != "prop" && runif(1) < 0.25) {
    D$w <- if (runif(1) < 0.5) sample(1:3, n, TRUE) else round(runif(n, 0.2, 3), 3)
    if (runif(1) < 0.2) D$w[sample(n, 1)] <- 0
  }
  hasoff <- runif(1) < 0.15
  fm <- f
  if (resp == "cbind") fm <- sub("^y ~", "cbind(s, f) ~", fm)
  vars <- usedVars(fm)
  if (hasoff) vars <- union(vars, "o")
  rcols <- switch(resp, y = "y", prop = c("s", "nt"), cbind = c("s", "f"))
  input <- list(formula = fm[1], small = fm[2], resp = resp, offset = hasoff,
    data = c(lapply(D[rcols], num), cols(D, vars)))
  if (!is.null(D$w) && resp != "prop") input$data$w <- num(D$w)
  input$weights <- !is.null(D$w)
  ctl <- opt(epsilon = c(1e-8, 1e-10, 1e-6), maxit = c(25, 3, 50))
  o <- c(o, ctl)
  keep <- unique(c(rcols, "y"[resp == "prop"], vars, if (is.null(D$w)) NULL else "w"))
  list(D = as.data.frame(D[intersect(keep, names(D))], stringsAsFactors = FALSE), input = input, opts = o, nd = newdata(d))
}
# the fit in the global environment, as a user would make it (the follow-up functions re-evaluate its call)
fitglm <- function(cc, which = 1) {
  op <- cc$opts
  GFM <<- as.formula(if (which == 1) cc$input$formula else cc$input$small, env = globalenv())
  GFAM <<- mkfam(op$family, op$link, op$variance)
  GCTL <<- do.call(function(...) glm.control(...), op[intersect(names(op), c("epsilon", "maxit"))])
  GD <<- cc$D
  if (cc$input$weights && cc$input$offset) glm(GFM, family = GFAM, data = GD, weights = w, offset = o, control = GCTL)
  else if (cc$input$weights) glm(GFM, family = GFAM, data = GD, weights = w, control = GCTL)
  else if (cc$input$offset) glm(GFM, family = GFAM, data = GD, offset = o, control = GCTL)
  else glm(GFM, family = GFAM, data = GD, control = GCTL)
}
glmsum <- function(f, disp = NULL) {
  s <- summary(f, dispersion = disp)
  cf <- s$coefficients
  list(coef = num(coef(f)), se = num(cf[, 2]), stat = num(cf[, 3]), p = num(cf[, 4]), dispersion = num(s$dispersion),
    deviance = num(f$deviance), null = num(f$null.deviance), aic = num(f$aic), df = f$df.residual, dfnull = f$df.null,
    iter = f$iter, converged = f$converged, boundary = f$boundary)
}

for (i in 1:500) {
  cc <- glmcase()
  if (runif(1) < 0.15) cc$opts$dispersion <- pick(c(1, 2.5))
  add("glm", cc$input, cc$opts, run(glmsum(fitglm(cc), cc$opts$dispersion)))
}
for (i in 1:150) {
  cc <- glmcase(); cc$opts$type <- pick(c("deviance", "pearson", "working", "response"))
  add("residuals.glm", cc$input, cc$opts, run({
    f <- suppressWarnings(fitglm(cc))
    list(res = num(residuals(f, type = cc$opts$type)), fitted = num(fitted(f)), eta = num(f$linear.predictors))
  }))
}
for (i in 1:150) {
  cc <- glmcase(); if (runif(1) < 0.6) cc$opts$type <- pick(c("deviance", "pearson"))
  add("influence.glm", cc$input, cc$opts, run({
    f <- suppressWarnings(fitglm(cc))
    list(hat = num(hatvalues(f)), rstandard = num(if (is.null(cc$opts$type)) rstandard(f) else rstandard(f, type = cc$opts$type)),
      rstudent = num(rstudent(f)), cooks = num(cooks.distance(f)), dffits = num(dffits(f)), covratio = num(covratio(f)))
  }))
}
for (i in 1:150) {
  cc <- glmcase(); cc$opts <- c(cc$opts, opt(type = c("link", "response")))
  nd <- if (runif(1) < 0.75) cc$nd else NULL
  if (!is.null(nd)) cc$input$newdata <- cols(nd, intersect(names(cc$input$data), names(nd)))
  add("predict.glm", cc$input, cc$opts, run({
    f <- suppressWarnings(fitglm(cc))
    ty <- if (is.null(cc$opts$type)) "link" else cc$opts$type
    p <- if (is.null(nd)) predict(f, type = ty, se.fit = TRUE) else predict(f, as.data.frame(nd, stringsAsFactors = FALSE), type = ty, se.fit = TRUE)
    list(fit = num(p$fit), se = num(p$se.fit))
  }))
}
for (i in 1:120) {
  cc <- glmcase(); cc$opts <- c(cc$opts, opt(level = c(0.95, 0.9, 0.99), test = c("LRT", "Rao")))
  add("confint.glm", cc$input, cc$opts, run({
    f <- suppressWarnings(fitglm(cc))
    ci <- do.call(function(...) suppressMessages(confint(f, ...)), cc$opts[intersect(names(cc$opts), c("level", "test"))])
    ci <- matrix(ci, ncol = 2)
    s <- summary(f)$coefficients
    b <- coef(f); se <- rep(NA, length(b)); se[!is.na(b)] <- s[, 2]
    list(lower = num(ci[, 1]), upper = num(ci[, 2]), zl = num((ci[, 1] - b) / se), zu = num((ci[, 2] - b) / se))
  }))
}
TESTS <- c("Chisq", "LRT", "Rao", "F", "Cp")
for (i in 1:150) {
  cc <- glmcase(); cc$opts <- c(cc$opts, opt(test = TESTS))
  add("anova.glm", cc$input, cc$opts, run({
    f <- suppressWarnings(fitglm(cc))
    tab(if (is.null(cc$opts$test)) anova(f) else anova(f, test = cc$opts$test))
  }))
}
for (i in 1:80) {
  cc <- glmcase(); cc$opts <- c(cc$opts, opt(test = TESTS))
  sv <- setdiff(usedVars(cc$input$small), names(cc$input$data))
  cc$input$data <- c(cc$input$data, cols(cc$D, sv))
  add("anova.glm2", cc$input, cc$opts, run({
    f1 <- suppressWarnings(fitglm(cc)); f0 <- suppressWarnings(fitglm(cc, 2))
    tab(if (is.null(cc$opts$test)) anova(f0, f1) else anova(f0, f1, test = cc$opts$test))
  }))
}

cat(toJSON(list(R = R.version.string, cases = cases), auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
