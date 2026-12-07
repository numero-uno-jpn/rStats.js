# io136 probe 1: how haven 2.5.5 turns a numeric column's format into a class when reading SPSS (.sav) and SAS
# transport (.xpt) files. Black box: write a plain double with a format attribute, read it back, print the class,
# the attributes and the numbers. Written for rStats.js (no ported code).
suppressMessages(library(haven))
show <- function(tag, x) {
  cat(sprintf("%-22s class=%-28s num=%s fmt=%s\n", tag, paste(class(x), collapse = "/"),
    paste(format(as.numeric(x), digits = 15), collapse = ","),
    paste(c(attr(x, "format.spss"), attr(x, "format.sas")), collapse = "|")))
}
v <- c(13900000000, 86399.5, NA)
cat("== SPSS: format.spss on a double, write_sav, read_sav\n")
for (f in c("F8.2", "DATE11", "ADATE10", "EDATE10", "JDATE7", "SDATE10", "QYR8", "MOYR8", "WKYR10", "DATETIME20",
            "YMDHMS19", "TIME8", "DTIME13", "WKDAY9", "MONTH9", "DOLLAR10.2", "PCT8.2", "COMMA10.2", "E10.3", "N8")) {
  x <- v; attr(x, "format.spss") <- f
  p <- tempfile(fileext = ".sav")
  r <- tryCatch({ write_sav(data.frame(x = x), p); read_sav(p)$x }, error = function(e) conditionMessage(e))
  if (is.character(r)) cat(sprintf("%-22s ERROR %s\n", f, r)) else show(f, r)
}
cat("== SAS transport: format.sas on a double, write_xpt (version 5 and 8), read_xpt\n")
w <- c(20000, 1.5, NA)
for (ver in c(5, 8)) for (f in c("BEST12", "DATE9", "DATE", "MMDDYY10", "DDMMYY10", "YYMMDD10", "E8601DA", "B8601DA",
            "MONYY7", "YEAR4", "WEEKDATE", "WORDDATE", "JULIAN7", "DATETIME20", "E8601DT", "DATEAMPM", "TIME8",
            "HHMM", "TOD", "COMMA10", "DOLLAR10")) {
  x <- w; attr(x, "format.sas") <- f
  p <- tempfile(fileext = ".xpt")
  r <- tryCatch({ write_xpt(data.frame(x = x), p, version = ver); read_xpt(p)$x }, error = function(e) conditionMessage(e))
  tag <- paste0("v", ver, " ", f)
  if (is.character(r)) cat(sprintf("%-22s ERROR %s\n", tag, r)) else show(tag, r)
}
cat("== R classes written and read back\n")
d <- data.frame(d = as.Date(c("2026-12-07", "1960-01-01", NA)),
  t = as.POSIXct(c("2026-12-07 12:34:56.5", "1970-01-01 00:00:00", NA), tz = "UTC"),
  h = hms::hms(c(45296.5, 0, NA)))
for (fmt in c("sav", "xpt5", "xpt8", "sas7bdat")) {
  p <- tempfile()
  r <- tryCatch({
    if (fmt == "sav") { write_sav(d, p); read_sav(p) }
    else if (fmt == "xpt5") { write_xpt(d, p, version = 5); read_xpt(p) }
    else if (fmt == "xpt8") { write_xpt(d, p, version = 8); read_xpt(p) }
    else { suppressWarnings(write_sas(d, p)); read_sas(p) } }, error = function(e) conditionMessage(e))
  if (is.character(r)) { cat(fmt, "ERROR", r, "\n"); next }
  for (n in names(r)) show(paste(fmt, n), r[[n]])
}
