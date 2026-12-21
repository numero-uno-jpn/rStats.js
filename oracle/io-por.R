# The fixtures of readPor (1.36.0, Issue #586): what haven 2.5.5's read_por reads from the portable files that
# oracle/io-por.mjs writes (haven cannot write .por), in test/fixtures/io-por.json. Black box, as oracle/io-haven.R
# (whose reading and printing functions are repeated here). Run after `node oracle/io-por.mjs test/fixtures/io/por`:
# docker run ... -v <repo>/test/fixtures:/out ... Rscript - < oracle/io-por.R
# oracle-platform: amd64
# Written for rStats.js (no ported code).
suppressMessages({ library(haven); library(jsonlite) })
out <- "/out/io/por"
# ---- reading, and what haven gives ----
num <- function(v) ifelse(is.na(v), NA, ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v)))
column <- function(x) {
  cl <- I(class(x))
  vals <- if (is.character(x)) as.character(x) else num(as.numeric(x))
  lab <- attr(x, "labels")
  # exact = TRUE: attr() would otherwise take "labels" for "label"
  list(class = cl, values = I(vals), label = attr(x, "label", exact = TRUE),
    format = c(attr(x, "format.sas", exact = TRUE), attr(x, "format.spss", exact = TRUE)),
    labels = if (is.null(lab)) NULL else list(values = I(if (is.character(lab)) unname(lab) else num(unname(as.numeric(lab)))),
      names = I(names(lab))),
    na_values = if (is.null(attr(x, "na_values"))) NULL else
      I(if (is.character(attr(x, "na_values"))) attr(x, "na_values") else num(attr(x, "na_values"))),
    na_range = if (is.null(attr(x, "na_range"))) NULL else I(num(attr(x, "na_range"))))
}
frame <- function(df) list(names = I(names(df)), nrow = nrow(df), label = attr(df, "label", exact = TRUE),
  cols = lapply(df, column))
factors <- function(df) {
  res <- list()
  for (n in names(df)) if (!is.null(attr(df[[n]], "labels"))) for (lv in c("default", "labels", "values", "both")) {
    f <- as_factor(df[[n]], levels = lv)
    res[[length(res) + 1]] <- list(column = n, levels = lv, values = I(as.character(f)), lev = I(levels(f)))
  }
  res
}
cases <- list()
add <- function(file, fn, opts) {
  p <- file.path(out, file)
  reader <- switch(fn, read_sav = read_sav, read_por = read_por, read_sas = read_sas, read_xpt = read_xpt)
  r <- tryCatch(do.call(reader, c(list(p), opts)), error = function(e) conditionMessage(e))
  entry <- list(file = file, fn = fn, options = opts)
  if (is.character(r)) entry$error <- r else {
    entry$result <- frame(r)
    if (fn %in% c("read_sav", "read_por") && length(opts) <= 1) entry$factors <- factors(r)
  }
  cases[[length(cases) + 1]] <<- entry
}
for (f in c("basic.por", "labels.por", "empty.por", "one.por", "numbers.por")) {
  for (o in list(list(), list(user_na = TRUE), list(skip = 1, n_max = 2), list(col_select = c("s", "id")))) {
    if (!is.null(o$col_select) && f != "basic.por") next
    add(f, "read_por", o)
  }
}
writeLines(toJSON(list(haven = as.character(packageVersion("haven")), cases = cases), auto_unbox = TRUE,
  null = "null", na = "null", digits = NA, pretty = FALSE), "/out/io-por.json")
cat("cases:", length(cases), "\n")
