# The fixtures of readXlsx and excelSheets (1.36.0, Issue #586): what readxl 1.6.0 reads from the workbooks that
# oracle/io-xlsx.mjs writes (the image has no package that writes .xlsx) and from readxl's own example workbooks, under
# the options, in test/fixtures/io-readxl.json: names, column types, values, warnings. readxl is called only through
# its public functions (black box). Run after `node oracle/io-xlsx.mjs test/fixtures/io/xlsx`:
# docker run ... -v <repo>/test/fixtures:/out ... Rscript - < oracle/io-readxl.R
# oracle-platform: amd64
# Written for rStats.js (no ported code).
suppressMessages({ library(readxl); library(jsonlite) })
dir <- "/out/io/xlsx"
num <- function(v) ifelse(is.na(v), NA, ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v)))
value <- function(x) {
  if (inherits(x, "POSIXct")) list(class = "POSIXct", values = I(num(as.numeric(x))))
  else if (is.logical(x)) list(class = "logical", values = I(x))
  else if (is.numeric(x)) list(class = "numeric", values = I(num(x)))
  else if (is.character(x)) list(class = "character", values = I(x))
  else if (is.list(x)) list(class = "list", values = I(lapply(x, function(e) {
    if (length(e) == 1 && is.na(e) && is.logical(e)) list(class = "logical", value = NA)
    else if (inherits(e, "POSIXct")) list(class = "POSIXct", value = num(as.numeric(e)))
    else if (is.logical(e)) list(class = "logical", value = e)
    else if (is.numeric(e)) list(class = "numeric", value = num(e))
    else list(class = "character", value = e)
  })))
  else list(class = class(x)[1], values = NULL)
}
cases <- list()
add <- function(file, opts) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(do.call(read_excel, c(list(file.path(dir, file)), opts)),
      error = function(e) paste("ERROR", conditionMessage(e))),
    warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") },
    message = function(m) invokeRestart("muffleMessage"))
  entry <- list(file = file, options = opts, warnings = I(w))
  if (is.character(r) && length(r) == 1) entry$error <- r
  else entry$result <- list(names = I(names(r)), nrow = nrow(r), cols = I(unname(lapply(r, value))))
  cases[[length(cases) + 1]] <<- entry
}
sheetsOf <- list()
for (f in c("types.xlsx", "date1904.xlsx", "names.xlsx", "layout.xlsx", "sheets.xlsx", "guess.xlsx", "guess2.xlsx",
            "na.xlsx", "serials.xlsx", "stored.xlsx")) {
  sheetsOf[[f]] <- I(excel_sheets(file.path(dir, f)))
  for (o in list(list(), list(col_types = "text"), list(col_types = "list"), list(col_types = "numeric"),
                 list(col_types = "date"), list(col_types = "logical"), list(col_names = FALSE),
                 list(skip = 1), list(n_max = 1), list(n_max = 0), list(trim_ws = FALSE), list(guess_max = 2))) {
    if (f == "guess.xlsx" && !(length(o) == 0 || !is.null(o$guess_max))) next
    add(f, o)
  }
}
add("types.xlsx", list(na = c("", "NA", "x")))
add("na.xlsx", list(na = c("0", "1.5", "TRUE", "1")))
add("na.xlsx", list(na = character(0)))
add("na.xlsx", list(na = "1"))
add("na.xlsx", list(na = "TRUE"))
add("na.xlsx", list(na = "100000"))
add("serials.xlsx", list(col_types = c("date", "numeric", "numeric")))
add("serials.xlsx", list(col_types = c("logical", "logical", "logical")))
add("types.xlsx", list(col_types = c("numeric", "text", "logical", "date", "date", "date", "list", "skip", "guess", "text")))
add("types.xlsx", list(col_types = c("skip", "guess")))
add("types.xlsx", list(range = "B2:D4"))
add("types.xlsx", list(range = "B2:D4", col_names = FALSE))
add("types.xlsx", list(range = "A1:L3"))
add("types.xlsx", list(skip = 2, col_names = FALSE, n_max = 2))
add("names.xlsx", list(col_names = letters[1:8]))
add("names.xlsx", list(col_names = letters[1:3]))
add("layout.xlsx", list(skip = 3))
add("layout.xlsx", list(skip = 99))
add("layout.xlsx", list(range = "B3:E6"))
add("layout.xlsx", list(range = "A1:C4"))
add("layout.xlsx", list(range = "C5:D5"))
add("sheets.xlsx", list(sheet = 2))
add("sheets.xlsx", list(sheet = "日本語"))
add("sheets.xlsx", list(sheet = "empty"))
add("sheets.xlsx", list(sheet = "empty", col_names = FALSE))
add("sheets.xlsx", list(range = "second sheet!A1:B2"))
add("sheets.xlsx", list(sheet = 9))
add("sheets.xlsx", list(sheet = "nope"))
add("guess.xlsx", list(guess_max = 2000))
add("guess.xlsx", list(n_max = 10))
add("guess.xlsx", list(n_max = 3, guess_max = 1))
# readxl's own example workbooks
for (ex in c("datasets.xlsx", "deaths.xlsx", "type-me.xlsx", "clippy.xlsx", "geometry.xlsx")) {
  file.copy(system.file("extdata", ex, package = "readxl"), file.path(dir, paste0("readxl-", ex)), overwrite = TRUE)
  f <- paste0("readxl-", ex)
  sheetsOf[[f]] <- I(excel_sheets(file.path(dir, f)))
  for (sh in excel_sheets(file.path(dir, f))) add(f, list(sheet = sh))
}
add("readxl-deaths.xlsx", list(range = "arts!A5:F15"))
add("readxl-deaths.xlsx", list(sheet = "other", range = cell_rows(5:15)))
writeLines(toJSON(list(readxl = as.character(packageVersion("readxl")), sheets = sheetsOf, cases = cases),
  auto_unbox = TRUE, null = "null", na = "null", digits = NA, pretty = FALSE), "/out/io-readxl.json")
cat("cases:", length(cases), "\n")
