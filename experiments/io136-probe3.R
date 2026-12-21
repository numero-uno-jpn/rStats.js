# io136 probe 3: value labels, user-defined missing values (SPSS), special missing values (SAS), as_factor and the
# reading options col_select, skip and n_max, with haven 2.5.5. Black box: files written by haven, read back, the
# results printed. Written for rStats.js (no ported code).
suppressMessages(library(haven))
pr <- function(tag, x) {
  a <- attributes(x)
  cat(sprintf("%-26s class=%s values=%s\n", tag, paste(class(x), collapse = "/"),
    paste(ifelse(is.na(x), "NA", format(as.vector(x))), collapse = ",")))
  for (n in setdiff(names(a), c("class"))) {
    v <- a[[n]]
    cat(sprintf("%28s %s = %s%s\n", "", n, paste(format(v), collapse = ","),
      if (!is.null(names(v))) paste0(" names: ", paste(names(v), collapse = ",")) else ""))
  }
}
cat("== SPSS user-missing: discrete and range, numeric and string, user_na FALSE and TRUE\n")
d <- data.frame(id = 1:6)
d$a <- labelled_spss(c(1, 2, 8, 9, NA, 3), labels = c(Yes = 1, No = 2, Refused = 9), na_values = c(8, 9), label = "Answer")
d$b <- labelled_spss(c(1, 50, 97, 98, 99, -1), labels = c(Low = 1, DK = 98), na_range = c(97, Inf), label = "Range")
d$s <- labelled_spss(c("a", "b", "x", "", "y", "a"), labels = c(Alpha = "a", Missing = "x"), na_values = "x")
d$c <- labelled(c(1, 2, 3, 1, 2, NA), labels = c(One = 1, Two = 2, Two2 = 2.5))
p <- tempfile(fileext = ".sav"); write_sav(d, p)
for (u in c(FALSE, TRUE)) {
  r <- read_sav(p, user_na = u)
  for (n in names(r)) pr(paste0("user_na=", u, " ", n), r[[n]])
}
cat("== as_factor on the user_na=TRUE result, levels = default, labels, values, both; ordered\n")
r <- read_sav(p, user_na = TRUE)
for (n in c("a", "b", "s", "c")) for (lv in c("default", "labels", "values", "both")) {
  f <- tryCatch(as_factor(r[[n]], levels = lv), error = function(e) conditionMessage(e))
  if (is.character(f) && !is.factor(f)) cat(n, lv, "ERROR", f, "\n")
  else cat(sprintf("%-3s %-8s levels=[%s] values=[%s]\n", n, lv, paste(levels(f), collapse = "|"),
    paste(ifelse(is.na(f), "NA", as.character(f)), collapse = "|")))
}
r0 <- read_sav(p, user_na = FALSE)
for (n in c("a", "b", "s", "c")) {
  f <- as_factor(r0[[n]])
  cat(sprintf("user_na=F %-3s levels=[%s] values=[%s]\n", n, paste(levels(f), collapse = "|"),
    paste(ifelse(is.na(f), "NA", as.character(f)), collapse = "|")))
}
f <- as_factor(r0$a, ordered = TRUE); cat("ordered:", paste(class(f), collapse = "/"), "\n")
ff <- as_factor(r0); cat("data frame:", paste(sapply(ff, function(x) class(x)[1]), collapse = ","), "\n")
cat("== value labels out of order, duplicated labels, labels on values absent from the data\n")
d2 <- data.frame(x = labelled(c(3, 1, 2, 5), labels = c(c = 3, a = 1, same = 2, same = 4, unused = 7)))
p2 <- tempfile(fileext = ".sav"); write_sav(d2, p2)
r2 <- read_sav(p2); pr("x", r2$x)
for (lv in c("default", "labels", "values", "both")) {
  f <- as_factor(r2$x, levels = lv)
  cat(sprintf("%-8s levels=[%s] values=[%s]\n", lv, paste(levels(f), collapse = "|"), paste(as.character(f), collapse = "|")))
}
cat("== SAS special missing values (tagged_na) written to xpt and sas7bdat\n")
d3 <- data.frame(x = c(1, tagged_na("a"), tagged_na("z"), NA, 2))
p3 <- tempfile(); r3 <- tryCatch({ write_xpt(d3, p3, version = 8, name = "T"); read_xpt(p3)$x }, error = function(e) conditionMessage(e))
if (is.character(r3)) cat("xpt ERROR", r3, "\n") else cat("xpt:", format(r3), " tags:", paste(na_tag(r3), collapse = ","), "\n")
p4 <- tempfile(); r4 <- tryCatch({ suppressWarnings(write_sas(d3, p4)); read_sas(p4)$x }, error = function(e) conditionMessage(e))
if (is.character(r4)) cat("sas7bdat ERROR", r4, "\n") else cat("sas7bdat:", format(r4), " tags:", paste(na_tag(r4), collapse = ","), "\n")
cat("== col_select, skip, n_max\n")
d5 <- data.frame(a = 1:5, b = letters[1:5], c = c(1.5, NA, 3, 4, 5))
p5 <- tempfile(fileext = ".sav"); write_sav(d5, p5)
show5 <- function(tag, r) cat(sprintf("%-34s names=%s nrow=%d a=%s\n", tag, paste(names(r), collapse = ","), nrow(r),
  if ("a" %in% names(r)) paste(r$a, collapse = ",") else "-"))
show5("default", read_sav(p5))
show5("col_select c(c, a)", read_sav(p5, col_select = c("c", "a")))
show5("col_select 2", read_sav(p5, col_select = 2))
show5("skip 2", read_sav(p5, skip = 2))
show5("skip 5", read_sav(p5, skip = 5))
show5("skip 9", read_sav(p5, skip = 9))
show5("n_max 2", read_sav(p5, n_max = 2))
show5("n_max 0", read_sav(p5, n_max = 0))
show5("n_max -1", read_sav(p5, n_max = -1))
show5("n_max Inf", read_sav(p5, n_max = Inf))
show5("skip 1 n_max 2", read_sav(p5, skip = 1, n_max = 2))
for (bad in list(list(skip = -1), list(n_max = 2.5), list(skip = 1.5), list(col_select = "zz"), list(n_max = NA))) {
  r <- tryCatch(do.call(read_sav, c(list(p5), bad)), error = function(e) paste("ERROR", conditionMessage(e)),
    warning = function(w) paste("WARNING", conditionMessage(w)))
  if (is.character(r)) cat(names(bad), format(bad[[1]]), r, "\n") else show5(paste(names(bad), format(bad[[1]])), r)
}
cat("== strings: trailing blanks, empty strings, width\n")
d6 <- data.frame(s = c("ab  ", "", " c", NA))
for (k in c("sav", "xpt", "sas7bdat")) {
  p6 <- tempfile()
  r <- tryCatch({
    if (k == "sav") { write_sav(d6, p6); read_sav(p6)$s }
    else if (k == "xpt") { write_xpt(d6, p6, version = 8, name = "T"); read_xpt(p6)$s }
    else { suppressWarnings(write_sas(d6, p6)); read_sas(p6)$s } }, error = function(e) conditionMessage(e))
  cat(k, ":", paste0("[", ifelse(is.na(r), "<NA>", r), "]", collapse = " "), " width=", format(attr(r, "format.spss")), "\n")
}
