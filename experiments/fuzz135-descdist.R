# 1.35.0 fuzz135-descdist: R's descriptive statistics and the d/p/q functions of its distributions on random inputs with
# random combinations of their options. The inputs come from R's own generator (set.seed below), rounded so that they
# print exactly; each case records the input, the options (R's names; an option left out takes R's default) and R's
# result ({ value, warnings } or { error, warnings }), numbers as "%.17g" strings, "NA", "NaN", "Inf".
# test/fuzz135-descdist.test.ts makes the same call in rStats.js. Public calls only
# (experiments/check135-descdist-log.md).
suppressPackageStartupMessages(library(jsonlite))
set.seed(135005)

num <- function(v) {
  v <- as.vector(v)
  if (is.logical(v)) return(I(v))
  v <- as.numeric(v)
  I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v)))))
}
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 30, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "fzerr")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  if (inherits(v, "fzerr")) list(error = v[[1]], warnings = I(unique(w))) else list(value = v, warnings = I(unique(w)))
}
byrow <- function(m) as.vector(t(as.matrix(m)))

# random samples of several kinds (rounded to print exactly)
KINDS <- c("normal", "heavy", "skew", "ties", "discrete", "big", "tiny", "na", "const")
gen <- function(n, kind, shift = 0) {
  switch(kind,
    normal = round(rnorm(n, 10 + shift, 3), 3),
    heavy = round(2 * rt(n, 2) + shift, 3),
    skew = round(rlnorm(n, 1, 1) + shift, 3),
    ties = round(rnorm(n, 5 + shift, 2)),
    discrete = sample(0:3, n, TRUE) + round(shift),
    big = 1e8 + round(rnorm(n, shift, 1), 3),
    tiny = round(rnorm(n, shift, 1), 3) * 1e-8,
    na = { u <- round(rnorm(n, shift, 1), 3); u[sample(n, max(1, n %/% 5))] <- NA; u },
    const = rep(round(5 + shift, 3), n))
}
pick <- function(v) v[[sample(length(v), 1)]]
# options: each one left out (R's default) or one of its values
opt <- function(...) {
  sp <- list(...)
  o <- list()
  for (k in names(sp)) if (runif(1) < 0.6) o[[k]] <- pick(sp[[k]])
  o
}
SIZES <- c(1, 2, 3, 4, 5, 7, 10, 15, 20, 30, 50, 100)
samp <- function(kinds = KINDS, sizes = SIZES) { kind <- pick(kinds); list(kind = kind, x = gen(pick(sizes), kind)) }
TF <- c(TRUE, FALSE)
cases <- list()
add <- function(fn, input, opts, value) cases[[length(cases) + 1]] <<- list(fn = fn, input = input, opts = opts, r = value)

# ---- descriptive statistics of one sample ----
PROBS <- c(0, 0.001, 0.01, 0.1, 0.25, 1 / 3, 0.5, 2 / 3, 0.75, 0.9, 0.99, 1)
for (i in 1:250) {
  d <- samp(); probs <- sort(sample(PROBS, pick(1:5))); o <- opt(type = 1:9, na.rm = TF)
  add("quantile", list(x = num(d$x), probs = num(probs)), o,
    run(list(v = num(do.call(function(...) quantile(d$x, probs, names = FALSE, ...), o)))))
}
for (i in 1:80) {
  d <- samp(); o <- opt(na.rm = TF, type = 1:9)
  add("IQR", list(x = num(d$x)), o, run(list(v = num(do.call(function(...) IQR(d$x, ...), o)))))
}
for (i in 1:60) { d <- samp(); add("fivenum", list(x = num(d$x)), list(), run(list(v = num(fivenum(d$x))))) }
for (i in 1:120) {
  d <- samp(); o <- opt(center = c(0, 1, 5, 1e8), constant = c(1, 1.4826, 2.5), na.rm = TF, low = TF, high = TF)
  add("mad", list(x = num(d$x)), o, run(list(v = num(do.call(function(...) mad(d$x, ...), o)))))
}
for (i in 1:60) {
  d <- samp(); o <- opt(na.rm = TF)
  add("median", list(x = num(d$x)), o, run(list(v = num(do.call(function(...) median(d$x, ...), o)))))
}
for (i in 1:80) {
  d <- samp(); o <- opt(trim = c(0, 0.05, 0.1, 0.25, 0.4, 0.5), na.rm = TF)
  add("mean", list(x = num(d$x)), o, run(list(v = num(do.call(function(...) mean(d$x, ...), o)))))
}
for (i in 1:60) {
  d <- samp(); o <- opt(na.rm = TF)
  add("var", list(x = num(d$x)), o, run(list(v = num(do.call(function(...) var(d$x, ...), o)))))
}
for (i in 1:60) {
  d <- samp(); o <- opt(na.rm = TF)
  add("sd", list(x = num(d$x)), o, run(list(v = num(do.call(function(...) sd(d$x, ...), o)))))
}
for (i in 1:30) {
  d <- samp(); o <- opt(na.rm = TF)
  add("sum", list(x = num(d$x)), o, run(list(v = num(do.call(function(...) sum(d$x, ...), o)))))
}
for (i in 1:30) {
  d <- samp(); o <- opt(na.rm = TF)
  add("prod", list(x = num(d$x)), o, run(list(v = num(do.call(function(...) prod(d$x, ...), o)))))
}
for (i in 1:30) {
  d <- samp(); o <- opt(na.rm = TF)
  add("range", list(x = num(d$x)), o, run(list(v = num(do.call(function(...) range(d$x, ...), o)))))
}
for (i in 1:25) { d <- samp(); add("cumsum", list(x = num(d$x)), list(), run(list(v = num(cumsum(d$x))))) }
for (i in 1:25) { d <- samp(); add("cumprod", list(x = num(d$x)), list(), run(list(v = num(cumprod(d$x))))) }
for (i in 1:25) { d <- samp(); add("cummax", list(x = num(d$x)), list(), run(list(v = num(cummax(d$x))))) }
for (i in 1:25) { d <- samp(); add("cummin", list(x = num(d$x)), list(), run(list(v = num(cummin(d$x))))) }
for (i in 1:50) {
  d <- samp(); o <- opt(lag = 1:3, differences = 1:3)
  add("diff", list(x = num(d$x)), o, run(list(v = num(do.call(function(...) diff(d$x, ...), o)))))
}
for (i in 1:60) {
  d <- samp(); w <- sample(c(0, 1, 2, 0.5, 3.7), length(d$x), TRUE)
  if (runif(1) < 0.1) w[] <- 0
  if (runif(1) < 0.1) w[sample(length(w), 1)] <- NA
  o <- opt(na.rm = TF)
  add("weighted.mean", list(x = num(d$x), w = num(w)), o, run(list(v = num(do.call(function(...) weighted.mean(d$x, w, ...), o)))))
}
for (i in 1:100) {
  d <- samp(); o <- opt(ties.method = c("average", "first", "last", "min", "max"), na.last = list(TRUE, FALSE, "keep"))
  add("rank", list(x = num(d$x)), o, run(list(v = num(do.call(function(...) rank(d$x, ...), o)))))
}
for (i in 1:40) {
  n <- pick(SIZES); bin <- sample(-1:8, n, TRUE)
  if (runif(1) < 0.2) bin[sample(n, 1)] <- NA
  if (runif(1) < 0.2) bin <- bin + 0.5
  o <- opt(nbins = c(1, 3, 5, 10))
  add("tabulate", list(x = num(bin)), o, run(list(v = num(do.call(function(...) tabulate(bin, ...), o)))))
}
for (i in 1:50) {
  d <- samp(c("ties", "discrete", "na", "const", "normal")); o <- opt(useNA = c("no", "ifany", "always"))
  add("table", list(x = num(d$x)), o, run({
    t1 <- do.call(function(...) table(d$x, ...), o)
    list(values = num(as.numeric(names(t1))), counts = num(as.vector(t1)))
  }))
}
for (i in 1:30) { d <- samp(); add("unique", list(x = num(d$x)), list(), run(list(v = num(unique(d$x))))) }
for (i in 1:60) {
  d <- samp(setdiff(KINDS, "const"), SIZES[-1])
  fin <- d$x[!is.na(d$x)]
  br <- if (runif(1) < 0.5) pick(c(1, 2, 3, 5)) else sort(unique(c(min(fin) - 0.5, quantile(fin, c(0.3, 0.6), names = FALSE), max(fin))))
  o <- opt(right = TF, include.lowest = TF)
  add("cut", list(x = num(d$x), breaks = num(br)), o, run(list(v = num(as.integer(do.call(function(...) cut(d$x, br, ...), o))))))
}
for (i in 1:50) {
  d <- samp(c("normal", "ties", "discrete", "na", "heavy")); vec <- sort(unique(round(rnorm(pick(1:5), 5, 3))))
  if (d$kind == "discrete") vec <- pick(list(0:3, c(1, 2), 2))
  o <- opt(rightmost.closed = TF, all.inside = TF, left.open = TF)
  add("findInterval", list(x = num(d$x), vec = num(vec)), o, run(list(v = num(do.call(function(...) findInterval(d$x, vec, ...), o)))))
}
for (i in 1:100) {
  d <- samp(); fin <- d$x[is.finite(d$x)]
  br <- pick(list("Sturges", "Scott", "FD", 3, 10, 20, "vec"))
  if (identical(br, "vec")) br <- sort(unique(c(min(fin) - 1, round(quantile(fin, c(0.2, 0.5, 0.8), names = FALSE), 3), max(fin) + 1)))
  o <- opt(right = TF, include.lowest = TF)
  add("hist", list(x = num(d$x), breaks = if (is.character(br)) br else num(br)), o, run({
    h <- do.call(function(...) hist(d$x, breaks = br, plot = FALSE, ...), o)
    list(breaks = num(h$breaks), counts = num(h$counts), density = num(h$density), mids = num(h$mids))
  }))
}
for (i in 1:60) {
  d <- samp(); o <- opt(n = c(1, 3, 5, 10, 20), min.n = c(0, 1, 2))
  add("pretty", list(x = num(d$x)), o, run(list(v = num(do.call(function(...) pretty(d$x, ...), o)))))
}
for (i in 1:40) {
  d <- samp(); fin <- d$x[!is.na(d$x)]
  at <- c(min(fin) - 1, fin[1], median(fin), max(fin), max(fin) + 1, NA)
  add("ecdf", list(x = num(d$x), at = num(at)), list(), run(list(v = num(ecdf(d$x)(at)))))
}
for (i in 1:70) {
  d <- samp(); o <- opt(coef = c(0, 1, 1.5, 3), do.conf = TF, do.out = TF)
  add("boxplot.stats", list(x = num(d$x)), o, run({
    b <- do.call(function(...) boxplot.stats(d$x, ...), o)
    list(stats = num(b$stats), n = num(b$n), conf = num(b$conf), out = num(b$out))
  }))
}
for (i in 1:60) {
  d <- samp(c("normal", "ties", "discrete", "skew", "big", "tiny", "heavy"), SIZES[-1]); n <- length(d$x)
  y <- round(sin(seq_len(n) / 3) * 5 + rnorm(n), 3)
  rg <- diff(range(d$x))
  o <- opt(f = c(2 / 3, 0.2, 0.5, 1), iter = 0:4, delta = c(0, 0.01 * rg, 0.1 * rg))
  add("lowess", list(x = num(d$x), y = num(y)), o, run({
    l <- do.call(function(...) lowess(d$x, y, ...), o)
    list(x = num(l$x), y = num(l$y))
  }))
}
for (i in 1:50) {
  d <- samp(setdiff(KINDS, "na"), SIZES[-1])
  o <- opt(bw = list("nrd0", "nrd", 0.5, 2), adjust = c(0.5, 1, 2), kernel = c("gaussian", "epanechnikov", "rectangular",
    "triangular", "biweight", "cosine", "optcosine"), cut = c(0, 1, 3))
  o$n <- pick(c(8, 16, 33, 64))
  if (runif(1) < 0.2) { o$from <- min(d$x) - 1; o$to <- max(d$x) + 2 }
  add("density", list(x = num(d$x)), o, run({
    k <- do.call(function(...) density(d$x, ...), o)
    list(x = num(k$x), y = num(k$y), bw = num(k$bw))
  }))
}
for (i in 1:30) { d <- samp(setdiff(KINDS, "na")); add("bw.nrd0", list(x = num(d$x)), list(), run(list(v = num(bw.nrd0(d$x))))) }
for (i in 1:30) { d <- samp(setdiff(KINDS, "na")); add("bw.nrd", list(x = num(d$x)), list(), run(list(v = num(bw.nrd(d$x))))) }
for (i in 1:20) {
  n <- pick(1:15); o <- opt(a = c(0, 0.5, 3 / 8, 1))
  r <- run(list(v = num(do.call(function(...) ppoints(n, ...), o))))
  add("ppoints", list(n = n), o, r)
}
for (i in 1:30) {
  d <- samp()
  add("qqnorm", list(x = num(d$x)), list(), run({ q <- qqnorm(d$x, plot.it = FALSE); list(x = num(q$x), y = num(q$y)) }))
}
# scale of a matrix (n rows, k columns)
for (i in 1:60) {
  k <- pick(1:3); n <- pick(SIZES); kind <- pick(setdiff(KINDS, "na"))
  m <- matrix(gen(n * k, kind), n, k)
  o <- list()
  ce <- pick(list(NULL, TRUE, FALSE, "vec")); sc <- pick(list(NULL, TRUE, FALSE, "vec"))
  if (identical(ce, "vec")) ce <- round(rnorm(k, 5, 2), 3)
  if (identical(sc, "vec")) sc <- round(runif(k, 0.5, 3), 3)
  if (!is.null(ce)) o$center <- ce
  if (!is.null(sc)) o$scale <- sc
  add("scale", list(m = num(byrow(m)), nrow = n), lapply(o, function(v) if (is.logical(v)) v else num(v)), run({
    s <- do.call(function(...) scale(m, ...), o)
    r <- list(scaled = num(byrow(s)))
    if (!is.null(attr(s, "scaled:center"))) r$center <- num(attr(s, "scaled:center"))
    if (!is.null(attr(s, "scaled:scale"))) r$scale <- num(attr(s, "scaled:scale"))
    r
  }))
}

# ---- two samples and matrices: covariance and correlation ----
METHODS <- c("pearson", "kendall", "spearman")
USES <- c("everything", "all.obs", "complete.obs", "na.or.complete", "pairwise.complete.obs")
for (fn in c("cov", "cor")) for (i in 1:150) {
  d <- samp(); n <- length(d$x)
  y <- round(0.5 * ifelse(is.na(d$x), 0, d$x) + gen(n, d$kind), 3)
  if (runif(1) < 0.2) y[sample(n, 1)] <- NA
  o <- opt(method = METHODS, use = USES)
  f <- if (fn == "cov") function(...) cov(...) else function(...) cor(...)
  add(fn, list(x = num(d$x), y = num(y)), o, run(list(v = num(do.call(f, c(list(d$x, y), o))))))
}
for (fn in c("cov", "cor")) for (i in 1:50) {
  k <- pick(2:4); n <- pick(SIZES[-1]); kind <- pick(KINDS)
  m <- matrix(gen(n * k, kind), n, k)
  m[, 2] <- round(m[, 2] + 0.5 * ifelse(is.na(m[, 1]), 0, m[, 1]), 3)
  o <- opt(method = METHODS, use = USES)
  f <- if (fn == "cov") function(...) cov(...) else function(...) cor(...)
  add(paste0(fn, ".matrix"), list(m = num(byrow(m)), nrow = n), o, run(list(v = num(byrow(do.call(f, c(list(m), o)))))))
}

# ---- DescTools' moments and summaries (rStats.js's skewness, kurtosis, geometricMean, cv, meanAD) ----
for (i in 1:40) {
  d <- samp(setdiff(KINDS, "na")); o <- opt(method = 1:3)
  r <- run(list(v = num(do.call(function(...) DescTools::Skew(d$x, ...), o))))
  add("Skew", list(x = num(d$x)), o, r)
}
for (i in 1:40) {
  d <- samp(setdiff(KINDS, "na")); o <- opt(method = 1:3)
  r <- run(list(v = num(do.call(function(...) DescTools::Kurt(d$x, ...), o))))
  add("Kurt", list(x = num(d$x)), o, r)
}
for (i in 1:25) {
  d <- samp(c("skew", "big", "tiny", "const", "discrete", "na")); o <- opt(na.rm = TF)
  r <- run(list(v = num(do.call(function(...) DescTools::Gmean(d$x, ...), o))))
  add("Gmean", list(x = num(d$x)), o, r)
}
for (i in 1:30) {
  d <- samp(); o <- opt(unbiased = TF, na.rm = TF)
  r <- run(list(v = num(do.call(function(...) DescTools::CoefVar(d$x, ...), o))))
  add("CoefVar", list(x = num(d$x)), o, r)
}
for (i in 1:30) {
  d <- samp(setdiff(KINDS, "na")); ce <- pick(list(NULL, "median", 3))
  add("MeanAD", list(x = num(d$x)), if (is.null(ce)) list() else list(center = if (is.character(ce)) ce else num(ce)), run(list(v = num(
    if (is.null(ce)) DescTools::MeanAD(d$x) else if (is.character(ce)) DescTools::MeanAD(d$x, center = function(v) median(v))
    else DescTools::MeanAD(d$x, center = ce)))))
}

# ---- the d/p/q functions ----
# Each family: its d, p and q functions and a draw of its parameters (R's names; those with a default are each left
# out with probability 0.4). The points are R's own quantiles at P (and sometimes far in the tails), with some points
# outside the support and, for the discrete families, a non-integer one.
P <- c(1e-10, 0.001, 0.05, 0.3, 0.5, 0.7, 0.95, 0.999, 1 - 1e-10)
some <- function(...) opt(...)
ncpOf <- function(v) if (runif(1) < 0.5) list(ncp = pick(v)) else list()
FAM <- list(
  norm = list(d = function(...) dnorm(...), p = function(...) pnorm(...), q = function(...) qnorm(...),
    par = function() some(mean = c(0, 10, -3.5, 1e5, 1e8), sd = c(1, 3, 0.01, 1e-8, 1e4)), out = c(-Inf, Inf)),
  lnorm = list(d = function(...) dlnorm(...), p = function(...) plnorm(...), q = function(...) qlnorm(...),
    par = function() some(meanlog = c(0, 2, -5, 50), sdlog = c(1, 0.1, 3, 1e-5, 20)), out = c(-1, 0, Inf)),
  unif = list(d = function(...) dunif(...), p = function(...) punif(...), q = function(...) qunif(...),
    par = function() { if (runif(1) < 0.3) return(list()); a <- pick(c(0, -1, 5, 1e8)); list(min = a, max = a + pick(c(1, 1e-6, 1e6, 2.5))) },
    out = c(-2, 1e9)),
  exp = list(d = function(...) dexp(...), p = function(...) pexp(...), q = function(...) qexp(...),
    par = function() some(rate = c(1, 0.3, 1e-5, 1e5)), out = c(-1, 0)),
  logis = list(d = function(...) dlogis(...), p = function(...) plogis(...), q = function(...) qlogis(...),
    par = function() some(location = c(0, 5, -1e3, 1e8), scale = c(1, 1e-6, 1e3, 2.5)), out = c(-Inf, Inf)),
  cauchy = list(d = function(...) dcauchy(...), p = function(...) pcauchy(...), q = function(...) qcauchy(...),
    par = function() some(location = c(0, 5, -1e3, 1e8), scale = c(1, 1e-6, 1e3, 2.5)), out = c(-Inf, Inf)),
  weibull = list(d = function(...) dweibull(...), p = function(...) pweibull(...), q = function(...) qweibull(...),
    par = function() c(list(shape = pick(c(0.1, 0.5, 1, 2, 10, 100, 1e-3))), some(scale = c(1, 1e-3, 1e4, 3))), out = c(-1, 0)),
  gamma = list(d = function(...) dgamma(...), p = function(...) pgamma(...), q = function(...) qgamma(...),
    par = function() {
      r <- list(shape = pick(c(1e-10, 0.01, 0.5, 1, 3, 100, 1e5, 1e8)))
      s <- pick(c("none", "rate", "scale"))
      if (s != "none") r[[s]] <- pick(c(1, 0.01, 100, 1e-5, 1e5))
      r
    }, out = c(-1, 0)),
  chisq = list(d = function(...) dchisq(...), p = function(...) pchisq(...), q = function(...) qchisq(...),
    par = function() c(list(df = pick(c(1e-3, 0.5, 1, 2, 5, 30, 1e4, 1e7))), ncpOf(c(0, 0.5, 5, 100, 1000, 1e4))), out = c(-1, 0)),
  t = list(d = function(...) dt(...), p = function(...) pt(...), q = function(...) qt(...),
    par = function() c(list(df = pick(c(0.1, 1, 2, 5, 30, 1e3, 1e8, Inf))), ncpOf(c(0, -2, 1, 10, 37, 40, 100))), out = c(-Inf, Inf)),
  f = list(d = function(...) df(...), p = function(...) pf(...), q = function(...) qf(...),
    par = function() c(list(df1 = pick(c(0.5, 1, 3, 10, 100, 1e5)), df2 = pick(c(0.5, 1, 3, 10, 100, 1e5, Inf))),
      ncpOf(c(0, 1, 10, 200))), out = c(-1, 0)),
  beta = list(d = function(...) dbeta(...), p = function(...) pbeta(...), q = function(...) qbeta(...),
    par = function() c(list(shape1 = pick(c(1e-3, 0.1, 0.5, 1, 2, 10, 1e3, 1e5)), shape2 = pick(c(1e-3, 0.1, 0.5, 1, 2, 10, 1e3, 1e5))),
      ncpOf(c(0, 1, 10, 100, 1000))), out = c(-0.5, 0, 1, 2)),
  binom = list(d = function(...) dbinom(...), p = function(...) pbinom(...), q = function(...) qbinom(...), discrete = TRUE,
    par = function() list(size = pick(c(0, 1, 2, 5, 20, 100, 1e4, 1e6, 1e9)), prob = pick(c(0, 1e-10, 0.001, 0.3, 0.5, 0.999, 1))),
    out = c(-1, 1e10)),
  pois = list(d = function(...) dpois(...), p = function(...) ppois(...), q = function(...) qpois(...), discrete = TRUE,
    par = function() list(lambda = pick(c(0, 1e-10, 0.5, 3, 100, 1e5, 1e10))), out = c(-1, 0)),
  geom = list(d = function(...) dgeom(...), p = function(...) pgeom(...), q = function(...) qgeom(...), discrete = TRUE,
    par = function() list(prob = pick(c(1e-10, 0.001, 0.3, 0.9, 1))), out = c(-1, 0)),
  nbinom = list(d = function(...) dnbinom(...), p = function(...) pnbinom(...), q = function(...) qnbinom(...), discrete = TRUE,
    par = function() {
      r <- list(size = pick(c(1e-10, 0.5, 1, 3, 100, 1e6)))
      if (runif(1) < 0.5) r$prob <- pick(c(1e-5, 0.01, 0.3, 0.7, 1)) else r$mu <- pick(c(1e-5, 0.5, 3, 100, 1e6))
      r
    }, out = c(-1, 0)),
  hyper = list(d = function(...) dhyper(...), p = function(...) phyper(...), q = function(...) qhyper(...), discrete = TRUE,
    par = function() {
      m <- pick(c(0, 1, 5, 20, 100, 1e4)); n <- pick(c(1, 5, 20, 100, 1e4))
      list(m = m, n = n, k = pick(c(1, (m + n) %/% 2, m + n, min(m + n, 7))))
    }, out = c(-1, 1e5)),
  signrank = list(d = function(...) dsignrank(...), p = function(...) psignrank(...), q = function(...) qsignrank(...), discrete = TRUE,
    par = function() list(n = pick(c(1, 2, 5, 10, 30, 100, 400))), out = c(-1, 1e6)),
  wilcox = list(d = function(...) dwilcox(...), p = function(...) pwilcox(...), q = function(...) qwilcox(...), discrete = TRUE,
    par = function() list(m = pick(c(1, 2, 5, 10, 30, 80)), n = pick(c(1, 2, 5, 10, 30, 80))), out = c(-1, 1e5)),
  tukey = list(p = function(...) ptukey(...), q = function(...) qtukey(...),
    par = function() c(list(nmeans = pick(c(2, 3, 5, 10, 20, 50)), df = pick(c(2, 3, 5, 10, 30, 100, 1000, Inf))), some(nranges = 1:3)),
    out = c(-1, 0, 0.1, 1, 3, 10, 30))
)
NFAM <- c(norm = 15, lnorm = 15, unif = 12, exp = 12, logis = 12, cauchy = 12, weibull = 15, gamma = 20, chisq = 30, t = 30,
  f = 30, beta = 30, binom = 20, pois = 15, geom = 12, nbinom = 20, hyper = 15, signrank = 12, wilcox = 15, tukey = 20)

pointsOf <- function(f, pars) {
  q <- function(pp, ...) suppressWarnings(do.call(f$q, c(list(pp), pars, list(...))))
  x <- q(P)
  if (runif(1) < 0.4) x <- c(x, q(pick(c(1e-30, 1e-100, 1e-300))), q(pick(c(1e-30, 1e-100, 1e-300)), lower.tail = FALSE))
  if (runif(1) < 0.2) x <- c(x, q(-1000, log.p = TRUE), q(-1000, lower.tail = FALSE, log.p = TRUE))
  x <- unique(x[is.finite(x)])
  if (isTRUE(f$discrete) && length(x) > 0 && runif(1) < 0.3) x <- c(x, x[1] + 0.5)
  if (runif(1) < 0.3) x <- c(x, sample(f$out, 1))
  x
}
for (nm in names(FAM)) {
  f <- FAM[[nm]]
  for (i in seq_len(NFAM[[nm]])) {
    if (!is.null(f$d)) {
      pars <- f$par(); x <- pointsOf(f, pars); o <- opt(log = TF)
      add(paste0("d", nm), c(list(x = num(x)), lapply(pars, num)), o, run(list(v = num(do.call(f$d, c(list(x), pars, o))))))
    }
    pars <- f$par(); x <- pointsOf(f, pars); o <- opt(lower.tail = TF, log.p = TF)
    add(paste0("p", nm), c(list(x = num(x)), lapply(pars, num)), o, run(list(v = num(do.call(f$p, c(list(x), pars, o))))))
    pars <- f$par(); o <- opt(lower.tail = TF, log.p = TF)
    pp <- c(P, if (runif(1) < 0.4) c(1e-30, 1e-100, 1e-300) else NULL, if (runif(1) < 0.2) c(0, 1) else NULL)
    pp <- if (isTRUE(o$log.p)) c(log(pp), if (runif(1) < 0.3) c(-1000, -1e-20) else NULL) else pp
    add(paste0("q", nm), c(list(x = num(pp)), lapply(pars, num)), o, run(list(v = num(do.call(f$q, c(list(pp), pars, o))))))
  }
}

# ---- the birthday problem and the two-sample Smirnov distribution ----
for (i in 1:30) {
  n <- pick(c(1, 2, 10, 23, 50, 100, 1000)); o <- opt(classes = c(365, 100, 1e4, 2), coincident = c(2, 3, 4))
  r <- run(list(v = num(do.call(function(...) pbirthday(n, ...), o))))
  add("pbirthday", list(x = num(n)), o, r)
}
for (i in 1:30) {
  p <- pick(c(0.01, 0.5, 0.9, 0.999)); o <- opt(classes = c(365, 100, 1e4, 2), coincident = c(2, 3, 4))
  r <- run(list(v = num(do.call(function(...) qbirthday(p, ...), o))))
  add("qbirthday", list(x = num(p)), o, r)
}
SMALT <- c("two.sided", "less", "greater")
for (i in 1:40) {
  m <- pick(c(1, 2, 3, 5, 8, 12, 20)); n <- pick(c(1, 2, 4, 5, 9, 15))
  q <- sort(unique(abs(as.vector(outer(0:m / m, 0:n / n, "-")))))
  q <- c(sample(q, min(length(q), 5)), 0.123, -0.1, 1.5)
  o <- opt(alternative = SMALT, exact = TF, lower.tail = TF)
  z <- if (runif(1) < 0.3) round(rnorm(m + n)) else NULL
  add("psmirnov", list(x = num(q), sizes = num(c(m, n)), z = if (is.null(z)) NULL else num(z)), o,
    run(list(v = num(do.call(function(...) psmirnov(q, c(m, n), z = z, ...), o)))))
}
for (i in 1:30) {
  m <- pick(c(1, 2, 3, 5, 8, 12, 20)); n <- pick(c(1, 2, 4, 5, 9, 15)); p <- c(0.01, 0.05, 0.3, 0.5, 0.9, 0.99)
  o <- opt(alternative = SMALT)
  z <- if (runif(1) < 0.3) round(rnorm(m + n)) else NULL
  add("qsmirnov", list(x = num(p), sizes = num(c(m, n)), z = if (is.null(z)) NULL else num(z)), o,
    run(list(v = num(do.call(function(...) qsmirnov(p, c(m, n), z = z, ...), o)))))
}

# ---- added after the first run (at the end, so the earlier cases keep their numbers): the multinomial probability ----
for (i in 1:40) {
  k <- pick(2:6); x <- sample(c(0:5, 20, 1000), k, TRUE)
  prob <- pick(list(rep(1, k), runif(k), c(1e-10, rep(1, k - 1)), sample(c(0, 1, 2), k, TRUE) + c(1, rep(0, k - 1))))
  o <- opt(log = TF)
  if (runif(1) < 0.2) o$size <- sum(x)
  r <- run(list(v = num(do.call(function(...) dmultinom(x, prob = prob, ...), o))))
  add("dmultinom", list(x = num(x), prob = num(prob)), o, r)
}

cat(toJSON(list(R = R.version.string, cases = cases), auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
