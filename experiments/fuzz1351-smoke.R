# 1.35.1 fuzz1351-smoke: a small example of an experiment on experiments/fuzz1351-lib.R (run as one script with it:
# cat experiments/fuzz1351-lib.R experiments/fuzz1351-smoke.R | Rscript --vanilla -). Each function's cases are the
# rows of a covering array of its factors (its options and some input axes; every pair of levels in some row, and the
# triples of a group) made by fz_cover, which records the check ca_missing (the tuples no row has: 0) under "check". The factor names and levels are those of
# briefs/check-1.35.1/factors/tests.json (scripts/fuzz-coverage.mjs counts the same pairs). Public calls only.
set.seed(1351900)

# the level of a numeric option as a value (the classes of scripts/fuzz-factors.mjs)
MU <- c("<0" = -1, "0" = 0, "(0,1)" = 0.5, ">=1" = 2)
LEVEL <- c("<0.9" = 0.5, "0.9..0.98" = 0.9, ">=0.98" = 0.99)
lgl <- function(v) v == "true"
# the axes of a row (the factors named @axis at "yes"), and optionsCombined with two or more options
row_axes <- function(row, opts) {
  a <- sub("^@", "", names(row)[startsWith(names(row), "@") & row == "yes"])
  if (length(opts) >= 2) a <- c(a, "optionsCombined")
  a
}
# the two samples of a row: drawn first, then given the row's axes (so that putting an axis back to "no" leaves the
# draws as they were)
sample_for <- function(row) {
  n <- if (row[["@smallN"]] == "yes") size_of("small") else size_of("normal")
  x <- draw(n, "normal")
  y <- draw(n, "normal") + 0.5
  axes <- intersect(c("ties", "na", "outlier"), sub("^@", "", names(row)[row == "yes"]))
  list(x = with_axes(x, axes), y = with_axes(y, axes))
}
# an outlier needs 5 or more values to count as one (the axis rule of scripts/fuzz-coverage.mjs)
NO_SMALL_OUTLIER <- list(c("@smallN" = "yes", "@outlier" = "yes"))
AXES4 <- list("@na" = c("no", "yes"), "@ties" = c("no", "yes"), "@outlier" = c("no", "yes"), "@smallN" = c("no", "yes"))

# ---- t.test: the five options and four axes, pairs; alternative and confLevel as a group (triples) ----
fz_cover("t.test", c(list(
  alternative = c("default", "two.sided", "less", "greater"),
  mu = c("default", names(MU)),
  paired = c("default", "true", "false"),
  varEqual = c("default", "true", "false"),
  confLevel = c("default", names(LEVEL))), AXES4),
  groups = list(c("alternative", "confLevel")), forbidden = NO_SMALL_OUTLIER,
  maker = function(row, seed) {
    o <- list()
    if (row[["alternative"]] != "default") o$alternative <- row[["alternative"]]
    if (row[["mu"]] != "default") o$mu <- MU[[row[["mu"]]]]
    if (row[["paired"]] != "default") o$paired <- lgl(row[["paired"]])
    if (row[["varEqual"]] != "default") o$var.equal <- lgl(row[["varEqual"]])
    if (row[["confLevel"]] != "default") o$conf.level <- LEVEL[[row[["confLevel"]]]]
    d <- sample_for(row)
    add_case("t.test", list(x = num(d$x), y = num(d$y)), o, run(ht(do.call(function(...) t.test(...), c(list(d$x, d$y), o)))),
      row_axes(row, o), row, seed)
  })

# ---- wilcox.test: its options and the same axes, pairs ----
fz_cover("wilcox.test", c(list(
  alternative = c("default", "two.sided", "less", "greater"),
  exact = c("default", "true", "false"),
  correct = c("default", "true", "false"),
  confInt = c("default", "true", "false"),
  paired = c("default", "true", "false")), AXES4),
  forbidden = NO_SMALL_OUTLIER,
  maker = function(row, seed) {
    o <- list()
    if (row[["alternative"]] != "default") o$alternative <- row[["alternative"]]
    for (k in c("exact", "correct", "paired")) if (row[[k]] != "default") o[[k]] <- lgl(row[[k]])
    if (row[["confInt"]] != "default") o$conf.int <- lgl(row[["confInt"]])
    d <- sample_for(row)
    add_case("wilcox.test", list(x = num(d$x), y = num(d$y)), o,
      run(ht(do.call(function(...) wilcox.test(...), c(list(d$x, d$y), o)))), row_axes(row, o), row, seed)
  })

emit()
