# dta137 probe 1: what haven 2.5.5 gives back from the Stata files it writes (versions 8 to 15) and from those foreign
# writes (versions 6, 7, 8, 10): the release byte or tag, the classes and attributes of each column (labels, tagged
# missing values, formats, dates), as_factor with tagged NA labels, and the reading options. Black box: files written
# by the packages, read back, the results printed. Written for rStats.js (no ported code).
suppressMessages({ library(haven); library(foreign) })
pr <- function(tag, x) {
  a <- attributes(x)
  vals <- if (is.numeric(x)) {
    ifelse(is.na(x), ifelse(is.na(na_tag(x)), "NA", paste0("NA(", na_tag(x), ")")), format(as.vector(x), digits = 17))
  } else ifelse(is.na(x), "NA", paste0("'", as.vector(x), "'"))
  cat(sprintf("%-24s class=%s typeof=%s values=%s\n", tag, paste(class(x), collapse = "/"), typeof(x),
    paste(vals, collapse = ",")))
  for (n in setdiff(names(a), c("class"))) {
    v <- a[[n]]
    sv <- if (is.numeric(v)) ifelse(is.na(v), ifelse(is.na(na_tag(v)), "NA", paste0("NA(", na_tag(v), ")")), format(v, digits = 17)) else format(v)
    cat(sprintf("%26s %s = %s%s\n", "", n, paste(sv, collapse = ","),
      if (!is.null(names(v))) paste0(" names: ", paste(names(v), collapse = ",")) else ""))
  }
}
head_bytes <- function(f, n = 24) {
  b <- readBin(f, "raw", n)
  paste(format(b), collapse = " ")
}

d <- data.frame(id = 1:5)
d$num <- c(1.5, -2, NA, 1e300, 0)
d$whole <- c(1L, -2147483647L, NA, 2147483620L, 0L)
d$chr <- c("a", " lead", "trail ", "", NA)
d$day <- as.Date(c("2026-12-08", "1960-01-01", "1959-12-31", NA, "1900-03-01"))
d$stamp <- as.POSIXct(c("2026-12-08 12:34:56.789", "1960-01-01 00:00:00", "1959-12-31 23:59:59", NA,
  "1970-01-01 00:00:00"), tz = "UTC")
d$lab <- labelled(c(1, 2, tagged_na("a"), tagged_na("z"), NA), labels = c(Yes = 1, No = 2, Refused = tagged_na("a")),
  label = "Answer")
attr(d$num, "label") <- "A number"
attr(d, "label") <- "Probe data"

for (v in 8:15) {
  f <- tempfile(fileext = ".dta")
  r <- tryCatch({ write_dta(d, f, version = v); "ok" }, error = function(e) conditionMessage(e))
  cat("\n== write_dta version", v, ":", r, "\n")
  if (r != "ok") next
  cat("bytes:", head_bytes(f, 40), "\n")
  x <- read_dta(f)
  cat("file label:", format(attr(x, "label")), "  notes:", format(attr(x, "notes")), "\n")
  for (n in names(x)) pr(n, x[[n]])
  if (v == 15) {
    cat("-- as_factor default / both / labels / values of lab\n")
    for (l in c("default", "both", "labels", "values")) {
      a <- as_factor(x$lab, levels = l)
      cat(l, ": ", paste(ifelse(is.na(a), "NA", as.character(a)), collapse = ","), " | levels:",
        paste(levels(a), collapse = ","), "\n")
    }
  }
}

cat("\n== foreign write.dta\n")
dd <- data.frame(id = 1:3, x = c(1.5, NA, -3), s = c("ab", "x", "c"), stringsAsFactors = FALSE)
dd$f <- factor(c("lo", "hi", "lo"), levels = c("lo", "hi"))
attr(dd, "datalabel") <- "Old data"
for (v in c(6, 7, 8, 10)) {
  f <- tempfile(fileext = ".dta")
  r <- tryCatch({ write.dta(dd, f, version = v); "ok" }, error = function(e) conditionMessage(e))
  cat("\n-- version", v, ":", r, "\n")
  if (r != "ok") next
  cat("bytes:", head_bytes(f, 12), "\n")
  x <- tryCatch(read_dta(f), error = function(e) conditionMessage(e))
  if (is.character(x)) { cat("read_dta error:", x, "\n"); next }
  cat("file label:", format(attr(x, "label")), "\n")
  for (n in names(x)) pr(n, x[[n]])
}
