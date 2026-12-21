# The fixtures of readDta (/io, 1.37.0): Stata files written with haven 2.5.5 (write_dta versions 8 to 15: the formats
# 113, 114, 115, 117, 118 and 119) and foreign 0.8.92 (write.dta versions 6, 7, 8, 10: 108, 110, 113, 114), kept in
# test/fixtures/io/dta/haven/, and the files of oracle/io-dta.mjs (test/fixtures/io/dta/synth/: every format from 104 to
# 121, both byte orders, the storage types haven does not write); what haven's read_dta gives for each under several
# options, with the letters of the tagged missing values and as_factor's levels, in test/fixtures/io-dta.json.
# haven and foreign are called only through their public functions (black box).
#   node oracle/io-dta.mjs test/fixtures/io/dta/synth && npm run oracle -- io-dta
# oracle-platform: amd64
# Written for rStats.js (no ported code).
suppressMessages({ library(haven); library(foreign); library(jsonlite) })
out <- "/out/io/dta/haven"
dir.create(out, showWarnings = FALSE, recursive = TRUE)
synth <- "/out/io/dta/synth"

# ---- the data sets ----
set.seed(137)
basic <- data.frame(id = 1:6)
basic$num <- c(1.5, -2, NA, 1e300, 0, -1.25e-300)
basic$whole <- c(1L, -2147483647L, NA, 2147483620L, 0L, 7L)
basic$chr <- c("a", " lead", "trail  ", "", NA, "x y")
basic$day <- as.Date(c("2026-12-08", "1960-01-01", "1959-12-31", NA, "1900-03-01", "2100-02-28"))
basic$stamp <- as.POSIXct(c("2026-12-08 12:34:56.789", "1960-01-01 00:00:00", "1959-12-31 23:59:59", NA,
  "1970-01-01 00:00:00", "2038-01-19 03:14:08"), tz = "UTC")
basic$lab <- labelled(c(1, 2, tagged_na("a"), tagged_na("z"), NA, 9), labels = c(Yes = 1, No = 2,
  Refused = tagged_na("a"), Unused = 5), label = "Answer")
attr(basic$num, "label") <- "A number"
attr(basic$chr, "label") <- "Some text"
attr(basic, "label") <- "Basic data"

tags <- data.frame(id = 1:7)
tags$xa <- labelled(c(3, 1, tagged_na("c"), tagged_na("a"), NA, tagged_na("b"), 2),
  labels = c(Three = 3, Cmiss = tagged_na("c"), One = 1, Amiss = tagged_na("a"), Unused = 9, Bmiss = tagged_na("b")))
tags$yb <- labelled(c(tagged_na("d"), tagged_na("a"), 5, 5, NA, 1, tagged_na("a")), labels = c(Am = tagged_na("a"), Five = 5))
tags$zc <- labelled(c(1, tagged_na("a"), tagged_na("a"), 1, 1, 1, 1), labels = c(Same = 1, Same = tagged_na("a")))

dates <- data.frame(id = 1:6)
fmts <- c("%td", "%tc", "%tC", "%tw", "%tm", "%tq", "%th", "%ty", "%tb", "%d", "%-td", "%tdD_m_Y", "%tcHH:MM", "%-tc",
  "%tdCCYY-NN-DD", "%9.2f")
vals <- c(0, 1, -1, 23716, 1579598146120, NA)
for (i in seq_along(fmts)) { col <- vals; attr(col, "format.stata") <- fmts[i]; dates[[paste0("v", i)]] <- col }

long <- data.frame(ss = c(strrep("x", 2045), strrep("y", 2046), "", "z"), tt = c(strrep("a", 300), "b", "", NA),
  stringsAsFactors = FALSE)
japanese <- data.frame(ss = c("日本語", "café", "plain"), n = 1:3, stringsAsFactors = FALSE)
names(japanese)[2] <- "番号"
attr(japanese$ss, "label") <- "ラベル"
japanese$kk <- labelled(c(1, 2, 1), labels = c("はい" = 1, "いいえ" = 2))

many <- data.frame(id = 1:300, uu = runif(300), gg = sample(c("p", "q", "r"), 300, TRUE), stringsAsFactors = FALSE)
many$uu[sample(300, 20)] <- NA
many$kk <- labelled(sample(1:4, 300, TRUE), labels = c(A = 1, B = 2, C = 3))
empty0 <- basic[0, ]
one <- basic[1, ]

files <- list()
put <- function(name, writer) {
  p <- file.path(out, name)
  r <- tryCatch({ writer(p); "ok" }, error = function(e) conditionMessage(e))
  if (r == "ok") files[[length(files) + 1]] <<- name else cat("not written:", name, r, "\n")
}
for (v in c(8, 10, 12, 13, 14, 15)) {
  for (nm in c("basic", "tags", "dates", "many", "empty0", "one")) {
    d <- get(nm)
    put(sprintf("%s-v%d.dta", nm, v), function(p) write_dta(d, p, version = v))
  }
  if (v >= 13) put(sprintf("long-v%d.dta", v), function(p) write_dta(long, p, version = v))
  # (names beyond ASCII from version 14 on, as Stata 14)
  jp <- japanese
  if (v < 14) names(jp)[2] <- "nn"
  put(sprintf("japanese-v%d.dta", v), function(p) write_dta(jp, p, version = v))
}
old <- data.frame(id = 1:4, xx = c(1.5, NA, -3, 2), ss = c("ab", "x", "c", "dd"), stringsAsFactors = FALSE)
old$ff <- factor(c("lo", "hi", "lo", NA), levels = c("lo", "hi"))
old$ii <- c(1L, NA, 3L, -4L)
attr(old, "datalabel") <- "Old data"
for (v in c(6, 7, 8, 10)) put(sprintf("foreign-v%d.dta", v), function(p) write.dta(old, p, version = v))

# ---- reading, and what haven gives ----
num <- function(v) ifelse(is.na(v), NA, ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v)))
column <- function(x) {
  cl <- I(class(x))
  vals <- if (is.character(x)) as.character(x) else num(as.numeric(x))
  tg <- if (is.numeric(x)) na_tag(x) else NULL
  lab <- attr(x, "labels")
  list(class = cl, values = I(vals), tags = if (!is.null(tg) && any(!is.na(tg))) I(tg) else NULL,
    label = attr(x, "label", exact = TRUE), format = attr(x, "format.stata", exact = TRUE),
    labels = if (is.null(lab)) NULL else list(values = I(num(unname(as.numeric(lab)))), tags = I(na_tag(unname(lab))),
      names = I(names(lab))))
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
add <- function(dir, file, opts) {
  p <- file.path(if (dir == "haven") out else synth, file)
  r <- tryCatch(do.call(read_dta, c(list(p), opts)), error = function(e) conditionMessage(e))
  entry <- list(dir = dir, file = file, options = opts)
  if (is.character(r)) entry$error <- r else {
    entry$result <- frame(r)
    if (length(opts) == 0 || identical(names(opts), "encoding")) entry$factors <- factors(r)
  }
  cases[[length(cases) + 1]] <<- entry
}
optsets <- list(list(), list(skip = 2), list(n_max = 3), list(skip = 1, n_max = 2), list(skip = 99), list(n_max = 0),
  list(n_max = -1), list(skip = -1), list(n_max = 2.5))
for (f in unlist(files)) {
  for (o in if (grepl("^(many|long)", f)) list(list()) else optsets) add("haven", f, o)
  if (grepl("japanese", f)) add("haven", f, list(encoding = "UTF-8"))
}
add("haven", "basic-v14.dta", list(col_select = c("stamp", "id")))
add("haven", "basic-v14.dta", list(col_select = c("day", "chr"), skip = 1, n_max = 3))
add("haven", "basic-v14.dta", list(col_select = "nope"))
add("haven", "basic-v14.dta", list(skip = 1.5))
for (f in sort(list.files(synth, pattern = "\\.dta$"))) add("synth", f, list())
writeLines(toJSON(list(haven = as.character(packageVersion("haven")), foreign = as.character(packageVersion("foreign")),
  cases = cases), auto_unbox = TRUE, null = "null", na = "null", digits = NA, pretty = FALSE), "/out/io-dta.json")
cat("files:", length(files), " cases:", length(cases), "\n")
