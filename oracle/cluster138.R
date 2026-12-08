# oracle-platform: amd64
# 1.38.0: cluster's silhouette, classInt's classIntervals (every style, with R's random state after the random ones),
# e1071's naiveBayes and predict, Ckmeans.1d.dp: test/fixtures/cluster138.json. Each case carries its input; numbers as
# strings (_common.R). The rules behind them: experiments/cluster138-log.md. Black box: public calls on data built here.
source("/oracle/_common.R")
suppressMessages({ library(jsonlite); library(cluster); library(classInt); library(e1071); library(Ckmeans.1d.dp); library(KernSmooth) })
cases <- list()
add <- function(case) cases[[length(cases) + 1]] <<- case
caught <- function(f) tryCatch(with_warnings(f), error = function(e) list(error = conditionMessage(e)))

# --- silhouette: data rows, a dist method, the cluster codes
sil <- function(tag, rows, method, codes) {
  r <- caught(function() silhouette(codes, dist(rows, method = method)))
  res <- if (!is.null(r$error)) list(error = r$error) else if (!inherits(r$value, "silhouette")) list(na = TRUE) else {
    s <- r$value; sm <- summary(s)
    list(cluster = s[, 1], neighbor = s[, 2], silWidth = num2str(s[, 3]), avgWidth = num2str(sm$avg.width),
      clusters = as.numeric(names(sm$clus.avg.widths)), clusAvgWidths = num2str(sm$clus.avg.widths),
      clusSizes = as.integer(sm$clus.sizes), siSummary = num2str(sm$si.summary))
  }
  add(list(fn = "silhouette", tag = tag, rows = lapply(seq_len(nrow(rows)), function(i) num2str(rows[i, ])), method = method,
    codes = codes, expected = res))
}
m1 <- function(v) matrix(v, ncol = 1)
sil("ties for neighbor", m1(c(0, 1, 3, -2)), "euclidean", c(1, 1, 2, 3))
sil("codes 2 5 9", m1(c(1, 2, 10, 11, 20, 21)), "euclidean", c(9, 9, 2, 2, 5, 5))
sil("codes out of order", m1(c(10, 1, 11, 2, 20, 21)), "euclidean", c(2, 1, 2, 1, 3, 3))
sil("coincident", m1(c(0, 0, 0, 0)), "euclidean", c(1, 1, 2, 2))
sil("coincident in cluster", m1(c(0, 0, 5, 6)), "euclidean", c(1, 1, 2, 2))
sil("all singletons", m1(c(1, 2, 4, 8)), "euclidean", 1:4)
sil("code 0", m1(c(1, 2, 10, 11)), "euclidean", c(0, 0, 1, 1))
sil("one cluster", m1(c(1, 2, 10, 11)), "euclidean", c(1, 1, 1, 1))
sil("2 clusters n=2", m1(c(1, 2)), "euclidean", c(1, 2))
sil("length mismatch", m1(c(1, 2, 10, 11)), "euclidean", c(1, 1, 2))
sil("non-integer codes", m1(c(1, 2, 10, 11)), "euclidean", c(1.5, 1.5, 2, 2))
set.seed(138); x <- matrix(round(rnorm(60), 3), 20)
sil("random 3 clusters manhattan", x, "manhattan", rep(1:3, length.out = 20))
sil("random 3 clusters maximum", x, "maximum", rep(c(1, 2, 3, 3), length.out = 20))
set.seed(5); x2 <- matrix(round(c(rnorm(30), rnorm(30, 4)), 3), 30)
sil("two groups euclidean", x2, "euclidean", rep(1:2, each = 15))
sil("two groups canberra", x2 + 10, "canberra", rep(1:2, c(10, 20)))

# --- Ckmeans.1d.dp
ck <- function(tag, x, k, y = 1, est = "BIC", method = "linear") {
  r <- caught(function() Ckmeans.1d.dp(x, k = k, y = y, method = method, estimate.k = est))
  res <- if (!is.null(r$error)) list(error = r$error) else {
    v <- r$value
    list(cluster = v$cluster, centers = num2str(v$centers), withinss = num2str(v$withinss), size = num2str(v$size),
      totss = num2str(v$totss), totWithinss = num2str(v$tot.withinss), betweenss = num2str(v$betweenss),
      bicK = as.integer(names(v$BIC)), bic = num2str(v$BIC), warnings = r$warnings)
  }
  add(list(fn = "ckmeans", tag = tag, x = num2str(x), k = k, y = num2str(y), est = est, method = method, expected = res))
}
a <- c(1.1, 1.3, 0.9, 1.0, 5.2, 4.8, 5.0, 5.1, 9.9, 10.2, 10.0)
wa <- c(1, 2, 1, 1, 3, 1, 1, 1, 2, 2, 1)
for (est in c("BIC", "BIC 3.4.12")) {
  ck(paste("three groups", est), a, c(1, 6), est = est)
  ck(paste("zero variance", est), c(-1, 2, -1, 2, 4, 5, 6, -1, 2, -1), c(1, 9), est = est)
  ck(paste("all equal", est), c(3, 3, 3, 3), c(1, 3), est = est)
  ck(paste("two points", est), c(1, 5), c(1, 2), est = est)
  ck(paste("weights", est), a, c(1, 6), y = wa, est = est)
  ck(paste("weights zero variance", est), c(-1, 2, -1, 2, 4, 5, 6, -1, 2, -1), c(1, 6), y = c(2, 1, 1, 3, 1, 1, 2, 1, 1, 1), est = est)
}
ck("k fixed 2", a, 2)
ck("k fixed 11", a, 11)
ck("ties", c(0, 1, 2, 3), 2)
ck("ties 3", c(0, 1, 2, 3, 4, 5), 4)
ck("unsorted with dups", c(5, 1, 5, 1, 3), 2)
ck("k > distinct", c(1, 2, 2, 3), c(1, 5))
ck("method quadratic", c(0, 1, 2, 3, 4, 5, 10, 11, 12), 3, method = "quadratic")
set.seed(3); r50 <- round(c(rnorm(20), rnorm(15, 5), rnorm(15, 12)), 2)
ck("random 50", r50, c(1, 8))
ck("random 50 weights", r50, c(2, 6), y = round(runif(50, 0.5, 3), 2))

# --- naiveBayes: a data frame (columns with their kinds), a formula, newdata
cols <- function(d) lapply(d, function(c) if (is.numeric(c)) num2str(c) else if (is.logical(c)) c else as.character(c))
nb <- function(tag, d, newdata, laplace = 0, threshold = 0.001, eps = 0) {
  m <- naiveBayes(y ~ ., data = d, laplace = laplace)
  tabs <- lapply(m$tables, function(t) num2str(t))
  r <- caught(function() predict(m, newdata, type = "raw", threshold = threshold, eps = eps))
  cl <- tryCatch(as.character(predict(m, newdata, threshold = threshold, eps = eps)), error = function(e) NULL)
  add(list(fn = "naiveBayes", tag = tag, data = cols(d), levels = lapply(Filter(is.factor, d), levels),
    newdata = cols(newdata), newLevels = lapply(Filter(is.factor, newdata), levels), laplace = laplace,
    threshold = threshold, eps = eps,
    expected = list(apriori = as.numeric(m$apriori), tables = tabs, tableNames = names(m$tables),
      raw = if (is.null(r$error)) lapply(seq_len(nrow(r$value)), function(i) num2str(r$value[i, ])) else NULL,
      class = cl)))
}
d <- data.frame(y = factor(c("a", "a", "b", "b", "b", "a", "c", "c")), x1 = c(1, 2, 3, 4, 5.5, 1.5, 7, 7),
  x2 = factor(c("u", "v", "u", "u", "v", "v", "w", "w")))
nd <- data.frame(x1 = c(7, 1.2, 100, NA, 3), x2 = factor(c("w", "u", "v", "u", NA), levels = c("u", "v", "w")))
nb("base", d, nd)
nb("threshold 0.1", d, nd, threshold = 0.1)
nb("eps 0.01 threshold 0.05", d, nd, threshold = 0.05, eps = 0.01)
nb("laplace 1", d, nd, laplace = 1)
nb("laplace 0.5", d, nd, laplace = 0.5)
dna <- d; dna$x1[2] <- NA; dna$x2[3] <- NA
nb("NA in training", dna, nd)
nb("logical and character", data.frame(y = factor(c("a", "a", "b", "b")), lg = c(TRUE, FALSE, TRUE, TRUE), ch = c("s", "t", "s", "s")),
  data.frame(lg = c(TRUE, FALSE), ch = c("s", "t")))
de <- d; de$y <- factor(as.character(d$y), levels = c("a", "b", "c", "e"))
nb("empty class", de, nd[1:2, ])
set.seed(9); n <- 60
dr <- data.frame(y = factor(sample(c("p", "q", "r"), n, TRUE)), g = round(rnorm(n, 10, 3), 2), h = round(rexp(n), 3),
  f = factor(sample(c("lo", "mid", "hi"), n, TRUE), levels = c("lo", "mid", "hi")))
dr$g <- dr$g + 2 * (dr$y == "q") - 3 * (dr$y == "r")
nb("random 60", dr, dr[1:12, -1])
nb("random 60 laplace 2", dr, dr[13:20, -1], laplace = 2)

# --- classIntervals: the breaks, nobs, closure, warnings, and for the random styles R's next runif
ci <- function(tag, x, n = NULL, style, seed = NULL, ...) {
  if (!is.null(seed)) set.seed(seed)
  args <- list(...)
  r <- caught(function() do.call(classIntervals, c(list(var = x), if (!is.null(n)) list(n = n), list(style = style), args)))
  nxt <- if (!is.null(seed)) num2str(runif(1)) else NULL
  res <- if (!is.null(r$error)) list(error = r$error) else
    list(brks = num2str(r$value$brks), nobs = attr(r$value, "nobs"), closure = attr(r$value, "intervalClosure"),
      warnings = r$warnings)
  res$nextRunif <- nxt
  add(list(fn = "classIntervals", tag = tag, x = num2str(x), n = n, style = style, seed = seed,
    options = lapply(args, function(v) if (is.numeric(v)) num2str(v) else v), expected = res))
}
v <- c(1, 2, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144)
s <- c(-3.1, -1.7, -0.9, -0.4, 0, 0.2, 0.7, 1.1, 1.9, 2.8, 4.4)
for (st in c("sd", "equal", "pretty", "quantile", "maximum", "headtails", "box", "jenks", "fisher", "hclust", "dpih")) {
  ci(paste(st, "v n=4"), v, 4, st)
  ci(paste(st, "v n=2"), v, 2, st)
  ci(paste(st, "v default n"), v, NULL, st)
  ci(paste(st, "s n=3"), s, 3, st)
  ci(paste(st, "s n=5"), s, 5, st)
  ci(paste(st, "few n=2"), c(10, 20, 30), 2, st)
  ci(paste(st, "few n=5"), c(10, 20, 30), 5, st)
  ci(paste(st, "const"), c(4, 4, 4), 2, st)
  ci(paste(st, "with NA"), c(v, NA), 3, st)
}
ci("sd sd_m", v, NULL, "sd", sd_m = c(-1, 0, 0.5, 1, 4))
ci("fixed", v, NULL, "fixed", fixedBreaks = c(0, 10, 50, 150))
ci("fixed short", v, NULL, "fixed", fixedBreaks = c(5, 10, 50))
ci("fixed unsorted", v, NULL, "fixed", fixedBreaks = c(150, 0, 10))
ci("fixed covers min only", v, NULL, "fixed", fixedBreaks = c(0, 10, 140))
ci("headtails thr 0.6", v, NULL, "headtails", thr = 0.6)
ci("box iqr_mult 0.5", v, NULL, "box", iqr_mult = 0.5)
ci("box outlier", c(s, -20), NULL, "box")
ci("closure right", v, 4, "quantile", intervalClosure = "right")
ci("quantile type 1", v, 4, "quantile", type = 1)
ci("hclust single", v, 4, "hclust", method = "single")
ci("hclust ward.D2", s, 3, "hclust", method = "ward.D2")
ci("dpih level 0", v, NULL, "dpih", level = 0)
ci("dpih level 1", v, NULL, "dpih", level = 1)
ci("dpih level 3", v, NULL, "dpih", level = 3)
ci("dpih scalest stdev", v, NULL, "dpih", scalest = "stdev")
ci("dpih gridsize 101", v, NULL, "dpih", gridsize = 101)
ci("dpih truncate FALSE", v, NULL, "dpih", truncate = FALSE)
ci("dpih range.x", v, NULL, "dpih", range.x = c(0, 200))
set.seed(1); w <- round(rnorm(40, 50, 15), 1)
ci("dpih w", w, NULL, "dpih")
for (sd in c(1, 2, 138)) {
  ci(sprintf("kmeans v n=4 seed %d", sd), v, 4, "kmeans", seed = sd)
  ci(sprintf("kmeans w n=5 seed %d", sd), w, 5, "kmeans", seed = sd)
  ci(sprintf("kmeans w n=5 nstart 5 seed %d", sd), w, 5, "kmeans", seed = sd, nstart = 5)
}
ci("kmeans few dup", c(1, 1, 1, 2, 2, 9), 2, "kmeans", seed = 5)
for (sd in 1:3) for (k in 3:5) ci(sprintf("bclust w n=%d seed %d", k, sd), w, k, "bclust", seed = sd, verbose = FALSE)
ci("bclust iter.base 5", w, 4, "bclust", seed = 1, verbose = FALSE, iter.base = 5)
ci("bclust base.centers 8", w, 4, "bclust", seed = 1, verbose = FALSE, base.centers = 8)
ci("bclust hclust.method complete", w, 4, "bclust", seed = 1, verbose = FALSE, hclust.method = "complete")
ci("bclust short seed 1 (jitter)", v, 3, "bclust", seed = 1, verbose = FALSE)
ci("bclust short seed 2 (fails)", v, 3, "bclust", seed = 2, verbose = FALSE)
ci("bclust short rtimes 5", v, 3, "bclust", seed = 1, verbose = FALSE, rtimes = 5)
set.seed(1); x30 <- round(runif(30) * 100)
ci("bclust x30 seed 3", x30, 4, "bclust", seed = 3, verbose = FALSE)
set.seed(7); big <- round(rexp(4000) * 100, 2)
ci("big fisher", big, 4, "fisher", seed = 11)
ci("big jenks", big, 4, "jenks", seed = 11)
ci("big fisher samp_prop 0.05", big, 4, "fisher", seed = 11, samp_prop = 0.05)
ci("big fisher largeN 5000", big, 4, "fisher", seed = 11, largeN = 5000)
ci("big fisher warnLargeN FALSE", big, 4, "fisher", seed = 11, warnLargeN = FALSE)
set.seed(4); dup <- round(runif(5000) * 2000) / 10
ci("dup fisher (no sampling)", dup, 4, "fisher", seed = 11)
writeLines(toJSON(cases, auto_unbox = TRUE, null = "null", digits = NA), "/out/cluster138.json")
