# io136 probe 2: which SAS formats haven 2.5.5 reads as Date, POSIXct or hms. The names are SAS's documented date,
# time and date-time formats (and some numeric ones), each bare, with a width, with a width and decimals, and in lower
# case; written with write_xpt (version 8) and write_sas, read back. Written for rStats.js (no ported code).
suppressMessages(library(haven))
fmts <- c("DATE", "DAY", "DDMMYY", "DDMMYYB", "DDMMYYC", "DDMMYYD", "DDMMYYN", "DDMMYYP", "DDMMYYS", "DOWNAME",
  "DTDATE", "DTMONYY", "DTWKDATX", "DTYEAR", "DTYYQC", "E8601DA", "E8601DN", "E8601DT", "E8601DZ", "E8601LZ",
  "E8601TM", "E8601TZ", "B8601DA", "B8601DN", "B8601DT", "B8601DZ", "B8601LZ", "B8601TM", "B8601TZ", "IS8601DA",
  "IS8601DT", "IS8601TM", "HHMM", "HOUR", "JULDAY", "JULIAN", "MMDDYY", "MMDDYYB", "MMDDYYC", "MMDDYYD", "MMDDYYN",
  "MMDDYYP", "MMDDYYS", "MMSS", "MMYY", "MMYYC", "MONNAME", "MONTH", "MONYY", "NENGO", "NLDATE", "NLDATM", "NLTIME",
  "PDJULG", "PDJULI", "QTR", "QTRR", "TIME", "TIMEAMPM", "TOD", "WEEKDATE", "WEEKDATX", "WEEKDAY", "WEEKU", "WEEKV",
  "WEEKW", "WORDDATE", "WORDDATX", "YEAR", "YYMM", "YYMMC", "YYMMDD", "YYMMDDB", "YYMMDDC", "YYMMDDD", "YYMMDDN",
  "YYMMDDP", "YYMMDDS", "YYMON", "YYQ", "YYQC", "YYQR", "DATETIME", "DATEAMPM", "MINGUO", "EURDFDE", "EURDFDT",
  "BEST", "COMMA", "DOLLAR", "PERCENT", "Z", "F", "E")
variants <- function(f) c(f, paste0(f, "10"), paste0(f, "22.3"), tolower(f))
cls <- function(x) { k <- class(x)[1]; if (k %in% c("numeric", "Date", "POSIXct", "hms")) k else paste(class(x), collapse = "/") }
w <- c(20000, 1.5, NA)
for (kind in c("xpt8", "sas7bdat")) {
  cat("==", kind, "\n")
  for (f in fmts) {
    row <- character(0)
    for (g in variants(f)) {
      x <- w; attr(x, "format.sas") <- g
      p <- tempfile()
      r <- tryCatch({
        if (kind == "xpt8") { write_xpt(data.frame(x = x), p, version = 8, name = "T"); read_xpt(p)$x }
        else { suppressWarnings(write_sas(data.frame(x = x), p)); read_sas(p)$x } },
        error = function(e) paste("ERROR", conditionMessage(e)))
      row <- c(row, if (is.character(r)) "ERR" else paste0(cls(r), "[", attr(r, "format.sas"), "]"))
    }
    cat(sprintf("%-10s %s\n", f, paste(row, collapse = "  ")))
  }
}
cat("== SPSS MTIME and fractional days\n")
for (f in c("MTIME8", "DATE11", "DATETIME23.2")) {
  x <- c(86400 * 1.25, 0.5, NA); attr(x, "format.spss") <- f
  p <- tempfile()
  r <- tryCatch({ write_sav(data.frame(x = x), p); read_sav(p)$x }, error = function(e) paste("ERROR", conditionMessage(e)))
  if (is.character(r)) cat(f, r, "\n") else cat(f, cls(r), format(as.numeric(r), digits = 17), "\n")
}
