# 1.35.0 fuzz135-meta: meta-analysis (metafor and meta) on random inputs with random combinations of their options.
# The inputs come from R's own generator (set.seed below), rounded so that they print exactly; each case records the
# input, the options (R's names; an option left out takes R's default) and R's result ({ value, warnings } or
# { error, warnings }), numbers as "%.17g" strings, "NA", "NaN", "Inf". test/fuzz135-meta.test.ts makes the same call
# in rStats.js. Public calls only (experiments/check135-meta-log.md).
#
# Iterations (the differences database): metafor's rma keeps its Fisher scoring default (threshold 1e-5) in rStats.js
# too, but EB and PM are solved to the root (D0666), so rma with EB or PM always gets a tight control here (threshold and
# tol 1e-12 times the square of the data's scale); the other methods get it at random. confint's uniroot stops at
# eps^0.25 (D0668), so confint always gets control tol 1e-12. meta's functions iterate REML (and the others) to the
# maximum in rStats.js, equal to R's with a tight threshold (D0829: 1e-14), so every meta call gets the same tight
# control (1e-14 fails to converge at the scale 1e3 and now and then at 1; R's trimfill refits without it).
suppressPackageStartupMessages({ library(jsonlite); library(metafor); library(meta) })
set.seed(135004)

num <- function(v) {
  v <- as.vector(v)
  if (is.logical(v) && !all(is.na(v))) return(I(v))
  v <- as.numeric(v)
  I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v)))))
}
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  out <- NULL
  printed <- capture.output(out <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "fzerr")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (inherits(out, "fzerr")) list(error = out[[1]], warnings = I(unique(w))) else list(value = out, warnings = I(unique(w)))
}
pick <- function(v) v[[sample(length(v), 1)]]
opt <- function(...) {
  sp <- list(...)
  o <- list()
  for (k in names(sp)) if (runif(1) < 0.6) o[[k]] <- pick(sp[[k]])
  o
}
byrow <- function(m) as.vector(t(as.matrix(m)))
# fields of an object that has them (absent ones left out)
fields <- function(f, nm) {
  r <- list()
  for (n in nm) { v <- f[[n]]; if (!is.null(v)) r[[n]] <- num(v) }
  r
}
cases <- list()
add <- function(fn, input, opts, value) cases[[length(cases) + 1]] <<- list(fn = fn, input = input, opts = opts, r = value)

KS <- c(2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30, 40)
LEVELS <- c(95, 90, 99, 80)
PLEVELS <- c(0.95, 0.9, 0.99, 0.8)

# ---- data ----
# estimates and sampling variances: variances alike, spread (x100) or very spread (x1e5); heterogeneity from none to
# large, or under-dispersed estimates (tau2 at 0); scale 1, 1e-3 or 1e3
genyv <- function(k) {
  sc <- pick(c(1, 1, 1, 1e-3, 1e3))
  vk <- pick(c("alike", "spread", "veryspread"))
  vi <- switch(vk, alike = runif(k, 0.02, 0.05), spread = exp(runif(k, log(0.005), log(0.5))), veryspread = exp(runif(k, log(1e-4), log(10))))
  het <- pick(c("none", "under", "small", "medium", "large"))
  tau2 <- switch(het, none = 0, under = 0, small = 0.01, medium = 0.1, large = 1)
  mu <- pick(c(0, 0.3, -1))
  yi <- if (het == "under") mu + rnorm(k, 0, 0.2 * sqrt(vi)) else rnorm(k, mu, sqrt(vi + tau2))
  list(yi = signif(yi * sc, 4), vi = signif(vi * sc^2, 4), scale = sc, het = het)
}
# 2 x 2 tables: common, rare (zero cells, double zeros), nearly all events, small or large groups
gen22 <- function(k) {
  kind <- pick(c("common", "common", "rare", "allevents", "small", "large"))
  n1 <- switch(kind, small = sample(3:12, k, TRUE), large = sample(500:5000, k, TRUE), sample(15:200, k, TRUE))
  n2 <- if (runif(1) < 0.3) n1 else switch(kind, small = sample(3:12, k, TRUE), large = sample(500:5000, k, TRUE), sample(15:200, k, TRUE))
  p2 <- switch(kind, rare = runif(k, 0.002, 0.04), allevents = runif(k, 0.93, 0.995), runif(k, 0.1, 0.5))
  lor <- rnorm(k, pick(c(0, 0.5, -0.7)), pick(c(0, 0.2, 0.7)))
  p1 <- plogis(qlogis(p2) + lor)
  ai <- rbinom(k, n1, p1); ci <- rbinom(k, n2, p2)
  list(ai = ai, bi = n1 - ai, ci = ci, di = n2 - ci, n1i = n1, n2i = n2, kind = kind)
}
# events and person-times of two groups
genir <- function(k) {
  t1 <- round(runif(k, 5, pick(c(50, 500, 5000))), 1); t2 <- round(runif(k, 5, pick(c(50, 500, 5000))), 1)
  r <- pick(c(0.002, 0.02, 0.2))
  list(x1i = rpois(k, t1 * r * exp(rnorm(1, 0, 0.5))), t1i = t1, x2i = rpois(k, t2 * r), t2i = t2)
}
# means and standard deviations of two groups (a standard deviation of 0 now and then)
gencont <- function(k) {
  sc <- pick(c(1, 1, 1e-3, 1e3))
  n1 <- sample(c(2:6, 10, 20, 50, 200), k, TRUE); n2 <- sample(c(2:6, 10, 20, 50, 200), k, TRUE)
  s1 <- round(runif(k, 0.5, 3), 2); s2 <- round(runif(k, 0.5, 3), 2)
  if (runif(1) < 0.1) s1[sample(k, 1)] <- 0
  m2 <- round(rnorm(k, pick(c(5, 20)), 1), 2); m1 <- round(m2 + rnorm(k, pick(c(0, 0.5, 1)), pick(c(0.1, 0.5))), 2)
  list(m1i = m1 * sc, sd1i = s1 * sc, n1i = n1, m2i = m2 * sc, sd2i = s2 * sc, n2i = n2, scale = sc)
}

# ---- escalc ----
for (i in 1:320) {
  k <- pick(KS); measure <- pick(c("RR", "OR", "RD", "PETO", "IRR", "IRD", "PLO", "IRLN", "MD", "SMD", "ZCOR"))
  o <- list(measure = measure)
  if (measure %in% c("RR", "OR", "RD", "PETO")) { d <- gen22(k); input <- d[c("ai", "bi", "ci", "di")] }
  else if (measure %in% c("IRR", "IRD")) { d <- genir(k); input <- d }
  else if (measure == "PLO") {
    n <- sample(c(1:5, 10, 30, 100, 1000), k, TRUE); x <- rbinom(k, n, pick(c(0.01, 0.2, 0.5, 0.97)))
    input <- if (runif(1) < 0.5) list(xi = x, ni = n) else list(xi = x, mi = n - x)
  } else if (measure == "IRLN") { t <- round(runif(k, 1, pick(c(10, 1000))), 1); input <- list(xi = rpois(k, t * pick(c(0.01, 0.3))), ti = t) }
  else if (measure %in% c("MD", "SMD")) input <- gencont(k)[c("m1i", "sd1i", "n1i", "m2i", "sd2i", "n2i")]
  else {
    n <- sample(c(4, 5, 8, 20, 100, 1000), k, TRUE); r <- round(pmin(0.999, pmax(-0.999, rnorm(k, pick(c(0, 0.5, 0.9)), 0.2))), 3)
    input <- list(ri = r, ni = n)
  }
  if (measure %in% c("RR", "OR", "RD", "PETO", "IRR", "IRD", "PLO", "IRLN")) o <- c(o, opt(add = c(0.5, 0, 1, 0.1), to = c("only0", "all", "if0all", "none"), drop00 = c(TRUE, FALSE)))
  res <- run({ e <- do.call(function(...) escalc(...), c(o, input)); list(yi = num(e$yi), vi = num(e$vi)) })
  input <- lapply(input, num)
  add("escalc", input, o, res)
}

# ---- rma.uni ----
METHODS <- c("EE", "FE", "DL", "HE", "HS", "HSk", "SJ", "ML", "REML", "EB", "PM")
# (scaled with the data: an absolute threshold of 1e-12 is below the rounding of tau2 at the scale 1e3)
tight <- function(sc) list(threshold = 1e-12 * sc^2, tol = 1e-12 * sc^2, maxiter = 1000)
# one model: data, moderators (none, a vector, a matrix of two columns, a formula with a factor) and the fit's options
genfit <- function(mset = METHODS, formula = TRUE) {
  k <- pick(KS); d <- genyv(k)
  mk <- pick(c("none", "none", "vector", "matrix", if (formula) "formula"))
  x <- round(rnorm(k), 2); x2 <- round(runif(k), 2); g <- sample(c("a", "b", "c"), k, TRUE)
  o <- opt(method = mset, test = c("z", "t", "knha"), level = LEVELS)
  if (mk == "vector" && runif(1) < 0.2) o$intercept <- FALSE
  m <- if (is.null(o$method)) "REML" else o$method
  if (m %in% c("EB", "PM") || runif(1) < 0.3) o$control <- tight(d$scale)
  input <- list(yi = num(d$yi), vi = num(d$vi), mods = mk)
  if (mk == "vector") input$x <- num(x)
  if (mk == "matrix") { input$x <- num(x); input$x2 <- num(x2) }
  if (mk == "formula") { input$x <- num(x); input$g <- I(g) }
  al <- c(list(yi = d$yi, vi = d$vi), o)
  if (mk == "vector") al$mods <- x
  if (mk == "matrix") al$mods <- cbind(x, x2)
  if (mk == "formula") { al$mods <- ~ x + g; al$data <- data.frame(x = x, g = g) }
  list(input = input, o = o, al = al, k = k)
}
fitrma <- function(al) do.call(function(...) rma(...), al)
rmav <- function(f) {
  r <- fields(f, c("tau2", "se.tau2", "QE", "QEp", "QM", "QMp", "I2", "H2", "R2", "k", "p"))
  r$beta <- num(f$beta); r[["se"]] <- num(f[["se"]]); r$zval <- num(f$zval); r$pval <- num(f$pval)
  r$ci.lb <- num(f$ci.lb); r$ci.ub <- num(f$ci.ub)
  r
}
for (i in 1:420) {
  s <- genfit()
  res <- run(rmav(fitrma(s$al)))
  add("rma", s$input, s$o, res)
}

# ---- confint.rma.uni (tau2, tau, I2, H2) ----
for (i in 1:160) {
  s <- genfit(mset = setdiff(METHODS, c("EE", "FE")))
  o <- opt(type = c("QP", "PL"), level = LEVELS)
  res <- run({ f <- fitrma(s$al); ci0 <- do.call(function(...) confint(f, control = list(tol = 1e-12), ...), o); list(random = num(byrow(ci0$random))) })
  add("confint.rma", c(s$input, list(fit = s$o)), o, res)
}

# ---- predict.rma ----
for (i in 1:160) {
  s <- genfit(formula = FALSE)
  o <- opt(level = LEVELS, predtype = c("Riley"))
  mk <- s$input$mods
  nm <- NULL
  if (mk == "vector" && runif(1) < 0.6) nm <- round(rnorm(pick(1:3)), 2)
  if (mk == "matrix" && runif(1) < 0.6) nm <- matrix(round(rnorm(2 * pick(1:3)), 2), ncol = 2)
  res <- run({
    f <- fitrma(s$al)
    p <- if (is.null(nm)) do.call(function(...) predict(f, ...), o) else do.call(function(...) predict(f, newmods = nm, ...), o)
    fields(p, c("pred", "se", "ci.lb", "ci.ub", "pi.lb", "pi.ub"))
  })
  input <- c(s$input, list(fit = s$o))
  if (!is.null(nm)) input$newmods <- if (is.matrix(nm)) list(rows = num(byrow(nm)), ncol = 2) else list(v = num(nm))
  add("predict.rma", input, o, res)
}

# ---- regtest and ranktest ----
for (i in 1:120) {
  k <- pick(KS[KS >= 3]); d <- genyv(k); ni <- sample(c(10:60, 200, 1000), k, TRUE)
  o <- opt(model = c("rma", "lm"), predictor = c("sei", "vi", "ninv"))
  fm <- if (runif(1) < 0.4) pick(c("DL", "REML", "FE", "PM")) else NULL
  res <- run({
    rt <- if (is.null(fm)) do.call(function(...) regtest(d$yi, d$vi, ni = ni, ...), o) else do.call(function(...) regtest(rma(d$yi, d$vi, method = fm), ni = ni, ...), o)
    fields(rt, c("zval", "pval", "dfs", "est", "ci.lb", "ci.ub"))
  })
  add("regtest", list(yi = num(d$yi), vi = num(d$vi), ni = num(ni), fitMethod = fm), o, res)
}
for (i in 1:60) {
  k <- pick(KS[KS >= 3]); d <- genyv(k)
  if (runif(1) < 0.3) d$vi <- signif(rep(d$vi[1], k), 4)
  res <- run(fields(ranktest(d$yi, d$vi), c("tau", "pval")))
  add("ranktest", list(yi = num(d$yi), vi = num(d$vi)), list(), res)
}

# ---- rma.mh and rma.peto ----
for (i in 1:160) {
  k <- pick(KS); measure <- pick(c("OR", "OR", "RR", "RD", "IRR", "IRD"))
  input <- if (measure %in% c("IRR", "IRD")) genir(k) else gen22(k)[c("ai", "bi", "ci", "di")]
  o <- c(list(measure = measure), opt(add = list(0.5, 0, c(0.5, 0), c(0.5, 0.5), 1), to = c("only0", "all", "if0all", "none"),
    drop00 = list(TRUE, FALSE, c(FALSE, TRUE), c(TRUE, TRUE), c(FALSE, FALSE)), correct = c(TRUE, FALSE), level = LEVELS))
  res <- run({
    f <- do.call(function(...) rma.mh(...), c(input, o))
    r <- fields(f, c("beta", "se", "zval", "pval", "ci.lb", "ci.ub", "QE", "QEp", "I2", "H2", "MH", "MHp", "TA", "TAp", "k", "k.yi", "k.all", "yi", "vi"))
    r[["se"]] <- num(f[["se"]]); r
  })
  input <- lapply(input, num)
  add("rma.mh", input, o, res)
}
for (i in 1:80) {
  k <- pick(KS); d <- gen22(k); input <- d[c("ai", "bi", "ci", "di")]
  o <- opt(add = list(0.5, 0, c(0.5, 0), 1), to = c("only0", "all", "if0all", "none"), drop00 = list(TRUE, FALSE, c(FALSE, TRUE)), level = LEVELS)
  res <- run({
    f <- do.call(function(...) rma.peto(...), c(input, o))
    r <- fields(f, c("beta", "zval", "pval", "ci.lb", "ci.ub", "QE", "QEp", "I2", "H2", "k", "k.yi", "k.all", "yi", "vi"))
    r[["se"]] <- num(f[["se"]]); r
  })
  input <- lapply(input, num)
  add("rma.peto", input, o, res)
}

# ---- meta ----
mctrl <- tight
TAUS <- c("REML", "DL", "PM", "ML", "SJ", "HE", "EB", "HS")
mopt <- function() opt(method.tau = TAUS, method.random.ci = c("classic", "HK"), method.tau.ci = c("QP", "J", "BJ"),
  level = PLEVELS, level.ma = PLEVELS, level.predict = PLEVELS, level.hetstat = PLEVELS, prediction = c(TRUE, FALSE))
MFIELDS <- c("TE", "seTE", "k", "TE.common", "seTE.common", "lower.common", "upper.common", "statistic.common", "pval.common",
  "TE.random", "seTE.random", "lower.random", "upper.random", "statistic.random", "pval.random", "seTE.predict",
  "lower.predict", "upper.predict", "Q", "df.Q", "pval.Q", "tau2", "lower.tau2", "upper.tau2", "tau", "lower.tau",
  "upper.tau", "H", "lower.H", "upper.H", "I2", "lower.I2", "upper.I2")
mv <- function(m) fields(m, MFIELDS)
for (i in 1:220) {
  k <- pick(KS); d <- genyv(k); o <- mopt()
  res <- run(mv(do.call(function(...) metagen(d$yi, sqrt(d$vi), control = mctrl(d$scale), ...), o)))
  add("metagen", list(TE = num(d$yi), seTE = num(sqrt(d$vi))), o, res)
}
for (i in 1:220) {
  k <- pick(KS); d <- gen22(k)
  o <- c(opt(sm = c("RR", "OR", "RD"), method = c("MH", "Inverse", "Peto")), opt(incr = c(0.5, 0.1, 1), method.incr = c("only0", "all", "if0all"),
    allstudies = c(TRUE, FALSE), MH.exact = c(TRUE, FALSE), Q.Cochrane = c(TRUE, FALSE)), mopt())
  if (identical(o$method, "Peto")) o$sm <- "OR"
  res <- run(mv(do.call(function(...) metabin(d$ai, d$n1i, d$ci, d$n2i, control = mctrl(1), ...), o)))
  add("metabin", list(e1 = num(d$ai), n1 = num(d$n1i), e2 = num(d$ci), n2 = num(d$n2i)), o, res)
}
for (i in 1:120) {
  k <- pick(KS); d <- gencont(k)
  o <- c(opt(sm = c("MD", "SMD", "ROM")), mopt())
  res <- run(mv(do.call(function(...) metacont(d$n1i, d$m1i, d$sd1i, d$n2i, d$m2i, d$sd2i, control = mctrl(d$scale), ...), o)))
  add("metacont", list(n1 = num(d$n1i), m1 = num(d$m1i), sd1 = num(d$sd1i), n2 = num(d$n2i), m2 = num(d$m2i), sd2 = num(d$sd2i)), o, res)
}
for (i in 1:90) {
  k <- pick(KS); n <- sample(c(1:5, 10, 30, 100, 1000), k, TRUE); x <- rbinom(k, n, pick(c(0.01, 0.2, 0.5, 0.97)))
  o <- c(list(method = "Inverse"), opt(sm = c("PLOGIT", "PFT", "PAS", "PRAW", "PLN"), incr = c(0.5, 0.1, 1)), mopt())
  res <- run(mv(do.call(function(...) metaprop(x, n, control = mctrl(1), ...), o)))
  add("metaprop", list(event = num(x), n = num(n)), o, res)
}
for (i in 1:60) {
  k <- pick(KS); n <- sample(c(2:6, 20, 200), k, TRUE); mn <- round(rnorm(k, pick(c(0.5, 5, 50)), 1), 2); s0 <- round(runif(k, 0.3, 3), 2)
  o <- c(opt(sm = c("MRAW", "MLN")), mopt())
  res <- run(mv(do.call(function(...) metamean(n, mn, s0, control = mctrl(1), ...), o)))
  add("metamean", list(n = num(n), mean = num(mn), sd = num(s0)), o, res)
}
for (i in 1:90) {
  k <- pick(KS); d <- genir(k)
  o <- c(opt(sm = c("IRR", "IRD"), method = c("MH", "Inverse"), incr = c(0.5, 0.1, 1)), mopt())
  res <- run(mv(do.call(function(...) metainc(d$x1i, d$t1i, d$x2i, d$t2i, control = mctrl(1), ...), o)))
  add("metainc", list(e1 = num(d$x1i), t1 = num(d$t1i), e2 = num(d$x2i), t2 = num(d$t2i)), o, res)
}
for (i in 1:60) {
  k <- pick(KS); n <- sample(c(4, 5, 8, 20, 100, 1000), k, TRUE); r <- round(pmin(0.99, pmax(-0.99, rnorm(k, pick(c(0, 0.5, 0.9)), 0.2))), 3)
  o <- c(opt(sm = c("ZCOR", "COR")), mopt())
  res <- run(mv(do.call(function(...) metacor(r, n, control = mctrl(1), ...), o)))
  add("metacor", list(cor = num(r), n = num(n)), o, res)
}
for (i in 1:60) {
  k <- pick(KS); t <- round(runif(k, 1, pick(c(10, 1000))), 1); x <- rpois(k, t * pick(c(0.01, 0.3)))
  o <- c(list(method = "Inverse"), opt(sm = c("IRLN", "IR", "IRS", "IRFT"), incr = c(0.5, 0.1, 1)), mopt())
  res <- run(mv(do.call(function(...) metarate(x, t, control = mctrl(1), ...), o)))
  add("metarate", list(event = num(x), time = num(t)), o, res)
}

# ---- subgroups, bias, trim-and-fill, leave-one-out and cumulative ----
SGF <- c("TE.common.w", "seTE.common.w", "TE.random.w", "seTE.random.w", "tau2.w", "Q.w", "k.w", "Q.w.common", "Q.b.common",
  "Q.b.random", "df.Q.b", "df.Q.w", "pval.Q.b.common", "pval.Q.b.random", "tau2", "TE.random", "seTE.random")
for (i in 1:80) {
  k <- pick(KS[KS >= 4]); d <- genyv(k); g <- sample(c("a", "b", "c")[seq_len(pick(2:3))], k, TRUE)
  o <- c(opt(tau.common = c(TRUE, FALSE)), opt(method.tau = TAUS, method.random.ci = c("classic", "HK")))
  res <- run(fields(do.call(function(...) metagen(d$yi, sqrt(d$vi), subgroup = g, control = mctrl(d$scale), ...), o), SGF))
  add("metagen.subgroup", list(TE = num(d$yi), seTE = num(sqrt(d$vi)), g = I(g)), o, res)
}
BIASF <- c("statistic", "pval", "df", "estimate")
for (i in 1:90) {
  k <- pick(c(10, 12, 15, 20, 30, 40)); d <- genyv(k)
  o <- opt(method.bias = c("Egger", "Begg", "Thompson"))
  mt <- pick(c("DL", "REML"))
  res <- run(fields(do.call(function(...) metabias(metagen(d$yi, sqrt(d$vi), method.tau = mt, control = mctrl(d$scale)), ...), o), BIASF))
  add("metabias", list(TE = num(d$yi), seTE = num(sqrt(d$vi)), methodTau = mt), o, res)
}
for (i in 1:60) {
  k <- pick(c(10, 12, 15, 20, 30, 40)); d <- gen22(k)
  o <- list(method.bias = pick(c("Egger", "Begg", "Thompson", "Harbord", "Peters")))
  sm <- pick(c("OR", "RR"))
  res <- run(fields(do.call(function(...) metabias(metabin(d$ai, d$n1i, d$ci, d$n2i, sm = sm, method = "Inverse", method.tau = "DL"), ...), o), BIASF))
  add("metabias.bin", list(e1 = num(d$ai), n1 = num(d$n1i), e2 = num(d$ci), n2 = num(d$n2i), sm = sm), o, res)
}
TFF <- c("k0", "TE", "seTE", "TE.common", "seTE.common", "TE.random", "seTE.random", "lower.random", "upper.random", "tau2", "Q")
for (i in 1:70) {
  k <- pick(KS[KS >= 3]); d <- genyv(k)
  o <- opt(left = c(TRUE, FALSE), method.tau = c("DL", "HE", "SJ", "REML", "PM"))
  res <- run(fields(do.call(function(...) trimfill(metagen(d$yi, sqrt(d$vi), control = mctrl(d$scale)), ...), o), TFF))
  add("trimfill", list(TE = num(d$yi), seTE = num(sqrt(d$vi))), o, res)
}
INFF <- c("TE", "seTE", "lower", "upper", "pval", "tau2", "I2")
for (i in 1:60) {
  k <- pick(KS[KS >= 3]); d <- genyv(k); mt <- pick(c("DL", "REML"))
  o <- opt(pooled = c("common", "random"))
  res <- run(fields(do.call(function(...) metainf(metagen(d$yi, sqrt(d$vi), method.tau = mt, control = mctrl(d$scale)), ...), o), INFF))
  add("metainf", list(TE = num(d$yi), seTE = num(sqrt(d$vi)), methodTau = mt), o, res)
}
for (i in 1:60) {
  k <- pick(KS[KS >= 3]); d <- genyv(k); mt <- pick(c("DL", "REML"))
  o <- opt(pooled = c("common", "random"))
  res <- run(fields(do.call(function(...) metacum(metagen(d$yi, sqrt(d$vi), method.tau = mt, control = mctrl(d$scale)), ...), o), INFF))
  add("metacum", list(TE = num(d$yi), seTE = num(sqrt(d$vi)), methodTau = mt), o, res)
}

cat(toJSON(list(R = R.version.string, metafor = as.character(packageVersion("metafor")), meta = as.character(packageVersion("meta")), cases = cases),
  auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
