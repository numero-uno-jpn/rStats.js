# 1.35.0 fuzz135-survival: the survival package's fits on random data with random combinations of their options.
# survfit (Kaplan-Meier, Fleming-Harrington; conf.type, conf.int, ctype, stype, weights, groups, (start, stop] with id,
# rmean of the summary), survdiff (rho), coxph (ties, strata, weights, cluster/robust, factors, counting process,
# offset) with summary's tests and intervals, cox.zph (transform), survfit on a Cox fit (newdata, conf.type,
# conf.int), survreg (dist, weights, strata) with predict (type, p, se.fit, newdata) and residuals (type).
# The inputs come from R's own generator (set.seed below), rounded so that they print exactly; each case records the
# data (columns), the formula, the options (R's names; an option left out takes R's default) and R's result
# ({ value, warnings } or { error, warnings }), numbers as "%.17g" strings, "NA", "NaN", "Inf".
# test/fuzz135-survival.test.ts makes the same call in rStats.js. Public calls only (experiments/check135-survival-log.md).
suppressPackageStartupMessages({ library(jsonlite); library(survival) })
set.seed(135003)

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
byrow <- function(m) as.vector(t(as.matrix(m)))
pick <- function(v) v[[sample(length(v), 1)]]
opt <- function(...) {
  sp <- list(...)
  o <- list()
  for (k in names(sp)) if (runif(1) < 0.6) o[[k]] <- pick(sp[[k]])
  o
}
# a data frame recorded by columns: numbers as strings, labels as they are
enc <- function(d) lapply(d, function(v) if (is.character(v)) I(v) else num(v))

# ---- random survival data ----
SIZES <- c(2, 3, 5, 8, 12, 20, 30, 50)
TKINDS <- c("exp", "weibull", "int", "int", "big", "small")
CENS <- c("none", "light", "half", "heavy", "all", "one")
XSCALE <- c(1, 1, 1, 1000, 0.001)
# times > 0 with the linear predictor lp acting on the hazard
gtime <- function(n, kind, lp) switch(kind,
  exp = round(rexp(n, 0.1 * exp(lp)), 3) + 0.001,
  weibull = round(rweibull(n, pick(c(0.5, 1.5, 3)), 10 * exp(-lp / 1.5)), 3) + 0.001,
  int = ceiling(rexp(n, 0.3 * exp(lp))),
  big = round(rexp(n, 1e-5 * exp(lp))) + 1,
  small = (round(rexp(n, exp(lp)), 3) + 0.001) * 1e-4)
gstatus <- function(n, cens) {
  s <- switch(cens, none = rep(1, n), light = rbinom(n, 1, 0.8), half = rbinom(n, 1, 0.5), heavy = rbinom(n, 1, 0.2),
    all = rep(0, n), one = { u <- rep(0, n); u[sample(n, 1)] <- 1; u })
  s
}
labelsOf <- function(n, k) sample(letters[seq_len(k)], n, TRUE)
# one data set: time t, status s, covariates x1 (continuous, scaled), x2 (0/1), f (a factor), groups g, strata st,
# clusters cl, weights w (integers or not)
gdata <- function(n = pick(SIZES), kind = pick(TKINDS), cens = pick(CENS), intw = runif(1) < 0.6) {
  x1 <- round(rnorm(n), 3)
  x2 <- rbinom(n, 1, 0.5)
  f <- labelsOf(n, pick(2:3))
  g <- labelsOf(n, pick(1:4))
  lp <- 0.7 * x1 + 0.5 * x2 + ifelse(f == "b", 0.4, 0) + ifelse(g == "a", -0.3, 0)
  d <- data.frame(t = gtime(n, kind, lp), s = gstatus(n, cens), x1 = x1 * pick(XSCALE), x2 = x2, f = f, g = g,
    st = labelsOf(n, 2), cl = sample(paste0("c", seq_len(max(2, n %/% 3))), n, TRUE),
    w = if (intw) sample(1:3, n, TRUE) else round(runif(n, 0.2, 2.5), 2), stringsAsFactors = FALSE)
  list(d = d, kind = kind, cens = cens)
}
# counting-process data: each subject (id) split at a random time into one or two rows (start, t]
gcount <- function() {
  b <- gdata(n = pick(c(3, 5, 8, 12, 20, 30)))
  d <- b$d
  rows <- list()
  for (i in seq_len(nrow(d))) {
    r <- d[i, ]
    r$id <- paste0("i", i)
    r$start <- 0
    if (runif(1) < 0.5 && r$t > 0) {
      cut <- signif(r$t * pick(c(0.3, 0.5, 0.8)), 3)
      if (cut > 0 && cut < r$t) {
        r1 <- r; r1$t <- cut; r1$s <- 0
        r2 <- r; r2$start <- cut
        rows[[length(rows) + 1]] <- r1; rows[[length(rows) + 1]] <- r2
        next
      }
    }
    rows[[length(rows) + 1]] <- r
  }
  d <- do.call(rbind, rows)
  # a delayed entry for some subjects (start > 0 on their first row)
  late <- d$start == 0 & runif(nrow(d)) < 0.2
  d$start[late] <- signif(d$t[late] * 0.25, 3)
  rownames(d) <- NULL
  list(d = d[, c("start", "t", "s", "x1", "x2", "f", "g", "st", "w", "id")], kind = b$kind, cens = b$cens)
}

cases <- list()
add <- function(fn, input, opts, value) cases[[length(cases) + 1]] <<- list(fn = fn, input = input, opts = opts, r = value)

# ---- survfit (summary(fit, censored = TRUE) and its table) ----
CONF <- c("log", "log-log", "plain", "arcsin", "logit", "none")
LEVELS <- c(0.95, 0.9, 0.99, 0.5)
sfv <- function(fit, rmean) {
  sm <- if (is.null(rmean)) summary(fit, censored = TRUE) else summary(fit, censored = TRUE, rmean = rmean)
  tb <- sm$table
  if (is.null(dim(tb))) tb <- matrix(tb, 1, dimnames = list(NULL, names(tb)))
  r <- list(time = num(sm$time), n.risk = num(sm$n.risk), n.event = num(sm$n.event), n.censor = num(sm$n.censor),
    surv = num(sm$surv), std.err = num(sm$std.err), lower = num(if (is.null(sm$lower)) numeric(0) else sm$lower),
    upper = num(if (is.null(sm$upper)) numeric(0) else sm$upper), cumhaz = num(sm$cumhaz), std.chaz = num(sm$std.chaz),
    strata = I(if (is.null(sm$strata)) character(0) else as.character(sm$strata)),
    records = num(tb[, "records"]), n.start = num(tb[, "n.start"]), events = num(tb[, "events"]),
    median = num(tb[, "median"]))
  # (the limits of the median are left out of the table with conf.type = "none")
  lc <- grep("LCL$", colnames(tb)); uc <- grep("UCL$", colnames(tb))
  if (length(lc) == 1) { r$lcl <- num(tb[, lc]); r$ucl <- num(tb[, uc]) }
  # (with id the table has n.id, the number of subjects, in place of n.max)
  if ("n.max" %in% colnames(tb)) r$n.max <- num(tb[, "n.max"]) else r$n.id <- num(tb[, "n.id"])
  if ("rmean" %in% colnames(tb)) { r$rmean <- num(tb[, "rmean"]); r$se.rmean <- num(tb[, "se(rmean)"]) }
  r
}
for (i in 1:300) {
  b <- gdata(); d <- b$d
  o <- opt(conf.type = CONF, conf.int = LEVELS, ctype = c(1, 2), stype = c(1, 2))
  grouped <- runif(1) < 0.6
  fml <- if (grouped) "Surv(t, s) ~ g" else "Surv(t, s) ~ 1"
  useW <- runif(1) < 0.3
  if (useW && runif(1) < 0.3) o$robust <- pick(c(TRUE, FALSE))
  rmean <- if (runif(1) < 0.3) pick(list("common", "individual", "none", signif(max(d$t) * 0.6, 3))) else NULL
  fm <- as.formula(fml)
  r <- run(sfv(if (useW) do.call(function(...) survfit(fm, data = d, weights = w, ...), o) else
    do.call(function(...) survfit(fm, data = d, ...), o), rmean))
  oo <- o; if (!is.null(rmean)) oo$rmean <- rmean
  add("survfit", list(data = enc(d), formula = fml, weights = useW), oo, r)
}
# (start, stop] data with subject identifiers
for (i in 1:80) {
  b <- gcount(); d <- b$d
  o <- opt(conf.type = CONF, conf.int = LEVELS, ctype = c(1, 2))
  fml <- if (runif(1) < 0.5) "Surv(start, t, s) ~ g" else "Surv(start, t, s) ~ 1"
  fm <- as.formula(fml)
  useId <- runif(1) < 0.7
  r <- run(sfv(if (useId) do.call(function(...) survfit(fm, data = d, id = id, ...), o) else
    do.call(function(...) survfit(fm, data = d, ...), o), NULL))
  add("survfit", list(data = enc(d), formula = fml, weights = FALSE, id = useId), o, r)
}

# ---- survdiff ----
sdv <- function(f) list(n = num(f$n), obs = num(f$obs), exp = num(f$exp), var = num(byrow(f$var)), chisq = num(f$chisq),
  pvalue = num(f$pvalue))
for (i in 1:200) {
  b <- gdata(); d <- b$d
  if (length(unique(d$g)) < 2) d$g <- labelsOf(nrow(d), 2)
  o <- opt(rho = c(0, 1, 0.5, 2))
  r <- run(sdv(do.call(function(...) survdiff(Surv(t, s) ~ g, data = d, ...), o)))
  add("survdiff", list(data = enc(d)), o, r)
}

# ---- coxph with summary ----
coxv <- function(fit, level) {
  sm <- if (is.null(level)) summary(fit) else summary(fit, conf.int = level)
  ct <- sm$coefficients
  ci <- sm$conf.int
  r <- list(coef = num(coef(fit)), var = num(byrow(fit$var)), loglik = num(fit$loglik), score = num(fit$score),
    wald = num(fit$wald.test), iter = num(fit$iter), n = num(fit$n), nevent = num(fit$nevent),
    lp = num(fit$linear.predictors), means = num(fit$means),
    se = num(ct[, "se(coef)"]), z = num(ct[, "z"]), p = num(ct[, ncol(ct)]),
    lower = num(ci[, 3]), upper = num(ci[, 4]),
    logtest = num(sm$logtest), sctest = num(sm$sctest), waldtest = num(sm$waldtest), rsq = num(sm$rsq))
  if (!is.null(fit$naive.var)) { r$naive.var <- num(byrow(fit$naive.var)); r$robust.se <- num(ct[, "robust se"]) }
  if (!is.null(sm$robscore)) r$robscore <- num(sm$robscore)
  r
}
TIES <- c("efron", "breslow", "efron", "breslow", "exact")
coxCase <- function(d, counting = FALSE, offset = FALSE) {
  terms <- c("x1", if (runif(1) < 0.5) "x2", if (runif(1) < 0.4) "f")
  if (runif(1) < 0.25) terms <- c(terms, "strata(st)")
  useCl <- !counting && runif(1) < 0.25
  if (useCl) terms <- c(terms, "cluster(cl)")
  if (offset) terms <- c(terms, "offset(x2)")
  lhs <- if (counting) "Surv(start, t, s)" else "Surv(t, s)"
  fml <- paste(lhs, "~", paste(terms, collapse = " + "))
  o <- opt(ties = TIES, robust = c(TRUE, FALSE))
  useW <- runif(1) < 0.3
  level <- if (runif(1) < 0.4) pick(LEVELS) else NULL
  fm <- as.formula(fml)
  r <- run(coxv(if (useW) do.call(function(...) coxph(fm, data = d, weights = w, ...), o) else
    do.call(function(...) coxph(fm, data = d, ...), o), level))
  oo <- o; if (!is.null(level)) oo$conf.int <- level
  add("coxph", list(data = enc(d), formula = fml, weights = useW), oo, r)
}
for (i in 1:400) coxCase(gdata()$d)
for (i in 1:60) coxCase(gcount()$d, counting = TRUE)
for (i in 1:20) coxCase(gdata()$d, offset = TRUE)

# ---- cox.zph ----
zv <- function(z) list(chisq = num(z$table[, 1]), df = num(z$table[, 2]), p = num(z$table[, 3]), x = num(z$x),
  time = num(z$time), y = num(byrow(z$y)), rows = I(rownames(z$table)))
for (i in 1:150) {
  b <- gdata(n = pick(c(5, 8, 12, 20, 30, 50)), cens = pick(c("none", "light", "half", "heavy", "one"))); d <- b$d
  terms <- c("x1", if (runif(1) < 0.5) "x2", if (runif(1) < 0.4) "f")
  if (runif(1) < 0.25) terms <- c(terms, "strata(st)")
  fml <- paste("Surv(t, s) ~", paste(terms, collapse = " + "))
  fo <- opt(ties = c("efron", "breslow"))
  o <- opt(transform = c("km", "rank", "identity", "log"))
  fm <- as.formula(fml)
  r <- run({ fit <- do.call(function(...) coxph(fm, data = d, ...), fo); zv(do.call(function(...) cox.zph(fit, ...), o)) })
  add("cox.zph", list(data = enc(d), formula = fml, fit = fo), o, r)
}

# ---- survfit on a Cox fit ----
sfcv <- function(sf) {
  sm <- summary(sf)
  tb <- sm$table
  if (is.null(dim(tb))) tb <- matrix(tb, 1, dimnames = list(NULL, names(tb)))
  # the curves by columns (one per profile)
  cols <- function(m) num(as.vector(as.matrix(m)))
  r <- list(time = num(sf$time), n.risk = num(sf$n.risk), n.event = num(sf$n.event), n.censor = num(sf$n.censor),
    surv = cols(sf$surv), std.err = cols(sf$std.err), lower = cols(if (is.null(sf$lower)) numeric(0) else sf$lower),
    upper = cols(if (is.null(sf$upper)) numeric(0) else sf$upper), cumhaz = cols(sf$cumhaz),
    median = num(tb[, "median"]))
  lc <- grep("LCL$", colnames(tb)); uc <- grep("UCL$", colnames(tb))
  if (length(lc) == 1) { r$lcl <- num(tb[, lc]); r$ucl <- num(tb[, uc]) }
  r
}
for (i in 1:150) {
  b <- gdata(n = pick(c(5, 8, 12, 20, 30, 50)), cens = pick(c("none", "light", "half", "heavy", "one"))); d <- b$d
  terms <- c("x1", if (runif(1) < 0.5) "x2", if (runif(1) < 0.4) "f")
  fml <- paste("Surv(t, s) ~", paste(terms, collapse = " + "))
  fo <- opt(ties = c("efron", "breslow"))
  useW <- runif(1) < 0.25
  o <- opt(conf.type = c("log", "log-log", "plain", "none"), conf.int = LEVELS)
  nd <- NULL
  if (runif(1) < 0.7) {
    k <- pick(1:3)
    nd <- data.frame(x1 = round(rnorm(k), 3) * pick(c(1, max(abs(d$x1)))), x2 = sample(0:1, k, TRUE),
      f = sample(unique(d$f), k, TRUE), stringsAsFactors = FALSE)
  }
  fm <- as.formula(fml)
  r <- run({
    fit <- if (useW) do.call(function(...) coxph(fm, data = d, weights = w, ...), fo) else do.call(function(...) coxph(fm, data = d, ...), fo)
    sfcv(if (is.null(nd)) do.call(function(...) survfit(fit, ...), o) else do.call(function(...) survfit(fit, newdata = nd, ...), o))
  })
  add("survfit.coxph", list(data = enc(d), formula = fml, fit = fo, weights = useW, newdata = if (is.null(nd)) NULL else enc(nd)), o, r)
}

# ---- survreg, predict and residuals ----
DISTS <- c("weibull", "exponential", "lognormal", "loglogistic", "gaussian", "logistic")
srv <- function(fit) {
  sm <- summary(fit)
  list(coef = num(coef(fit)), scale = num(fit$scale), loglik = num(fit$loglik), var = num(byrow(fit$var)),
    lp = num(fit$linear.predictors), value = num(sm$table[, 1]), se = num(sm$table[, 2]), z = num(sm$table[, 3]),
    p = num(sm$table[, 4]), chi = num(sm$chi), df = num(fit$df))
}
srFit <- function(d, fml, dist, useW) {
  fm <- as.formula(fml)
  if (useW) survreg(fm, data = d, dist = dist, weights = w) else survreg(fm, data = d, dist = dist)
}
srData <- function() {
  b <- gdata(n = pick(c(3, 5, 8, 12, 20, 30, 50)), cens = pick(c("none", "light", "half", "heavy", "one")))
  terms <- c(if (runif(1) < 0.85) "x1", if (runif(1) < 0.4) "x2", if (runif(1) < 0.3) "f")
  if (runif(1) < 0.2) terms <- c(terms, "strata(st)")
  list(d = b$d, fml = paste("Surv(t, s) ~", if (length(terms) == 0) "1" else paste(terms, collapse = " + ")),
    dist = pick(DISTS), useW = runif(1) < 0.25)
}
for (i in 1:250) {
  s <- srData()
  add("survreg", list(data = enc(s$d), formula = s$fml, weights = s$useW), list(dist = s$dist),
    run(srv(srFit(s$d, s$fml, s$dist, s$useW))))
}
for (i in 1:150) {
  s <- srData()
  type <- pick(c("lp", "response", "quantile", "uquantile"))
  o <- list(type = type)
  if (type %in% c("quantile", "uquantile") && runif(1) < 0.6) o$p <- pick(list(0.5, c(0.1, 0.9), c(0.25, 0.5, 0.75)))
  if (runif(1) < 0.5) o$se.fit <- TRUE
  nd <- NULL
  if (runif(1) < 0.5) {
    k <- pick(1:3)
    nd <- data.frame(x1 = round(rnorm(k), 3), x2 = sample(0:1, k, TRUE), f = sample(unique(s$d$f), k, TRUE),
      st = sample(unique(s$d$st), k, TRUE), stringsAsFactors = FALSE)
  }
  r <- run({
    fit <- srFit(s$d, s$fml, s$dist, s$useW)
    pr <- if (is.null(nd)) do.call(function(...) predict(fit, ...), o) else do.call(function(...) predict(fit, newdata = nd, ...), o)
    if (isTRUE(o$se.fit)) list(fit = num(byrow(pr$fit)), se.fit = num(byrow(pr$se.fit))) else list(fit = num(byrow(pr)))
  })
  add("predict.survreg", list(data = enc(s$d), formula = s$fml, weights = s$useW, dist = s$dist,
    newdata = if (is.null(nd)) NULL else enc(nd)), o, r)
}
RTYPES <- c("response", "deviance", "working", "dfbeta", "dfbetas", "ldcase", "ldresp", "ldshape", "matrix")
for (i in 1:150) {
  s <- srData()
  o <- list(type = pick(RTYPES))
  if (s$useW && runif(1) < 0.5) o$weighted <- TRUE
  r <- run({
    fit <- srFit(s$d, s$fml, s$dist, s$useW)
    list(res = num(byrow(do.call(function(...) residuals(fit, ...), o))))
  })
  add("residuals.survreg", list(data = enc(s$d), formula = s$fml, weights = s$useW, dist = s$dist), o, r)
}

cat(toJSON(list(R = R.version.string, survival = as.character(packageVersion("survival")), cases = cases),
  auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
