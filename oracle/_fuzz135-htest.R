# 1.35.0 fuzz135-htest: R's classical tests (stats) on random inputs with random combinations of their options.
# The inputs come from R's own generator (set.seed below), rounded so that they print exactly; each case records the
# input, the options (R's names; an option left out takes R's default) and R's result ({ value, warnings } or
# { error, warnings }), numbers as "%.17g" strings, "NA", "NaN", "Inf". test/fuzz135-htest.test.ts makes the same call
# in rStats.js. Public calls only (experiments/check135-fuzz-log.md).
suppressPackageStartupMessages(library(jsonlite))
set.seed(135001)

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
# an htest's numbers (absent parts left out)
ht <- function(t) {
  r <- list(statistic = num(unname(t$statistic)), p = num(t$p.value))
  if (!is.null(t$parameter)) r$parameter <- num(unname(t$parameter))
  if (!is.null(t$conf.int)) r$conf <- num(t$conf.int)
  if (!is.null(t$estimate)) r$estimate <- num(unname(t$estimate))
  r
}
byrow <- function(m) as.vector(t(as.matrix(m)))
pw <- function(t) list(p = num(byrow(t$p.value)))

# random samples of several kinds (rounded to print exactly)
KINDS <- c("normal", "heavy", "skew", "ties", "discrete", "big", "tiny", "na")
gen <- function(n, kind, shift = 0) {
  v <- switch(kind,
    normal = round(rnorm(n, 10 + shift, 3), 3),
    heavy = round(2 * rt(n, 2) + shift, 3),
    skew = round(rlnorm(n, 1, 1) + shift, 3),
    ties = round(rnorm(n, 5 + shift, 2)),
    discrete = sample(0:3, n, TRUE) + round(shift),
    big = 1e8 + round(rnorm(n, shift, 1), 3),
    tiny = round(rnorm(n, shift, 1), 3) * 1e-8,
    na = { u <- round(rnorm(n, shift, 1), 3); u[sample(n, 1)] <- NA; u })
  v
}
pick <- function(v) v[[sample(length(v), 1)]]
# options: each one left out (R's default) or one of its values
opt <- function(...) {
  sp <- list(...)
  o <- list()
  for (k in names(sp)) if (runif(1) < 0.6) o[[k]] <- pick(sp[[k]])
  o
}
SIZES <- c(3, 4, 5, 6, 8, 10, 12, 15, 20, 30, 49, 60)
ALT <- c("two.sided", "less", "greater")
LEVELS <- c(0.95, 0.9, 0.99, 0.5)
two <- function() {
  n <- pick(SIZES); kind <- pick(KINDS)
  list(kind = kind, x = gen(n, kind), y = gen(if (runif(1) < 0.5) n else pick(SIZES), kind, shift = pick(c(0, 0.5, 2))))
}
cases <- list()
add <- function(fn, input, opts, value) cases[[length(cases) + 1]] <<- list(fn = fn, input = input, opts = opts, r = value)

# ---- two samples (and one sample) ----
for (i in 1:150) {
  d <- two(); o <- opt(alternative = ALT, mu = c(0, 0.5, -1), var.equal = c(TRUE, FALSE), conf.level = LEVELS)
  y <- if (runif(1) < 0.3) NULL else d$y
  if (!is.null(y) && length(y) == length(d$x) && runif(1) < 0.5) o$paired <- TRUE
  add("t.test", list(x = num(d$x), y = if (is.null(y)) NULL else num(y)), o,
    run(ht(do.call(function(...) t.test(...), c(list(d$x, y), o)))))
}
for (i in 1:200) {
  d <- two(); o <- opt(alternative = ALT, mu = c(0, 0.5, -1), exact = c(TRUE, FALSE), correct = c(TRUE, FALSE),
    conf.int = c(TRUE, FALSE), conf.level = LEVELS)
  y <- if (runif(1) < 0.3) NULL else d$y
  if (!is.null(y) && length(y) == length(d$x) && runif(1) < 0.5) o$paired <- TRUE
  add("wilcox.test", list(x = num(d$x), y = if (is.null(y)) NULL else num(y)), o,
    run(ht(do.call(function(...) wilcox.test(...), c(list(d$x, y), o)))))
}
for (i in 1:80) {
  d <- two(); o <- opt(ratio = c(1, 2, 0.5), alternative = ALT, conf.level = LEVELS)
  add("var.test", list(x = num(d$x), y = num(d$y)), o, run(ht(do.call(function(...) var.test(...), c(list(d$x, d$y), o)))))
}
for (i in 1:120) {
  d <- two(); o <- opt(alternative = ALT, exact = c(TRUE, FALSE), conf.int = c(TRUE, FALSE), conf.level = LEVELS)
  add("ansari.test", list(x = num(d$x), y = num(d$y)), o, run(ht(do.call(function(...) ansari.test(...), c(list(d$x, d$y), o)))))
}
for (i in 1:60) {
  d <- two(); o <- opt(alternative = ALT)
  add("mood.test", list(x = num(d$x), y = num(d$y)), o, run(ht(do.call(function(...) mood.test(...), c(list(d$x, d$y), o)))))
}
for (i in 1:120) {
  d <- two(); o <- opt(alternative = ALT, exact = c(TRUE, FALSE))
  add("ks.test", list(x = num(d$x), y = num(d$y)), o, run(ht(do.call(function(...) ks.test(...), c(list(d$x, d$y), o)))))
}
for (i in 1:150) {
  n <- pick(SIZES); kind <- pick(KINDS)
  x <- gen(n, kind); y <- round(0.5 * ifelse(is.na(x), 0, x) + gen(n, kind), 3)
  o <- opt(method = c("pearson", "kendall", "spearman"), alternative = ALT, exact = c(TRUE, FALSE), conf.level = LEVELS,
    continuity = c(TRUE, FALSE))
  add("cor.test", list(x = num(x), y = num(y)), o, run(ht(do.call(function(...) cor.test(...), c(list(x, y), o)))))
}
for (i in 1:60) {
  n <- pick(c(3, 4, 7, 20, 100, 500)); kind <- pick(KINDS); x <- gen(n, kind)
  add("shapiro.test", list(x = num(x)), list(), run(ht(shapiro.test(x))))
}

# ---- k samples ----
grp <- function() {
  k <- pick(2:5); sizes <- sample(2:12, k, TRUE); kind <- pick(KINDS)
  x <- unlist(lapply(seq_len(k), function(j) gen(sizes[j], kind, shift = pick(c(0, 1)))))
  list(x = x, g = rep(letters[seq_len(k)], sizes))
}
for (i in 1:60) { d <- grp(); add("kruskal.test", list(x = num(d$x), g = I(d$g)), list(), run(ht(kruskal.test(d$x, d$g)))) }
for (i in 1:60) { d <- grp(); add("fligner.test", list(x = num(d$x), g = I(d$g)), list(), run(ht(fligner.test(d$x, d$g)))) }
for (i in 1:60) { d <- grp(); add("bartlett.test", list(x = num(d$x), g = I(d$g)), list(), run(ht(bartlett.test(d$x, d$g)))) }
for (i in 1:60) {
  d <- grp(); o <- opt(var.equal = c(TRUE, FALSE))
  dat <- data.frame(x = d$x, g = d$g)
  add("oneway.test", list(x = num(d$x), g = I(d$g)), o, run(ht(do.call(function(...) oneway.test(x ~ g, data = dat, ...), o))))
}
PADJ <- c("holm", "hochberg", "hommel", "bonferroni", "BH", "BY", "fdr", "none")
for (i in 1:60) {
  d <- grp(); o <- opt(pool.sd = c(TRUE, FALSE), p.adjust.method = PADJ, alternative = ALT)
  add("pairwise.t.test", list(x = num(d$x), g = I(d$g)), o, run(pw(do.call(function(...) pairwise.t.test(...), c(list(d$x, d$g), o)))))
}
for (i in 1:60) {
  d <- grp(); o <- opt(p.adjust.method = PADJ, alternative = ALT, exact = c(TRUE, FALSE), correct = c(TRUE, FALSE))
  add("pairwise.wilcox.test", list(x = num(d$x), g = I(d$g)), o, run(pw(do.call(function(...) pairwise.wilcox.test(...), c(list(d$x, d$g), o)))))
}
# blocks: b blocks (rows) by k treatments (columns)
for (i in 1:60) {
  b <- pick(2:8); k <- pick(2:5); kind <- pick(setdiff(KINDS, "na"))
  y <- matrix(gen(b * k, kind), b, k)
  add("friedman.test", list(y = num(byrow(y)), nrow = b), list(), run(ht(friedman.test(y))))
  add("quade.test", list(y = num(byrow(y)), nrow = b), list(), run(ht(quade.test(y))))
}

# ---- counts ----
PS <- c(0.5, 0.3, 0.9, 0.01)
for (i in 1:100) {
  n <- pick(c(1, 2, 5, 10, 25, 60, 300)); x <- sample(0:n, 1)
  o <- opt(p = PS, alternative = ALT, conf.level = LEVELS)
  add("binom.test", list(x = x, n = n), o, run(ht(do.call(function(...) binom.test(...), c(list(x, n), o)))))
}
for (i in 1:120) {
  k <- pick(c(1, 1, 2, 2, 3, 4)); n <- sample(c(5, 10, 30, 100, 400), k, TRUE); x <- vapply(n, function(m) sample(0:m, 1), 0)
  o <- opt(alternative = ALT, conf.level = LEVELS, correct = c(TRUE, FALSE))
  if (k <= 2) { if (runif(1) < 0.4) o$alternative <- NULL } else o$alternative <- NULL
  if (k == 1 && runif(1) < 0.5) o$p <- pick(PS)
  add("prop.test", list(x = num(x), n = num(n)), o, run(ht(do.call(function(...) prop.test(...), c(list(x, n), o)))))
}
for (i in 1:80) {
  k <- pick(1:2); x <- sample(0:30, k, TRUE); Tt <- sample(c(1, 2.5, 10, 100), k, TRUE)
  o <- opt(r = c(1, 0.5, 2), alternative = ALT, conf.level = LEVELS)
  add("poisson.test", list(x = num(x), T = num(Tt)), o, run(ht(do.call(function(...) poisson.test(...), c(list(x, Tt), o)))))
}
tab <- function(r, c, max) matrix(sample(0:max, r * c, TRUE), r, c)
for (i in 1:120) {
  if (runif(1) < 0.3) {
    k <- pick(2:6); x <- sample(0:40, k, TRUE)
    o <- list()
    if (runif(1) < 0.5) { p <- sample(1:5, k, TRUE); if (runif(1) < 0.5) { o$p <- p; o$rescale.p <- TRUE } else o$p <- p / sum(p) }
    add("chisq.test", list(x = num(x)), o, run(c(ht(do.call(function(...) chisq.test(...), c(list(x), o))))))
  } else {
    x <- tab(pick(2:4), pick(2:4), pick(c(3, 10, 50)))
    o <- opt(correct = c(TRUE, FALSE))
    add("chisq.test", list(table = num(byrow(x)), nrow = nrow(x)), o, run(ht(do.call(function(...) chisq.test(...), c(list(x), o)))))
  }
}
for (i in 1:120) {
  x <- if (runif(1) < 0.6) tab(2, 2, pick(c(3, 10, 40))) else tab(pick(2:3), pick(2:4), pick(c(2, 5)))
  o <- opt(conf.int = c(TRUE, FALSE), conf.level = LEVELS)
  if (all(dim(x) == 2)) { o2 <- opt(alternative = ALT, or = c(1, 2, 0.5)); o <- c(o, o2) }
  add("fisher.test", list(table = num(byrow(x)), nrow = nrow(x)), o, run(ht(do.call(function(...) fisher.test(...), c(list(x), o)))))
}
for (i in 1:60) {
  k <- pick(c(2, 2, 3)); x <- tab(k, k, pick(c(3, 15, 60)))
  o <- opt(correct = c(TRUE, FALSE))
  add("mcnemar.test", list(table = num(byrow(x)), nrow = k), o, run(ht(do.call(function(...) mcnemar.test(...), c(list(x), o)))))
}
for (i in 1:80) {
  K <- pick(2:5); I2 <- if (runif(1) < 0.7) 2 else pick(2:3); J2 <- if (I2 == 2 && runif(1) < 0.8) 2 else pick(2:3)
  a <- array(sample(0:pick(c(5, 20)), I2 * J2 * K, TRUE), c(I2, J2, K))
  o <- opt(correct = c(TRUE, FALSE), conf.level = LEVELS)
  if (I2 == 2 && J2 == 2) o <- c(o, opt(alternative = ALT, exact = c(TRUE, FALSE)))
  strata <- lapply(seq_len(K), function(s) num(byrow(a[, , s])))
  add("mantelhaen.test", list(strata = strata, nrow = I2), o, run(ht(do.call(function(...) mantelhaen.test(...), c(list(a), o)))))
}
for (i in 1:40) {
  k <- pick(3:5); n <- sample(c(10, 30, 100), k, TRUE); x <- vapply(n, function(m) sample(0:m, 1), 0)
  o <- opt(p.adjust.method = PADJ, correct = c(TRUE, FALSE))
  add("pairwise.prop.test", list(x = num(x), n = num(n)), o, run(pw(do.call(function(...) pairwise.prop.test(...), c(list(x, n), o)))))
}

# ---- added after the first run: one-sample Kolmogorov-Smirnov against a normal distribution ----
for (i in 1:100) {
  n <- pick(SIZES); kind <- pick(c("normal", "heavy", "skew", "na")); x <- gen(n, kind)
  m <- pick(c(0, 10, 1)); s <- pick(c(1, 3, 0.5))
  alt <- pick(ALT); ex <- pick(list(NULL, TRUE, FALSE))
  o <- list(mean = m, sd = s, alternative = alt)
  if (!is.null(ex)) o$exact <- ex
  add("ks.test.pnorm", list(x = num(x)), o, run(ht(ks.test(x, "pnorm", mean = m, sd = s, alternative = alt, exact = ex))))
}

cat(toJSON(list(R = R.version.string, cases = cases), auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
