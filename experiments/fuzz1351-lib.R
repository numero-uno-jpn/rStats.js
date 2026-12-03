# 1.35.1 fuzz1351-lib: the shared parts of the experiments experiments/fuzz1351-<area>.R (briefs/check-1.35.1.ja.md
# section 3). Public calls only; nothing here reads a file or names a function by a string, so that
# scripts/r-experiment-check.mjs passes it. R's source() is refused by that check, so an experiment does not source
# this file: the two are run as one script,
#   cat experiments/fuzz1351-lib.R experiments/fuzz1351-<area>.R | docker run -i ... Rscript --vanilla -
# (each file is checked on its own). The record is that of fuzz135 (test/helpers/fuzz.ts): one case is
# { fn, input, opts, r } with R's option names, plus `axes` (the input axes of scripts/fuzz-coverage.mjs) and `factors`
# (the level of every factor of the covering array that made the case) and `seed` (the seed set before the case was
# made, so that a case can be made again with one factor changed: scripts/fuzz-shrink.mjs).
suppressPackageStartupMessages(library(jsonlite))

# ---- the record (as fuzz135) ----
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
ht <- function(t) {
  r <- list(statistic = num(unname(t$statistic)), p = num(t$p.value))
  if (!is.null(t$parameter)) r$parameter <- num(unname(t$parameter))
  if (!is.null(t$conf.int)) r$conf <- num(t$conf.int)
  if (!is.null(t$estimate)) r$estimate <- num(unname(t$estimate))
  r
}
fz_cases <- list()
fz_checks <- list()
# one case: R's function name, the input, R's options, R's result, the axes, the factor levels it was made from and
# its seed
add_case <- function(fn, input, opts, value, axes = character(0), factors = NULL, seed = NULL) {
  case <- list(fn = fn, input = input, opts = opts, r = value, axes = I(as.character(axes)))
  if (!is.null(factors)) case$factors <- as.list(factors)
  if (!is.null(seed)) case$seed <- seed
  fz_cases[[length(fz_cases) + 1]] <<- case
}
# the output: R's version, the cases, the checks of the covering arrays (fz_cover) and any other named parts
emit <- function(...) {
  cat(toJSON(c(list(R = R.version.string, cases = fz_cases, check = fz_checks), list(...)), auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
}

# ---- inputs: distributions, sizes ----
DISTS <- c("normal", "heavy", "skew", "discrete", "mixture")
draw <- function(n, dist = "normal") {
  switch(dist,
    normal = round(rnorm(n, 10, 3), 3),
    heavy = round(2 * rt(n, 2), 3),
    skew = round(rlnorm(n, 1, 1), 3),
    discrete = sample(0:3, n, TRUE),
    mixture = round(ifelse(runif(n) < 0.8, rnorm(n, 0, 1), rnorm(n, 5, 0.5)), 3))
}
SIZES <- list(small = 2:5, normal = c(8, 10, 15, 20, 30, 50), large = 10000)
size_of <- function(kind = "normal") { s <- SIZES[[kind]]; if (length(s) == 1) s else s[sample(length(s), 1)] }

# ---- the input axes (scripts/fuzz-coverage.mjs AXES): each turns a sample into one that has the axis ----
# ties: values on a coarse grid; na: one NA; constant: one value repeated; single: one value; outlier: one value far
# out; offset: a large location; scaleHuge / scaleTiny: times 1e300 / 1e-300; pow2: times 2^-20 (exact)
with_axis <- function(x, axis) {
  n <- length(x)
  switch(axis,
    ties = round(x / 2) * 2,
    na = { x[sample(n, 1)] <- NA; x },
    constant = rep(x[1], n),
    single = x[1],
    outlier = { x[sample(n, 1)] <- stats::median(x, na.rm = TRUE) + 100 * (stats::mad(x, na.rm = TRUE) + 1); x },
    offset = x + 1e8,
    scaleHuge = x * 1e300,
    scaleTiny = x * 1e-300,
    pow2 = x * 2^-20,
    x)
}
with_axes <- function(x, axes) { for (a in axes) x <- with_axis(x, a); x }
# weights with an axis: weights0 (one 0), weightsExtreme (a ratio 1e8), weightsFrac (not integers)
weights_with <- function(n, axis = "none") {
  w <- sample(1:5, n, TRUE)
  switch(axis,
    weights0 = { w[sample(n, 1)] <- 0; w },
    weightsExtreme = { w[sample(n, 1)] <- 1e8; w },
    weightsFrac = round(runif(n, 0.1, 3), 3),
    w)
}

# ---- the covering array (briefs/check-1.35.1.ja.md section 2.1) ----
# factors: a named list of level vectors (character; the first level is the default, left out of the call).
# strength 2 for every pair of factors; groups: a list of character vectors of factor names whose triples (every three
# factors with at least two of the group) are covered too, as scripts/fuzz-factors.mjs counts them. forbidden: a list of
# named character vectors, partial assignments that R refuses (no row has one; a tuple that contains one is not
# required). A greedy construction from R's generator (set.seed before the call makes it reproducible): each row
# starts from an open tuple, then gives every other factor, in random order, the level that closes the most open
# tuples with the factors given so far; the best of `tries` such rows is kept.
ca_key <- function(idx, lev) { o <- order(idx); paste(paste0(idx[o], ".", lev[o]), collapse = "|") }
ca_tuples <- function(factors, groups = list()) {
  k <- length(factors)
  out <- if (k >= 2) utils::combn(k, 2, simplify = FALSE) else list()
  for (g in groups) {
    gi <- match(g, names(factors))
    if (k < 3) next
    for (t3 in utils::combn(k, 3, simplify = FALSE)) if (sum(t3 %in% gi) >= 2) out[[length(out) + 1]] <- t3
  }
  unique(out)
}
ca_forbidden <- function(assign, forbidden, fnames) {
  for (f in forbidden) {
    i <- match(names(f), fnames)
    if (all(!is.na(assign[i])) && all(assign[i] == f)) return(TRUE)
  }
  FALSE
}
ca_universe <- function(factors, groups = list(), forbidden = list()) {
  fnames <- names(factors)
  keys <- character(0)
  for (t in ca_tuples(factors, groups)) {
    grid <- expand.grid(lapply(factors[t], seq_along), KEEP.OUT.ATTRS = FALSE)
    for (r in seq_len(nrow(grid))) {
      lev <- unlist(grid[r, ], use.names = FALSE)
      assign <- rep(NA_character_, length(factors))
      assign[t] <- vapply(seq_along(t), function(j) factors[[t[j]]][lev[j]], "")
      if (!ca_forbidden(assign, forbidden, fnames)) keys <- c(keys, ca_key(t, lev))
    }
  }
  unique(keys)
}
ca_generate <- function(factors, groups = list(), forbidden = list(), tries = 10) {
  fnames <- names(factors)
  k <- length(factors)
  tuples <- ca_tuples(factors, groups)
  open <- new.env(hash = TRUE)
  keys <- ca_universe(factors, groups, forbidden)
  for (key in keys) open[[key]] <- TRUE
  n_open <- length(keys)
  is_open <- function(key) isTRUE(open[[key]])
  # the open tuples closed by giving factor f the level l, with the levels `lev` (NA: not given) of the others
  gain <- function(f, l, lev) {
    given <- which(!is.na(lev))
    if (length(given) == 0) return(0)
    s <- sum(vapply(given, function(g) is_open(ca_key(c(f, g), c(l, lev[g]))), TRUE))
    if (length(groups) > 0 && length(given) >= 2) {
      for (p in utils::combn(given, 2, simplify = FALSE)) s <- s + is_open(ca_key(c(f, p), c(l, lev[p])))
    }
    s
  }
  rows <- list()
  while (n_open > 0) {
    best <- NULL
    best_gain <- -1
    for (try in seq_len(tries)) {
      lev <- rep(NA_integer_, k)
      # start from an open tuple
      seed <- keys[sample(length(keys), 1)]
      while (!is_open(seed)) seed <- keys[sample(length(keys), 1)]
      parts <- strsplit(strsplit(seed, "|", fixed = TRUE)[[1]], ".", fixed = TRUE)
      for (p in parts) lev[as.integer(p[1])] <- as.integer(p[2])
      for (f in sample(which(is.na(lev)), sum(is.na(lev)))) {
        cand <- sample(seq_along(factors[[f]]))
        cur <- vapply(seq_len(k), function(j) if (is.na(lev[j])) NA_character_ else factors[[j]][lev[j]], "")
        ok <- vapply(cand, function(l) { a <- cur; a[f] <- factors[[f]][l]; !ca_forbidden(a, forbidden, fnames) }, TRUE)
        if (!any(ok)) ok[] <- TRUE
        cand <- cand[ok]
        g <- vapply(cand, function(l) gain(f, l, lev), 0)
        lev[f] <- cand[which.max(g)]
      }
      total <- sum(vapply(tuples, function(t) is_open(ca_key(t, lev[t])), TRUE))
      if (total > best_gain) { best <- lev; best_gain <- total }
    }
    for (t in tuples) {
      key <- ca_key(t, best[t])
      if (is_open(key)) { open[[key]] <- FALSE; n_open <- n_open - 1 }
    }
    rows[[length(rows) + 1]] <- best
  }
  m <- matrix(vapply(rows, function(lev) vapply(seq_len(k), function(j) factors[[j]][lev[j]], ""), character(k)), ncol = k, byrow = TRUE)
  out <- as.data.frame(m, stringsAsFactors = FALSE)
  names(out) <- fnames
  out
}
# the number of required tuples that no row has (0 for a covering array): a check of ca_generate
ca_missing <- function(rows, factors, groups = list(), forbidden = list()) {
  have <- new.env(hash = TRUE)
  for (t in ca_tuples(factors, groups)) {
    for (r in seq_len(nrow(rows))) {
      lev <- vapply(t, function(j) match(rows[r, j], factors[[j]]), 0L)
      have[[ca_key(t, lev)]] <- TRUE
    }
  }
  keys <- ca_universe(factors, groups, forbidden)
  sum(!vapply(keys, function(key) isTRUE(have[[key]]), TRUE))
}

# ---- the cases of a function from its covering array ----
# fz_cover(fn, factors, maker, groups, forbidden): the rows of the covering array, each with a seed of its own drawn
# after the array; maker(row, seed) makes and records one case (add_case(..., factors = row, seed = seed)), with the
# seed already set. fz_checks[[fn]] keeps the number of rows and of required tuples missing (0).
# FZ_SHRINK (empty here) is set by a file of scripts/fuzz-shrink.mjs placed between this file and the experiment: a
# list fn -> list(rows = data.frame of levels, seeds): only those functions run, on those rows (the candidates that
# put one factor of a case back to its default), and no covering array is made.
FZ_SHRINK <- list()
fz_cover <- function(fn, factors, maker, groups = list(), forbidden = list()) {
  shrink <- FZ_SHRINK[[fn]]
  if (length(FZ_SHRINK) > 0 && is.null(shrink)) return(invisible(NULL))
  if (is.null(shrink)) {
    rows <- ca_generate(factors, groups, forbidden)
    seeds <- sample.int(2147483647L, nrow(rows))
    fz_checks[[fn]] <<- list(rows = nrow(rows), missing = ca_missing(rows, factors, groups, forbidden))
  } else {
    rows <- shrink$rows
    seeds <- shrink$seeds
  }
  for (r in seq_len(nrow(rows))) {
    row <- unlist(rows[r, ])
    set.seed(seeds[r])
    maker(row, seeds[r])
  }
  invisible(NULL)
}
