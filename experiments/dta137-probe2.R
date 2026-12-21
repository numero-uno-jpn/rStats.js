# dta137 probe 2: haven 2.5.5 on Stata files it writes: trailing blanks of strings (written? read?), the order of
# tagged-NA labels in as_factor, the Stata date formats (which become Date or POSIXct), strings beyond the ASCII range
# in the versions before 118 (encoding), long strings (str2045, strL), and read_dta's options (col_select, skip, n_max,
# encoding). Black box: files written by haven, read back, the results printed. Written for rStats.js (no ported code).
suppressMessages(library(haven))
show <- function(x) if (is.numeric(x)) ifelse(is.na(x), ifelse(is.na(na_tag(x)), "NA", paste0("NA(", na_tag(x), ")")),
  format(as.vector(x), digits = 17)) else ifelse(is.na(x), "NA", paste0("'", x, "'"))
has <- function(f, s) {
  b <- readBin(f, "raw", file.size(f)); p <- charToRaw(s)
  any(vapply(seq_len(length(b) - length(p) + 1), function(i) all(b[i:(i + length(p) - 1)] == p), TRUE))
}

cat("== 1. trailing blanks\n")
d <- data.frame(txt = c("trail  ", "  lead", "both  ", "x"), stringsAsFactors = FALSE)
for (v in c(8, 13, 15)) {
  f <- tempfile(fileext = ".dta"); write_dta(d, f, version = v)
  cat("version", v, " bytes 'trail  ' in file:", has(f, "trail  "), " read:", paste(show(read_dta(f)$txt), collapse = ","), "\n")
}

cat("\n== 2. tagged NA labels in as_factor\n")
x <- labelled(c(3, 1, tagged_na("c"), tagged_na("a"), NA, tagged_na("b"), 2),
  labels = c(Three = 3, Cmiss = tagged_na("c"), One = 1, Amiss = tagged_na("a"), Unused = 9, Bmiss = tagged_na("b")))
f <- tempfile(fileext = ".dta"); write_dta(data.frame(xv = x), f, version = 15)
y <- read_dta(f)$xv
cat("values:", paste(show(y), collapse = ","), "\nlabels:", paste(show(attr(y, "labels")), collapse = ","),
  " names:", paste(names(attr(y, "labels")), collapse = ","), "\n")
for (l in c("default", "both", "labels", "values")) {
  a <- as_factor(y, levels = l)
  cat(l, ":", paste(ifelse(is.na(a), "NA", as.character(a)), collapse = ","), "| levels:", paste(levels(a), collapse = ","), "\n")
}
# a label shared by a value and a tagged NA, and a column with only tagged NAs
x2 <- labelled(c(1, tagged_na("a"), tagged_na("a")), labels = c(Same = 1, Same = tagged_na("a")))
f <- tempfile(fileext = ".dta"); write_dta(data.frame(xv = x2), f, version = 15)
y2 <- read_dta(f)$xv
for (l in c("default", "both", "labels", "values")) {
  a <- as_factor(y2, levels = l)
  cat("shared", l, ":", paste(ifelse(is.na(a), "NA", as.character(a)), collapse = ","), "| levels:", paste(levels(a), collapse = ","), "\n")
}

cat("\n== 3. date formats\n")
fmts <- c("%td", "%tc", "%tC", "%tw", "%tm", "%tq", "%th", "%ty", "%tb", "%d", "%-td", "%tdD_m_Y", "%tcHH:MM",
  "%tCDDmonCCYY_HH:MM:SS", "%-tc", "%9.0g", "%TD", "%tdCCYY-NN-DD", "%10.0g")
vals <- c(0, 1, -1, 23716, 1.5e12, NA)
dd <- data.frame(id = seq_along(vals))
for (i in seq_along(fmts)) { col <- vals; attr(col, "format.stata") <- fmts[i]; dd[[paste0("v", i)]] <- col }
for (v in c(8, 13, 14)) {
  f <- tempfile(fileext = ".dta")
  r <- tryCatch({ write_dta(dd, f, version = v); "ok" }, error = function(e) conditionMessage(e))
  cat("-- version", v, r, "\n"); if (r != "ok") next
  z <- read_dta(f)
  for (i in seq_along(fmts)) {
    col <- z[[paste0("v", i)]]
    cat(sprintf("%-24s -> fmt=%-22s class=%-16s values=%s\n", fmts[i], format(attr(col, "format.stata")),
      paste(class(col), collapse = "/"), paste(show(as.numeric(col)), collapse = ",")))
  }
}

cat("\n== 4. strings beyond ASCII before 118\n")
e <- data.frame(txt = c("café", "日本語", "plain"), stringsAsFactors = FALSE)
attr(e$txt, "label") <- "labél"
for (v in c(8, 13, 14)) {
  f <- tempfile(fileext = ".dta")
  r <- tryCatch({ write_dta(e, f, version = v); "ok" }, error = function(e) conditionMessage(e))
  cat("-- version", v, ":", r, "\n"); if (r != "ok") next
  cat("   utf-8 bytes of café in file:", has(f, "café"), "\n")
  for (en in list(NULL, "latin1", "UTF-8", "CP932")) {
    z <- tryCatch(read_dta(f, encoding = en), error = function(e) conditionMessage(e))
    if (is.character(z)) { cat("   encoding", format(en), ": error", z, "\n"); next }
    cat("   encoding", format(en), ":", paste(show(z$txt), collapse = ","), " label:", attr(z$txt, "label"), "\n")
  }
}

cat("\n== 5. long strings\n")
long <- data.frame(ss = c(strrep("x", 2045), strrep("y", 2046), "", "z"), tt = c(strrep("a", 300), "b", "", NA),
  stringsAsFactors = FALSE)
for (v in c(8, 12, 13, 14, 15)) {
  f <- tempfile(fileext = ".dta")
  r <- tryCatch({ write_dta(long, f, version = v); "ok" }, error = function(e) conditionMessage(e))
  cat("-- version", v, ":", r, "\n"); if (r != "ok") next
  z <- read_dta(f)
  cat("   nchar s:", paste(nchar(z$ss), collapse = ","), " t:", paste(nchar(z$tt), collapse = ","),
    " format s:", attr(z$ss, "format.stata"), " t:", attr(z$tt, "format.stata"), "\n")
}

cat("\n== 6. options\n")
o <- data.frame(aa = 1:6, bb = letters[1:6], cc = c(1.5, NA, 3, 4, 5, 6), stringsAsFactors = FALSE)
f <- tempfile(fileext = ".dta"); write_dta(o, f, version = 14)
for (opt in list(list(skip = 2), list(n_max = 3), list(skip = 4, n_max = 5), list(skip = 99), list(n_max = 0),
  list(n_max = -1), list(skip = -1), list(n_max = 2.5), list(skip = 1.5), list(col_select = c("cc", "aa")),
  list(col_select = "zz"), list(skip = 6), list(n_max = Inf), list(n_max = NA))) {
  z <- tryCatch(do.call(read_dta, c(list(f), opt)), error = function(e) paste("ERROR:", conditionMessage(e)))
  if (is.character(z)) cat(paste(names(opt), unlist(opt), sep = "=", collapse = " "), z, "\n")
  else cat(paste(names(opt), unlist(opt), sep = "=", collapse = " "), "names:", paste(names(z), collapse = ","), "nrow:", nrow(z), "a:", paste(z$aa, collapse = ","), "\n")
}

cat("\n== 7. empty\n")
for (v in c(8, 14)) {
  f <- tempfile(fileext = ".dta")
  r <- tryCatch({ write_dta(o[0, ], f, version = v); "ok" }, error = function(e) conditionMessage(e))
  z <- read_dta(f); cat("0 rows v", v, ":", r, ncol(z), nrow(z), "\n")
  r <- tryCatch({ write_dta(data.frame(), f, version = v); "ok" }, error = function(e) conditionMessage(e))
  z <- tryCatch(read_dta(f), error = function(e) conditionMessage(e))
  cat("0 cols v", v, ":", r, if (is.data.frame(z)) paste(ncol(z), nrow(z)) else z, "\n")
}

cat("\n== 8. numeric storage types haven writes\n")
t <- data.frame(ii = c(1L, 2L), dd = c(1.5, 2), ll = c(TRUE, FALSE), small = c(1, 100))
f <- tempfile(fileext = ".dta"); write_dta(t, f, version = 14)
z <- read_dta(f); for (n in names(z)) cat(n, class(z[[n]]), typeof(z[[n]]), attr(z[[n]], "format.stata"), "\n")
