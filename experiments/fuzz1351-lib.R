# 1.35.1 fuzz1351-lib: the shared parts of the experiments experiments/fuzz1351-<area>.R (briefs/check-1.35.1.ja.md
# section 3). Public calls only; nothing here reads a file or names a function by a string, so that
# scripts/r-experiment-check.mjs passes it. R's source() is refused by that check, so an experiment does not source
# this file: the two are run as one script,
#   cat experiments/fuzz1351-lib.R experiments/fuzz1351-<area>.R | docker run -i ... Rscript --vanilla -
# (each file is checked on its own). The record is that of fuzz135 (test/helpers/fuzz.ts): one case is
# { fn, input, opts, r } with R's option names, plus `axes` (the input axes of scripts/fuzz-coverage.mjs) and `factors`
# (the level of every factor of the covering array that made the case), `seed` (the seed set before the case was
# made, so that a case can be made again with one factor changed: scripts/fuzz-shrink.mjs) and `set` (the seed of the
# array). The arrays come from node scripts/fuzz-array.mjs, written into the experiment (FZ_ARRAYS).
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
# every element of a list as num() (a line that names a function in a string must not also call lapply and the like:
# scripts/r-experiment-check.mjs)
num_all <- function(a) lapply(a, num)
ht <- function(t) {
  r <- list(statistic = num(unname(t$statistic)), p = num(t$p.value))
  if (!is.null(t$parameter)) r$parameter <- num(unname(t$parameter))
  if (!is.null(t$conf.int)) r$conf <- num(t$conf.int)
  if (!is.null(t$estimate)) r$estimate <- num(unname(t$estimate))
  r
}
fz_cases <- list()
# one case: R's function name, the input, R's options, R's result and the axes; inside fz_cover also the levels of the
# row that made it (factors), the row's seed and the seed of its array (set)
add_case <- function(fn, input, opts, value, axes = character(0)) {
  case <- list(fn = fn, input = input, opts = opts, r = value, axes = I(as.character(axes)))
  if (!is.null(FZ_ROW)) {
    case$factors <- as.list(FZ_ROW)
    case$seed <- FZ_SEED
    if (!is.null(FZ_SET)) case$set <- FZ_SET
  }
  fz_cases[[length(fz_cases) + 1]] <<- case
}
# the output: R's version, the cases and any other named parts
emit <- function(...) {
  cat(toJSON(c(list(R = R.version.string, cases = fz_cases), list(...)), auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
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


# ---- the cases of a function from its covering arrays (briefs/check-1.35.1.ja.md section 2.1) ----
# The arrays are made by node scripts/fuzz-array.mjs (not in R) and written into the experiment as FZ_ARRAYS: per
# function (R's case name) its factors, the R names and values of its options (opts) and per seed of the spec the rows
# (a data frame of levels) and a seed for each row. fz_cover(fn, maker) runs maker(row) on every row of every seed,
# with the row's seed set; add_case called from the maker records the row's levels (factors), its seed and the seed
# of its array (set). FZ_SHRINK (empty here) is set by a file of scripts/fuzz-shrink.mjs placed between this file and
# the experiment: a list fn -> list(rows = data.frame of levels, seeds): only those functions run, on those rows (the
# candidates that put one factor of a case back to its default).
FZ_SHRINK <- list()
FZ_ROW <- NULL
FZ_SEED <- NULL
FZ_SET <- NULL
fz_cover <- function(fn, maker) {
  shrink <- FZ_SHRINK[[fn]]
  if (length(FZ_SHRINK) > 0 && is.null(shrink)) return(invisible(NULL))
  sets <- if (is.null(shrink)) FZ_ARRAYS[[fn]]$sets else list(shrink = shrink)
  if (is.null(sets)) stop("no array of ", fn, " in FZ_ARRAYS (node scripts/fuzz-array.mjs)")
  for (s in names(sets)) {
    rows <- sets[[s]]$rows
    seeds <- sets[[s]]$seeds
    for (r in seq_len(nrow(rows))) {
      FZ_ROW <<- unlist(rows[r, , drop = FALSE])
      names(FZ_ROW) <<- names(rows)
      FZ_SEED <<- seeds[r]
      FZ_SET <<- if (s == "shrink") NULL else as.integer(s)
      set.seed(seeds[r])
      maker(FZ_ROW)
    }
  }
  FZ_ROW <<- NULL
  invisible(NULL)
}
# R's options of a row: every option factor of the array at a level with a value (not "default"; not the keys the
# maker sets itself), under R's name
fz_opts <- function(fn, row) {
  o <- list()
  for (k in names(FZ_ARRAYS[[fn]]$opts)) {
    spec <- FZ_ARRAYS[[fn]]$opts[[k]]
    lev <- row[[k]]
    if (!is.null(spec$values[[lev]])) o[[spec$r]] <- spec$values[[lev]]
  }
  o
}
# whether a row has an axis factor at "yes"
fz_has <- function(row, axis) { k <- paste0("@", axis); k %in% names(row) && row[[k]] == "yes" }
# the axes of a row (the factors @axis at "yes"), and optionsCombined with two or more options
fz_axes <- function(row, opts = list(), extra = character(0)) {
  a <- sub("^@", "", names(row)[startsWith(names(row), "@") & row == "yes"])
  if (length(opts) >= 2) a <- c(a, "optionsCombined")
  unique(c(a, extra))
}

# ---- each level of each factor alone (1.35.1 P3v) ----
# fz_alone(fn, maker, seed, base): rows that differ from `base` (every option and extra factor at "default", every
# axis at "no", or the levels a named vector gives) in one factor only: each option level (error levels too) and each
# axis at "yes", so that every level and axis is met with at most one option (optionsCombined no). The rows are
# recorded as the arrays' rows (factors, seed) without an array seed (set).
fz_alone <- function(fn, maker, seed, base = character(0)) {
  fac <- FZ_ARRAYS[[fn]]$factors
  row0 <- setNames(ifelse(startsWith(fac, "@"), "no", "default"), fac)
  row0[names(base)] <- base
  levs <- function(k) {
    if (startsWith(k, "@")) return("yes")
    spec <- FZ_ARRAYS[[fn]]$opts[[k]]
    if (!is.null(spec)) return(setdiff(names(spec$values), "default"))
    setdiff(unique(unlist(lapply(FZ_ARRAYS[[fn]]$sets, function(s) s$rows[[k]]))), "default")
  }
  i <- 0
  for (k in fac) for (lev in levs(k)) {
    if (identical(unname(row0[[k]]), lev)) next
    row <- row0
    row[[k]] <- lev
    i <- i + 1
    FZ_ROW <<- row
    FZ_SEED <<- seed + i
    FZ_SET <<- NULL
    set.seed(seed + i)
    maker(row)
  }
  FZ_ROW <<- NULL
  invisible(NULL)
}
