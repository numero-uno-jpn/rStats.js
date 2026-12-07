# The fixtures of the haven readers of /io (readSav, readPor, readSas, readXpt, asFactor; 1.36.0, Issue #586):
# data sets written with haven 2.5.5 in each format, the files kept in test/fixtures/io/haven/, and what haven reads
# from them under several options in test/fixtures/io-haven.json. haven is called only through its public functions
# (black box). Run: docker run ... -v <repo>/test/fixtures:/out ... Rscript - < oracle/io-haven.R
# oracle-platform: amd64
# Written for rStats.js (no ported code).
suppressMessages({ library(haven); library(jsonlite) })
out <- "/out/io/haven"
dir.create(out, showWarnings = FALSE)

# ---- the data sets ----
set.seed(136)
basic <- data.frame(
  int = c(1, -2, 0, 123456789, NA, 7),
  dbl = c(0.1, -1e300, 1e-300, 2.5, NA, pi),
  chr = c("a", "  lead", "trail  ", "", NA, "x y"),
  day = as.Date(c("2026-12-07", "1960-01-01", "1959-12-31", "1582-10-15", NA, "2100-02-28")),
  stamp = as.POSIXct(c("2026-12-07 12:34:56.25", "1970-01-01 00:00:00", "1959-12-31 23:59:59", "2000-02-29 00:00:01",
    NA, "2038-01-19 03:14:08"), tz = "UTC"),
  clock = hms::hms(c(0, 45296.5, 86399, 3600 * 30, NA, 1)),
  stringsAsFactors = FALSE)
attr(basic$int, "label") <- "An integer"
attr(basic$chr, "label") <- "Some text"
attr(basic, "label") <- "Basic data"

labels <- data.frame(id = 1:8)
labels$yn <- labelled_spss(c(1, 2, 8, 9, NA, 3, 1, 2), labels = c(Yes = 1, No = 2, Refused = 9), na_values = c(8, 9),
  label = "Answer")
labels$rng <- labelled_spss(c(1, 50, 97, 98, 99, -1, 1e6, NA), labels = c(Low = 1, DK = 98), na_range = c(97, Inf))
labels$low <- labelled_spss(c(-5, -1, 0, 1, 2, 3, NA, -100), labels = c(Neg = -1), na_range = c(-Inf, -2))
labels$both <- labelled_spss(c(1, 2, 3, 4, 5, 6, 7, 8), na_values = 8, na_range = c(1, 2))
labels$str <- labelled_spss(c("a", "b", "x", "", "y", "a", NA, "zz"), labels = c(Alpha = "a", Missing = "x"),
  na_values = c("x", "zz"))
labels$unord <- labelled(c(3, 1, 2, 5, 4, 7, NA, 2.5), labels = c(c = 3, a = 1, same = 2, same = 4, unused = 70, half = 2.5))
labels$plain <- c(10, 20, 30, 40, 50, 60, 70, 80)

unicode <- data.frame(id = 1:4)
unicode[["名前"]] <- c("日本語", "Ünïcödé", "", "絵文字😀")
unicode$lab <- labelled(c(1, 2, 1, NA), labels = c(`はい` = 1, `いいえ` = 2), label = "回答")

long <- data.frame(id = 1:3)
long$averyveryverylongvariablename_with_more_than_32_chars_up_to_64 <- c(1, 2, 3)
long$longtext <- c(strrep("abcdefghij", 30), strrep("é", 300), "short")
# SAS names have at most 32 characters, strings 32767 bytes
long32 <- data.frame(id = 1:3)
long32$a_variable_name_of_32_characters <- c(1, 2, 3)
long32$longtext <- long$longtext

n <- 2000
many <- data.frame(i = seq_len(n), u = runif(n), k = sample(c(1, 2, 3, NA), n, TRUE),
  s = sample(c("alpha", "beta", "", "gamma delta"), n, TRUE), d = as.Date("2000-01-01") + sample(0:9000, n, TRUE))
many$k <- labelled(many$k, labels = c(one = 1, two = 2, three = 3))

empty0 <- data.frame(a = numeric(0), b = character(0), stringsAsFactors = FALSE)
one <- data.frame(a = 1.5, b = "one", stringsAsFactors = FALSE)
allna <- data.frame(a = c(NA_real_, NA_real_), b = c(NA_character_, NA_character_), stringsAsFactors = FALSE)
blankend <- data.frame(n = c(1, 2, 3), s = c("ab", "cd", ""), t = c("x", "y", ""), stringsAsFactors = FALSE)
blankend$n <- NULL

fmt_names <- c("F8.2", "DATE11", "ADATE10", "EDATE10", "JDATE7", "SDATE10", "QYR8", "MOYR8", "WKYR10", "DATETIME20",
  "YMDHMS19", "TIME8", "DTIME13", "MTIME8", "WKDAY9", "MONTH9", "COMMA9.2", "DOLLAR10.2", "PCT8.2", "E10.3", "N8")
spssfmt <- data.frame(row.names = 1:3)
for (i in seq_along(fmt_names)) {
  x <- c(13900000000, 86399.5, NA); attr(x, "format.spss") <- fmt_names[i]; spssfmt[[paste0("f", i)]] <- x
}
sas_names <- c("BEST12", "DATE9", "MMDDYY10", "DDMMYYS10", "YYMMDDN8", "E8601DA", "WEEKDATE", "DATEAMPM", "DATETIME20",
  "E8601DT", "TIME8", "HHMM", "TOD", "MONYY7", "YEAR4", "WORDDATE", "JULIAN7", "COMMA10.2", "date9", "TIME11.2")
sasfmt <- data.frame(row.names = 1:3)
for (i in seq_along(sas_names)) {
  x <- c(20000, 1.5, NA); attr(x, "format.sas") <- sas_names[i]; sasfmt[[paste0("f", i)]] <- x
}

# ---- writing ----
sets <- list(basic = basic, labels = labels, unicode = unicode, long = long, long32 = long32, many = many,
  empty0 = empty0, one = one, allna = allna, blankend = blankend, spssfmt = spssfmt, sasfmt = sasfmt)
files <- list()
put <- function(name, fn) {
  p <- file.path(out, name)
  r <- tryCatch({ suppressWarnings(fn(p)); "ok" }, error = function(e) conditionMessage(e))
  if (r == "ok") files[[length(files) + 1]] <<- name else cat("not written:", name, r, "\n")
}
for (nm in c("basic", "labels", "unicode", "long", "many", "empty0", "one", "allna", "spssfmt")) {
  d <- sets[[nm]]
  put(paste0(nm, ".sav"), function(p) write_sav(d, p))
  if (nm %in% c("basic", "labels", "many")) {
    put(paste0(nm, "-none.sav"), function(p) write_sav(d, p, compress = "none"))
    put(paste0(nm, ".zsav"), function(p) write_sav(d, p, compress = "zsav"))
  }
}
for (nm in c("basic", "many", "empty0", "one", "allna", "blankend", "sasfmt")) {
  d <- sets[[nm]]
  put(paste0(nm, "-v5.xpt"), function(p) write_xpt(d, p, version = 5, name = "DATA"))
  put(paste0(nm, "-v8.xpt"), function(p) write_xpt(d, p, version = 8, name = "DATA"))
  put(paste0(nm, ".sas7bdat"), function(p) write_sas(d, p))
}
put("long32-v8.xpt", function(p) write_xpt(long32, p, version = 8, name = "DATA"))
put("long32.sas7bdat", function(p) write_sas(long32, p))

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
optsets <- list(list(), list(skip = 2), list(n_max = 3), list(skip = 1, n_max = 2), list(skip = 99), list(n_max = 0),
  list(n_max = -1), list(skip = -1), list(n_max = 2.5))
for (f in unlist(files)) {
  fn <- if (grepl("\\.z?sav$", f)) "read_sav" else if (grepl("\\.xpt$", f)) "read_xpt" else "read_sas"
  # the options only on the small files (the large one would make the fixture large)
  for (o in if (grepl("^many", f)) list(list()) else optsets) add(f, fn, o)
  if (fn == "read_sav") add(f, fn, list(user_na = TRUE))
}
add("labels.sav", "read_sav", list(col_select = c("str", "id")))
add("basic.sav", "read_sav", list(col_select = c("day", "chr"), skip = 1, n_max = 3))
add("basic.sav", "read_sav", list(col_select = "nope"))
add("basic.sav", "read_sav", list(skip = 1.5))
add("basic.sav", "read_sav", list(encoding = "latin1"))
add("basic.sas7bdat", "read_sas", list(col_select = c("stamp", "int")))
# haven's own example files
for (ex in c("iris.sav", "iris.sas7bdat")) {
  src <- system.file("examples", ex, package = "haven")
  dst <- file.path(out, paste0("haven-", ex))
  file.copy(src, dst, overwrite = TRUE)
  add(paste0("haven-", ex), if (grepl("sav$", ex)) "read_sav" else "read_sas", list())
}
writeLines(toJSON(list(haven = as.character(packageVersion("haven")), cases = cases), auto_unbox = TRUE,
  null = "null", na = "null", digits = NA, pretty = FALSE), "/out/io-haven.json")
cat("files:", length(files), " cases:", length(cases), "\n")
