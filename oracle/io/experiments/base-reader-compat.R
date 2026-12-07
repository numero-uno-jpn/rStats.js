# Base R black-box experiments for rDataIO.js.
# Run with: Rscript experiments/base-reader-compat.R
# Do not inspect function bodies or package implementation sources.
# Save stdout/stderr verbatim with the environment metadata printed below.

cat("R version:", R.version.string, "\n")
cat("Platform:", R.version$platform, "\n")
cat("Locale:", Sys.getlocale(), "\n")
cat("Timezone:", Sys.timezone(), "\n")
cat("Session info:\n")
print(utils::sessionInfo())

capture_case <- function(name, expr) {
  cat("\n===== ", name, " =====\n", sep = "")
  cat("Expression: ")
  print(substitute(expr))
  captured_warnings <- character()
  result <- withCallingHandlers(
    tryCatch(
      eval(substitute(expr), envir = parent.frame()),
      error = function(e) structure(
        list(message = conditionMessage(e), class = class(e)),
        class = "experiment_error"
      )
    ),
    warning = function(w) {
      captured_warnings <<- c(captured_warnings, conditionMessage(w))
      invokeRestart("muffleWarning")
    }
  )
  if (length(captured_warnings)) {
    cat("Warnings:\n")
    dput(captured_warnings)
  }
  cat("Result:\n")
  dput(result)
  invisible(result)
}

capture_case(
  "automatic row names when data rows are wider than the header",
  utils::read.csv(
    text = "value\nr1,10\nr2,20",
    stringsAsFactors = FALSE,
    check.names = FALSE
  )
)

capture_case(
  "ordinary rectangular CSV with no row names",
  utils::read.csv(
    text = "id,value\nr1,10\nr2,20",
    stringsAsFactors = FALSE,
    check.names = FALSE
  )
)

capture_case(
  "explicit column classes including a skipped column",
  utils::read.csv(
    text = "id,age,active,note\n001,42,TRUE,keep\n002,NA,FALSE,drop",
    colClasses = c("character", "integer", "logical", "NULL"),
    stringsAsFactors = FALSE,
    check.names = FALSE
  )
)

capture_case(
  "custom na.strings and character conversion",
  utils::read.csv(
    text = "value\nNA\n  NULL  ",
    na.strings = "NULL",
    colClasses = "character",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "empty character field when empty string is not configured as NA",
  utils::read.csv(
    text = 'value\n""',
    na.strings = "NA",
    colClasses = "character",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "short row with fill enabled and custom na.strings",
  utils::read.csv(
    text = "a,b\nx",
    fill = TRUE,
    na.strings = "NA",
    colClasses = c("character", "character"),
    stringsAsFactors = FALSE
  )
)

capture_case(
  "decimal comma with semicolon separator",
  utils::read.csv2(
    text = "value;label\n1,25;a\n2,5;b",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "comment marker outside quoted fields",
  utils::read.csv(
    text = 'a,b\n1,2 # tail\n3,"x#y"',
    comment.char = "#",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "whitespace around character fields",
  utils::read.table(
    text = 'value\n"  padded  "\n  plain  ',
    header = TRUE,
    colClasses = "character",
    stringsAsFactors = FALSE
  )
)


capture_case(
  "empty unquoted character cell in a delimited record",
  utils::read.csv(
    text = "a,b\n,keep",
    colClasses = c("character", "character"),
    na.strings = "NA",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "empty quoted character cell in a delimited record",
  utils::read.csv(
    text = 'a,b\n"",keep',
    colClasses = c("character", "character"),
    na.strings = "NA",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "empty character cell explicitly included in na.strings",
  utils::read.csv(
    text = "a,b\n,keep",
    colClasses = c("character", "character"),
    na.strings = c("NA", ""),
    stringsAsFactors = FALSE
  )
)

capture_case(
  "short row padded into a character column with default na.strings",
  utils::read.csv(
    text = "a,b\nx",
    fill = TRUE,
    colClasses = c("character", "character"),
    stringsAsFactors = FALSE
  )
)

capture_case(
  "short row padded into an integer column",
  utils::read.csv(
    text = "a,b\n1",
    fill = TRUE,
    colClasses = c("integer", "integer"),
    stringsAsFactors = FALSE
  )
)

capture_case(
  "custom NA token with unquoted surrounding spaces and strip.white false",
  utils::read.csv(
    text = "value\n  NULL  ",
    na.strings = "NULL",
    colClasses = "character",
    strip.white = FALSE,
    stringsAsFactors = FALSE
  )
)

capture_case(
  "custom NA token with unquoted surrounding spaces and strip.white true",
  utils::read.csv(
    text = "value\n  NULL  ",
    na.strings = "NULL",
    colClasses = "character",
    strip.white = TRUE,
    stringsAsFactors = FALSE
  )
)

capture_case(
  "quoted custom NA token with strip.white true",
  utils::read.csv(
    text = 'value\n"  NULL  "',
    na.strings = "NULL",
    colClasses = "character",
    strip.white = TRUE,
    stringsAsFactors = FALSE
  )
)

capture_case(
  "quoted empty record with blank.lines.skip false",
  utils::read.csv(
    text = 'value\n""\nkeep',
    na.strings = "NA",
    colClasses = "character",
    blank.lines.skip = FALSE,
    stringsAsFactors = FALSE
  )
)

capture_case(
  "unquoted blank physical line with blank.lines.skip false",
  utils::read.csv(
    text = "value\n\nkeep",
    na.strings = "NA",
    colClasses = "character",
    blank.lines.skip = FALSE,
    stringsAsFactors = FALSE
  )
)


capture_case(
  "automatic inference: blank cell alongside numeric values",
  utils::read.csv(
    text = "a,b\n1,\n2,3",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "automatic inference: blank cell alongside character values",
  utils::read.csv(
    text = "a,b\nx,\ny,z",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "automatic inference: a column containing only blank cells",
  utils::read.csv(
    text = "a,b\n,one\n,two",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "automatic inference: a column containing only NA tokens",
  utils::read.csv(
    text = "a,b\nNA,one\nNA,two",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "explicit logical conversion accepts T and F",
  utils::read.csv(
    text = "value\nT\nF\nTRUE\nFALSE",
    colClasses = "logical",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "explicit numeric conversion accepts special numeric tokens",
  utils::read.csv(
    text = "value\nInf\n-Infinity\nNaN\n1e3",
    colClasses = "numeric",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "explicit integer conversion at and beyond 32-bit range",
  utils::read.csv(
    text = "value\n2147483647\n2147483648",
    colClasses = "integer",
    stringsAsFactors = FALSE
  )
)


capture_case(
  "explicit integer class with decimal notation",
  utils::read.csv(
    text = "value\n1.0",
    colClasses = "integer",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "explicit integer class with scientific notation",
  utils::read.csv(
    text = "value\n1e3",
    colClasses = "integer",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "explicit integer class with signed integer tokens",
  utils::read.csv(
    text = "value\n+1\n-2",
    colClasses = "integer",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "explicit logical class with numeric zero and one",
  utils::read.csv(
    text = "value\n0\n1",
    colClasses = "logical",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "automatic logical inference from T and F",
  utils::read.csv(
    text = "value\nT\nF",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "automatic numeric inference from Inf, -Infinity, and NaN",
  utils::read.csv(
    text = "value\nInf\n-Infinity\nNaN",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "R column class vector recycling",
  utils::read.csv(
    text = "a,b,c\n001,2,003\n004,5,006",
    colClasses = c("character", "numeric"),
    stringsAsFactors = FALSE
  )
)


capture_case(
  "header name repair with check.names true",
  utils::read.csv(
    text = "First Name,2nd,a-b,a.b\nx,1,2,3",
    check.names = TRUE,
    stringsAsFactors = FALSE
  )
)

capture_case(
  "header names retained with check.names false",
  utils::read.csv(
    text = "First Name,2nd,a-b,a.b\nx,1,2,3",
    check.names = FALSE,
    stringsAsFactors = FALSE
  )
)

capture_case(
  "empty and duplicate header names with check.names true",
  utils::read.csv(
    text = ",a,a\nx,1,2",
    check.names = TRUE,
    stringsAsFactors = FALSE
  )
)

capture_case(
  "empty and duplicate header names with check.names false",
  utils::read.csv(
    text = ",a,a\nx,1,2",
    check.names = FALSE,
    stringsAsFactors = FALSE
  )
)

capture_case(
  "automatic row names when data record widths are inconsistent",
  utils::read.csv(
    text = "a,b\nr1,1,extra\nr2,2",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "column classes when automatic row names are present",
  utils::read.csv(
    text = "value\nr1,10\nr2,20",
    colClasses = c("character", "integer"),
    stringsAsFactors = FALSE
  )
)

capture_case(
  "named column classes by header name",
  utils::read.csv(
    text = "id,value\n001,10\n002,20",
    colClasses = c(value = "numeric", id = "character"),
    stringsAsFactors = FALSE
  )
)


capture_case(
  "make.names collision between repaired and already-valid names",
  base::make.names(c("a-b", "a.b"), unique = TRUE)
)

capture_case(
  "make.names collision between two repaired names",
  base::make.names(c("a and b", "a-and-b"), unique = TRUE)
)

capture_case(
  "Unicode Japanese header names with check.names true",
  utils::read.csv(
    text = "名前,年齢\n太郎,42",
    check.names = TRUE,
    stringsAsFactors = FALSE
  )
)

capture_case(
  "reserved-word header names with check.names true",
  utils::read.csv(
    text = "if,TRUE,NA,NA_real_\n1,2,3,4",
    check.names = TRUE,
    stringsAsFactors = FALSE
  )
)


capture_case(
  "read.delim defaults to tab separation and single/double quoting",
  utils::read.delim(
    text = "id\tvalue\n1\t'hello world'\n2\t\"quoted\"",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "read.csv2 defaults to semicolon separation and decimal comma",
  utils::read.csv2(
    text = "value;label\n1,25;a\n2,5;b",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "read.csv2 keeps commas inside quoted character fields",
  utils::read.csv2(
    text = "value;label\n1,25;\"hello, world\"",
    stringsAsFactors = FALSE
  )
)


capture_case(
  "read.delim2 defaults to tab separation and decimal comma",
  utils::read.delim2(
    text = "value\tlabel\n1,25\ta\n2,5\tb",
    stringsAsFactors = FALSE
  )
)

capture_case(
  "read.delim2 preserves commas in quoted character fields",
  utils::read.delim2(
    text = "value\tlabel\n1,25\t\"hello, world\"",
    stringsAsFactors = FALSE
  )
)


read_lines_from_text <- function(value, ...) {
  con <- textConnection(value)
  on.exit(close(con))
  readLines(con, ...)
}

capture_case(
  "scan defaults to numeric values and NA strings",
  base::scan(text = "1 2 NA", quiet = TRUE)
)

capture_case(
  "scan explicit logical conversion accepts T and F",
  base::scan(text = "T F TRUE FALSE", what = logical(), quiet = TRUE)
)

capture_case(
  "scan explicit integer conversion with signed and out-of-range values",
  base::scan(text = "+1 -2 2147483648", what = integer(), quiet = TRUE)
)

capture_case(
  "scan character conversion preserves empty fields unless configured NA",
  base::scan(text = "alpha,,NA", sep = ",", what = character(), na.strings = "NA", quiet = TRUE)
)

capture_case(
  "scan strips comments outside quoted character fields",
  base::scan(text = 'one "two # words" three # tail', what = character(), comment.char = "#", quiet = TRUE)
)

capture_case(
  "scan whitespace does not treat form feed or vertical tab as separators",
  base::scan(text = "one\ftwo\vthree", what = character(), quiet = TRUE)
)

capture_case(
  "readLines limits the number of lines",
  read_lines_from_text("one\ntwo\nthree", n = 2, warn = FALSE)
)

capture_case(
  "readLines warns about an incomplete final line",
  read_lines_from_text("one\ntwo", warn = TRUE)
)

capture_case(
  "readLines skips embedded NUL when requested",
  readLines(rawConnection(as.raw(c(65, 0, 66, 10))), skipNul = TRUE, warn = FALSE)
)

cat("\n===== END OF EXPERIMENTS =====\n")
